import { GraphqlVtexSchema } from '@faststore/api'
import type { GraphQLFieldResolver, GraphQLObjectType } from 'graphql'

import { optionLabel, type OrderFormItem, type StoreContext } from '../checkout'
import { addConfiguredItem } from '../configuredItem'
import { getOptionGroups } from '../productOptions'
import { spanishTerm } from '../spanishSearch'

/**
 * The sessions API of this account accepts `sc=2` but answers with the store
 * data of sales channel 1, so the BR store would show BRL amounts as "US$".
 * The channel itself is right; currency and country are derived from it here.
 */
const STORES: Record<
  string,
  { country: string; currency: { code: string; symbol: string } }
> = {
  '1': { country: 'USA', currency: { code: 'USD', symbol: '$' } },
  '2': { country: 'BRA', currency: { code: 'BRL', symbol: 'R$' } },
}

type SessionRoot = {
  channel?: string | null
  country: string
  currency: { code: string; symbol: string }
}

const storeOf = ({ channel }: SessionRoot) => {
  try {
    return STORES[String(JSON.parse(channel ?? '{}').salesChannel)]
  } catch {
    return undefined
  }
}

type ShippingArgs = { country: string; items: unknown[]; postalCode: string }

type SearchQueryArgs = {
  term?: string | null
  selectedFacets?: Array<{ key: string; value: string }> | null
}

let nativeSearch: GraphQLFieldResolver<unknown, unknown> | undefined

const nativeField = (type: 'Mutation' | 'StoreProduct', field: string) => {
  const object = GraphqlVtexSchema().getType(type) as GraphQLObjectType | undefined
  return object?.getFields()[field].resolve
}
let nativeValidateCart: GraphQLFieldResolver<unknown, unknown> | undefined
let nativeProperties: GraphQLFieldResolver<unknown, unknown> | undefined

type CartOffer = OrderFormItem & { product: object }
type ProductRoot = {
  itemId: string
  sellers?: Array<{ sellerId: string; sellerDefault?: boolean }>
  assemblyParent?: { line: string; name: string }
}

const resolvers = {
  Query: {
    /** Native search, with Spanish words resolved first. See spanishSearch.ts */
    search: ((root, args: SearchQueryArgs, ctx, info) => {
      nativeSearch ??= GraphqlVtexSchema().getQueryType()?.getFields().search.resolve
      const spanish = args.selectedFacets?.some(
        ({ key, value }) => key === 'locale' && value === 'es-ES'
      )

      return nativeSearch?.(
        root,
        spanish && args.term ? { ...args, term: spanishTerm(args.term) } : args,
        ctx,
        info
      )
    }) as GraphQLFieldResolver<unknown, unknown, SearchQueryArgs>,
    /**
     * The shipping query does not carry the store, so FastStore simulates it on
     * the default sales channel and the BR store gets no delivery options.
     */
    shipping: async (_: unknown, args: ShippingArgs, ctx: StoreContext) => {
      const { country, items, postalCode } = args
      const store = Object.entries(STORES).find(([, s]) => s.country === country)

      if (store) {
        ctx.storage.channel = { ...ctx.storage.channel, salesChannel: store[0] }
      }

      const [simulation, address] = await Promise.all([
        ctx.loaders.simulationLoader.load({ country, items, postalCode }),
        ctx.clients.commerce.checkout.address({ postalCode, country }),
      ])

      return { ...simulation, address }
    },
  },
  Mutation: {
    addConfiguredItem,
    /** Native validation; each option of an assembled item also says which line it belongs to. */
    validateCart: (async (root, args, ctx, info) => {
      nativeValidateCart ??= nativeField('Mutation', 'validateCart')
      const cart = (await nativeValidateCart?.(root, args, ctx, info)) as {
        order: { acceptedOffer: Array<Promise<CartOffer>> }
      } | null
      if (!cart) return cart

      const offers = await Promise.all(cart.order.acceptedOffer)

      return {
        ...cart,
        order: {
          ...cart.order,
          acceptedOffer: offers.map((offer) => {
            const parent = offer.parentItemIndex === null ? undefined : offers[offer.parentItemIndex]
            if (!parent) return offer
            const label = optionLabel(offer)
            const name =
              label && !offer.skuName.startsWith(label) ? `${label}: ${offer.skuName}` : offer.skuName
            const assemblyParent = { line: parent.uniqueId, name }
            return { ...offer, product: { ...offer.product, assemblyParent } }
          }),
        },
      }
    }) as GraphQLFieldResolver<unknown, unknown>,
  },
  StoreProduct: {
    /** A product page must open even if its options cannot be read. */
    optionGroups: async (root: ProductRoot, _: unknown, ctx: StoreContext) => {
      const seller = root.sellers?.find(({ sellerDefault }) => sellerDefault) ?? root.sellers?.[0]
      try {
        return await getOptionGroups(root.itemId, seller?.sellerId ?? '1', ctx)
      } catch (error) {
        console.error('optionGroups', root.itemId, error)
        return []
      }
    },
    additionalProperty: (async (root: ProductRoot, args, ctx, info) => {
      nativeProperties ??= nativeField('StoreProduct', 'additionalProperty')
      const properties = (await nativeProperties?.(root, args, ctx, info)) as object[]
      const parent = root.assemblyParent
      if (!parent) return properties

      return [
        ...properties,
        { name: parent.name, value: parent.line, valueReference: 'ASSEMBLY_PARENT' },
      ]
    }) as GraphQLFieldResolver<ProductRoot, unknown>,
  },
  StoreSession: {
    currency: (root: SessionRoot) => storeOf(root)?.currency ?? root.currency,
    country: (root: SessionRoot) => storeOf(root)?.country ?? root.country,
  },
}

export default resolvers
