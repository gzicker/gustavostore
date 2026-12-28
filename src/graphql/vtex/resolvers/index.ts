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

const resolvers = {
  StoreSession: {
    currency: (root: SessionRoot) => storeOf(root)?.currency ?? root.currency,
    country: (root: SessionRoot) => storeOf(root)?.country ?? root.country,
  },
}

export default resolvers
