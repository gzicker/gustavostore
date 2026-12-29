import { useSyncExternalStore } from 'react'

import { cartStore_unstable as cartStore, type CartItem } from '@faststore/core/experimental'

type Property = { name?: unknown; value?: unknown; valueReference?: unknown }

const propertiesOf = (item: CartItem, reference: string) =>
  ((item.itemOffered.additionalProperty ?? []) as Property[]).filter(
    ({ valueReference }) => valueReference === reference
  )

const lineOf = (item: CartItem) => propertiesOf(item, 'LINE')[0]?.value
const parentOf = (item: CartItem) => propertiesOf(item, 'ASSEMBLY_PARENT')[0]?.value

export const partName = (part: CartItem) =>
  String(propertiesOf(part, 'ASSEMBLY_PARENT')[0]?.name || part.itemOffered.name)

export type CartLine = {
  item: CartItem
  /** Assembly options of the item: they are bought, changed and removed with it. */
  parts: CartItem[]
  /** What was written on the item (attachments), as [field, value]. */
  notes: Array<[string, string]>
  unitPrice: number
  unitListPrice: number
}

export function groupCart(items: CartItem[]): CartLine[] {
  const lines = new Set(items.map(lineOf))
  const isPart = (item: CartItem) => parentOf(item) !== undefined && lines.has(parentOf(item))

  return items
    .filter((item) => !isPart(item))
    .map((item) => {
      const line = lineOf(item)
      const parts = line === undefined ? [] : items.filter((part) => parentOf(part) === line)
      const perUnit = (of: 'price' | 'listPrice') =>
        parts.reduce((sum, part) => sum + (part[of] * part.quantity) / item.quantity, item[of])

      return {
        item,
        parts,
        notes: propertiesOf(item, 'ATTACHMENT').flatMap(({ value }) =>
          Object.entries((value ?? {}) as Record<string, string>).filter(([, text]) => text)
        ),
        unitPrice: perUnit('price'),
        unitListPrice: perUnit('listPrice'),
      }
    })
}

/** The whole cart in Checkout's order; `useCart` splits free items from the rest. */
export const useCartLines = () => {
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.read, cartStore.readInitial)
  return groupCart(cart.items)
}

export const isGift = ({ unitPrice }: CartLine) => unitPrice < 0.01

export const countUnits = (lines: CartLine[]) =>
  lines.reduce((sum, line) => sum + (isGift(line) ? 0 : line.item.quantity), 0)

/** Changes an item and its options together; 0 removes them. */
export function setLineQuantity({ item, parts, notes }: CartLine, quantity: number) {
  const cart = cartStore.read()
  const ids = new Set([item, ...parts].map(({ id }) => id))

  cartStore.set({
    ...cart,
    // Checkout fails to split units of an item with attachments
    ...(notes.length > 0 && { shouldSplitItem: false }),
    items: cart.items.flatMap((entry) => {
      if (!ids.has(entry.id)) return [entry]
      if (quantity <= 0) return []
      return [{ ...entry, quantity: (entry.quantity / item.quantity) * quantity }]
    }),
  })
}
