import { BadRequestError } from '@faststore/api'

import { checkout, shopperCookie, type OrderForm, type StoreContext } from './checkout'

type Choice = { id: string; quantity: number }

export type AddConfiguredItemArgs = {
  item: {
    sku: string
    seller: string
    quantity: number
    groups: Array<{ id: string; choices: Choice[]; fields: Array<{ name: string; value: string }> }>
  }
  session: { channel?: string | null; locale?: string | null }
}

const asKey = (choices: Choice[]) =>
  choices.map(({ id, quantity }) => `${id}x${quantity}`).sort().join()

/**
 * Adds an item with its assembly options and attachments to the shopper's cart.
 * Checkout ignores options sent along with the item, so the item enters with its
 * defaults and is changed group by group. If any step fails, it leaves the cart.
 */
export async function addConfiguredItem(
  _: unknown,
  { item, session }: AddConfiguredItemArgs,
  ctx: StoreContext
) {
  const { sku, seller, groups } = item
  const quantity = Math.min(Math.max(item.quantity, 1), 100)

  ctx.storage.channel = { ...ctx.storage.channel, ...JSON.parse(session.channel ?? '{}') }
  const { salesChannel } = ctx.storage.channel

  const cartId = shopperCookie(ctx).jar.get('checkout.vtex.com')?.split('=')[1]
  let form = await ctx.clients.commerce.checkout.orderForm({ id: cartId || undefined })
  const before = new Set(form.items.map(({ uniqueId }) => uniqueId))
  const root = `orderForm/${form.orderFormId}`

  const run = async (method: 'POST' | 'DELETE', path: string, body: object) => {
    form = await checkout<OrderForm>({
      method,
      path: `${root}/${path}`,
      body,
      salesChannel,
      cookie: shopperCookie(ctx).header,
    })
  }

  await run('POST', 'items', { orderItems: [{ id: sku, quantity: 1, seller }] })

  const line = form.items.find(
    (added) => added.id === sku && added.parentItemIndex === null && !before.has(added.uniqueId)
  )?.uniqueId
  const index = () => form.items.findIndex(({ uniqueId }) => uniqueId === line)
  const current = (group: string) =>
    form.items
      .filter((child) => child.parentItemIndex === index() && child.parentAssemblyBinding === group)
      .map(({ id, quantity: units }) => ({ id, quantity: units }))

  if (!line) throw new BadRequestError('ITEM_NOT_ADDED')

  try {
    const sellers = new Map(
      form.itemMetadata?.items
        .find(({ id }) => id === sku)
        ?.assemblyOptions?.flatMap(({ composition }) => composition?.items ?? [])
        .map((choice) => [choice.id, choice.seller])
    )
    const composition = (choices: Choice[]) => ({
      composition: {
        items: choices.map((choice) => ({ ...choice, seller: sellers.get(choice.id) ?? '1' })),
      },
      noSplitItem: true,
    })

    for (const { id, choices, fields } of groups) {
      const encoded = encodeURIComponent(id)

      if (fields.length) {
        await run('POST', `items/${index()}/attachments/${encoded}`, {
          content: Object.fromEntries(fields.map(({ name, value }) => [name, value])),
          noSplitItem: true,
        })
        continue
      }

      const wanted = choices.filter((choice) => choice.quantity > 0)
      const defaults = current(id)
      if (asKey(defaults) === asKey(wanted)) continue

      // The default has to leave first: Checkout answers 200 to a swap and keeps it
      if (defaults.length) {
        await run('DELETE', `items/${index()}/assemblyOptions/${encoded}`, composition(defaults))
      }
      if (wanted.length) {
        await run('POST', `items/${index()}/assemblyOptions/${encoded}`, composition(wanted))
      }
      if (asKey(current(id)) !== asKey(wanted)) throw new Error(`Option refused: ${id}`)
    }

    if (quantity > 1) {
      await run('POST', 'items/update', {
        orderItems: [{ index: index(), quantity }],
        noSplitItem: true,
      })
      if (form.items[index()]?.quantity !== quantity) throw new Error('Quantity refused')
    }
  } catch (error) {
    console.error('addConfiguredItem', error)
    if (index() >= 0) {
      await run('POST', 'items/update', { orderItems: [{ index: index(), quantity: 0 }] })
    }
    throw new BadRequestError('OPTION_REFUSED')
  }

  return { orderNumber: form.orderFormId }
}
