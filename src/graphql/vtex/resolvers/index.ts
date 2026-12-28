import { GraphqlVtexSchema } from '@faststore/api'
import type { GraphQLFieldResolver } from 'graphql'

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

type ShippingContext = {
  storage: { channel: { salesChannel: string } }
  loaders: { simulationLoader: { load: (args: ShippingArgs) => Promise<object> } }
  clients: {
    commerce: {
      checkout: {
        address: (args: { postalCode: string; country: string }) => Promise<unknown>
      }
    }
  }
}

type SearchQueryArgs = {
  term?: string | null
  selectedFacets?: Array<{ key: string; value: string }> | null
}

let nativeSearch: GraphQLFieldResolver<unknown, unknown> | undefined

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
    shipping: async (_: unknown, args: ShippingArgs, ctx: ShippingContext) => {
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
  StoreSession: {
    currency: (root: SessionRoot) => storeOf(root)?.currency ?? root.currency,
    country: (root: SessionRoot) => storeOf(root)?.country ?? root.country,
  },
}

export default resolvers
