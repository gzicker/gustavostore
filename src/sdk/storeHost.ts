import storeConfig from 'discovery.config'

type Binding = { url: string }

/**
 * The account bindings live on gustavostore.myvtex.com, so FastStore would send
 * the store switcher and canonical URLs there. Points them at the storefront host,
 * keeping each binding's path ("/", "/es-ES", "/pt-BR").
 */
export function setupStoreHost() {
  const origin =
    typeof window === 'undefined' ? storeConfig.storeUrl : window.location.origin
  const locales = Object.values(
    (storeConfig.localization as { locales?: Record<string, { bindings?: Binding[] }> })?.locales ?? {}
  )

  for (const { bindings = [] } of locales) {
    for (const binding of bindings) {
      const { hostname, pathname } = new URL(binding.url)
      if (hostname.endsWith('.myvtex.com')) binding.url = new URL(pathname, origin).href
    }
  }
}
