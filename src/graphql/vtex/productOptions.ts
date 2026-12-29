import {
  checkout,
  optionLabel,
  type AssemblyOption,
  type ItemMetadata,
  type OrderForm,
  type StoreContext,
} from './checkout'

const ASSEMBLY_PREFIX = 'vtex.assembly-option.'
const CACHE_MS = 5 * 60 * 1000

export type OptionGroup = {
  id: string
  label: string
  required: boolean
  minQuantity: number
  maxQuantity: number
  choices: Array<{
    id: string
    name: string
    image: string | null
    price: number
    seller: string
    minQuantity: number
    maxQuantity: number
    initialQuantity: number
    available: boolean
  }>
  fields: Array<{ name: string; maxLength: number; values: string[] }>
}

type Simulation = {
  items: Array<{ id: string; sellingPrice: number | null; price: number | null; availability: string }>
  itemMetadata: { items: ItemMetadata[] } | null
}

const cache = new Map<string, { expires: number; groups: Promise<OptionGroup[]> }>()

const simulate = (ids: string[], sellers: string[], salesChannel: string) =>
  checkout<Simulation>({
    path: 'orderForms/simulation',
    body: { items: ids.map((id, i) => ({ id, quantity: 1, seller: sellers[i] })) },
    salesChannel,
  })

const fieldsOf = ({ inputValues }: AssemblyOption) =>
  Object.entries(inputValues ?? {}).map(([name, field]) => ({
    name,
    maxLength: field.maximumNumberOfCharacters ?? 0,
    values: field.domain ?? [],
  }))

async function loadGroups(
  sku: string,
  seller: string,
  salesChannel: string,
  locale: string
): Promise<OptionGroup[]> {
  // Most products have nothing to configure: one call is enough to know
  const { itemMetadata } = await simulate([sku], [seller], salesChannel)
  const options = itemMetadata?.items.find(({ id }) => id === sku)?.assemblyOptions ?? []
  if (!options.length) return []

  // Names and images only come with an item in a cart, so a throwaway one is used
  const composed = options.flatMap(({ composition }) => composition?.items ?? [])
  const named = async () => {
    if (!composed.length) return []
    const { orderFormId } = await checkout<OrderForm>({ path: 'orderForm', body: {}, salesChannel })
    await checkout({
      path: `orderForm/${orderFormId}/attachments/clientPreferencesData`,
      body: { locale },
      salesChannel,
    })
    const form = await checkout<OrderForm>({
      path: `orderForm/${orderFormId}/items`,
      body: { orderItems: [{ id: sku, quantity: 1, seller }] },
      salesChannel,
    })
    return form.itemMetadata?.items ?? []
  }
  const [metadata, prices] = await Promise.all([
    named(),
    composed.length
      ? simulate(composed.map(({ id }) => id), composed.map((item) => item.seller), salesChannel)
      : undefined,
  ])
  const metadataById = new Map(metadata.map((item) => [item.id, item]))
  const priceById = new Map(prices?.items.map((item) => [item.id, item]))

  const groups = options.map((option): OptionGroup => {
    const choices = (option.composition?.items ?? []).map((item) => {
      const meta = metadataById.get(item.id)
      const price = priceById.get(item.id)

      return {
        id: item.id,
        name: meta?.skuName || meta?.name || item.id,
        image: meta?.imageUrl?.replace(/(\/ids\/\d+)-\d+-\d+/, '$1') ?? null,
        price: (price?.sellingPrice ?? price?.price ?? 0) / 100,
        seller: item.seller,
        minQuantity: item.minQuantity,
        maxQuantity: item.maxQuantity,
        initialQuantity: item.initialQuantity,
        available: price?.availability === 'available',
      }
    })
    const first = option.composition && metadataById.get(option.composition.items[0]?.id)

    return {
      id: option.id,
      label:
        (first && optionLabel(first)) ||
        option.id.replace(ASSEMBLY_PREFIX, '').split(/_| - /).pop() ||
        option.id,
      required: option.required,
      minQuantity: option.composition?.minQuantity ?? 0,
      maxQuantity: option.composition?.maxQuantity ?? 0,
      // The default comes first, then from the cheapest to the most expensive
      choices: choices.sort(
        (a, b) => b.initialQuantity - a.initialQuantity || a.price - b.price
      ),
      fields: choices.length ? [] : fieldsOf(option),
    }
  })

  // VTEX lists the options from the last created to the first
  return groups
    .filter(({ choices, fields }) => choices.length || fields.length)
    .reverse()
    .sort((a, b) => Number(!a.choices.length) - Number(!b.choices.length))
}

/** What a shopper can choose on a SKU: its assembly options and attachments. */
export function getOptionGroups(sku: string, seller: string, ctx: StoreContext) {
  const { channel: { salesChannel }, locale } = ctx.storage
  const key = [sku, seller, salesChannel, locale].join('|')
  const cached = cache.get(key)
  if (cached && cached.expires > Date.now()) return cached.groups

  const groups = loadGroups(sku, seller, salesChannel, locale)
  cache.set(key, { expires: Date.now() + CACHE_MS, groups })
  groups.catch(() => cache.delete(key))

  return groups
}
