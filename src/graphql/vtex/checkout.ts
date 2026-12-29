import storeConfig from 'discovery.config'

/** The part of FastStore's GraphQL context used by the store's own resolvers. */
export type StoreContext = {
  headers: Record<string, string | undefined>
  storage: {
    channel: { salesChannel: string }
    locale: string
    cookies: Map<string, { value: string; setCookie: string }>
  }
  clients: {
    commerce: {
      checkout: {
        orderForm: (args: { id?: string }) => Promise<OrderForm>
        address: (args: { postalCode: string; country: string }) => Promise<unknown>
      }
    }
  }
  loaders: { simulationLoader: { load: (args: object) => Promise<object> } }
}

export type AssemblyOption = {
  id: string
  required: boolean
  inputValues: Record<string, { maximumNumberOfCharacters?: number; domain?: string[] }> | null
  composition: {
    minQuantity: number
    maxQuantity: number
    items: Array<{
      id: string
      seller: string
      minQuantity: number
      maxQuantity: number
      initialQuantity: number
    }>
  } | null
}

export type ItemMetadata = {
  id: string
  name?: string
  skuName?: string
  imageUrl?: string
  assemblyOptions?: AssemblyOption[]
}

export type OrderFormItem = {
  id: string
  name: string
  skuName: string
  uniqueId: string
  quantity: number
  seller: string
  sellingPrice: number
  availability: string
  parentItemIndex: number | null
  parentAssemblyBinding: string | null
  attachments: Array<{ name: string; content: Record<string, string> }>
}

export type OrderForm = {
  orderFormId: string
  items: OrderFormItem[]
  itemMetadata: { items: ItemMetadata[] } | null
}

const HOST = `https://${storeConfig.api.storeId}.${storeConfig.api.environment}.com.br`

/** "Mesa Prumo - Acessórios Gaveta slim" + "Gaveta slim" -> "Acessórios" */
export const optionLabel = ({ name = '', skuName = '' }: { name?: string; skuName?: string }) =>
  name.endsWith(skuName)
    ? (name.slice(0, name.length - skuName.length).split(' - ').pop()?.trim() ?? '')
    : ''

/** Calls Checkout. With `cookie`, on behalf of the shopper; without, anonymously. */
export async function checkout<T>(
  { method = 'POST', path, body, salesChannel, cookie }: {
    method?: 'POST' | 'DELETE'
    path: string
    body: object
    salesChannel: string
    cookie?: string
  }
): Promise<T> {
  const response = await fetch(
    `${HOST}/api/checkout/pub/${path}?sc=${encodeURIComponent(salesChannel)}`,
    {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(body),
    }
  )

  if (!response.ok) {
    throw new Error(`Checkout ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }

  return response.json()
}

/** Shopper cookies, including the ones VTEX has just set in this request. */
export const shopperCookie = ({ headers, storage }: StoreContext) => {
  const jar = new Map<string, string>()

  for (const part of (headers.cookie ?? '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0) jar.set(part.slice(0, at).trim(), part.slice(at + 1).trim())
  }
  storage.cookies.forEach(({ value }, name) => jar.set(name, value))

  return { jar, header: Array.from(jar, ([name, value]) => `${name}=${value}`).join('; ') }
}
