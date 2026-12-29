import { useSession_unstable as useSession } from '@faststore/core/experimental'

import styles from './store-switcher.module.scss'

type Country = 'US' | 'BR' | 'ES'

type Store = { flag: Country; locale: string; path: string; language: string }

/** The Spanish store is the US store in Spanish: same dollar prices, Spain's flag for the language. */
const STORES: Store[] = [
  { flag: 'US', locale: 'en-US', path: '', language: 'English' },
  { flag: 'BR', locale: 'pt-BR', path: '/pt-BR', language: 'Português' },
  { flag: 'ES', locale: 'es-ES', path: '/es-ES', language: 'Español' },
]

const LABEL: Record<string, string> = {
  'en-US': 'Choose your language',
  'pt-BR': 'Escolha seu idioma',
  'es-ES': 'Elige tu idioma',
}

const FLAGS: Record<Country, JSX.Element> = {
  US: (
    <>
      <path fill="#fff" d="M0 0h24v24H0z" />
      <path stroke="#c8313e" strokeWidth={2.67} d="M0 1.33h24M0 6.67h24M0 12h24M0 17.33h24M0 22.67h24" />
      <path fill="#2f4a8a" d="M0 0h13.3v13.3H0z" />
      <path fill="#fff" d="M3.2 4h1.6v1.6H3.2zM8 4h1.6v1.6H8zM5.6 6.7h1.6v1.6H5.6zM3.2 9.4h1.6V11H3.2zM8 9.4h1.6V11H8z" />
    </>
  ),
  BR: (
    <>
      <path fill="#229e45" d="M0 0h24v24H0z" />
      <path fill="#f8e509" d="m12 4 9.5 8-9.5 8-9.5-8z" />
      <circle cx={12} cy={12} r={4.3} fill="#2b49a3" />
      <path stroke="#fff" strokeWidth={1} fill="none" d="M8 11.2c2.9-.5 5.6.2 7.8 2.3" />
    </>
  ),
  ES: (
    <>
      <path fill="#c60b1e" d="M0 0h24v24H0z" />
      <path fill="#ffc400" d="M0 6h24v12H0z" />
      <path fill="#c60b1e" d="M6 9.4h4.4v3.2a2.2 2.2 0 0 1-4.4 0z" />
      <path fill="#a8860f" d="M6.2 7.6h4v1.2h-4z" />
    </>
  ),
}

/** Same page in the other store; search terms and filters are per language, so they are dropped. */
const samePage = (path: string) => {
  const page = window.location.pathname.replace(/^\/(?:pt-BR|es-ES)(?=\/|$)/, '')
  return `${path}${page === '/s' ? '' : page}` || '/'
}

/**
 * One flag per store, each a plain link; currency, prices and shipping follow
 * the store. `inline` is the version used in the mobile drawer.
 */
function StoreSwitcher({ inline = false }: { inline?: boolean }) {
  const { locale } = useSession()
  const current = STORES.find((store) => store.locale === locale) ?? STORES[0]

  return (
    <div
      className={styles.switcher}
      data-store-switcher={inline ? 'inline' : 'header'}
      role="group"
      aria-label={LABEL[current.locale]}
    >
      {STORES.map((store) => {
        // The page is only known in the browser, so the link is completed on use
        const complete = (event: { currentTarget: HTMLAnchorElement }) => {
          event.currentTarget.href = samePage(store.path)
        }

        return (
          <a
            key={store.locale}
            href={store.path || '/'}
            hrefLang={store.locale}
            lang={store.locale}
            title={store.language}
            aria-label={store.language}
            aria-current={store === current ? 'true' : undefined}
            data-store={store.locale}
            onPointerDown={complete}
            onFocus={complete}
          >
            <svg viewBox="0 0 24 24" width={26} height={26} aria-hidden="true">
              {FLAGS[store.flag]}
            </svg>
          </a>
        )
      })}
    </div>
  )
}

export default StoreSwitcher
