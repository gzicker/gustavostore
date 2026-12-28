import { useEffect, useRef, useState } from 'react'

import { useSession_unstable as useSession } from '@faststore/core/experimental'
import { Icon } from '@faststore/ui'

import styles from './store-switcher.module.scss'

type Lang = 'en' | 'pt' | 'es'
type Country = 'US' | 'BR'

type Store = { country: Country; locale: string; path: string; language: string }

const STORES: Store[] = [
  { country: 'US', locale: 'en-US', path: '', language: 'English' },
  { country: 'US', locale: 'es-ES', path: '/es-ES', language: 'Español' },
  { country: 'BR', locale: 'pt-BR', path: '/pt-BR', language: 'Português' },
]

const COPY: Record<Lang, { label: string } & Record<Country, string>> = {
  en: { label: 'Choose your country', US: 'United States', BR: 'Brazil' },
  pt: { label: 'Escolha seu país', US: 'Estados Unidos', BR: 'Brasil' },
  es: { label: 'Elige tu país', US: 'Estados Unidos', BR: 'Brasil' },
}

function Flag({ country }: { country: Country }) {
  return (
    <svg data-flag viewBox="0 0 24 24" width={24} height={24} aria-hidden="true">
      {country === 'US' ? (
        <>
          <path fill="#fff" d="M0 0h24v24H0z" />
          <path stroke="#c8313e" strokeWidth={2.67} d="M0 1.33h24M0 6.67h24M0 12h24M0 17.33h24M0 22.67h24" />
          <path fill="#2f4a8a" d="M0 0h13.3v13.3H0z" />
          <path fill="#fff" d="M3.2 4h1.6v1.6H3.2zM8 4h1.6v1.6H8zM5.6 6.7h1.6v1.6H5.6zM3.2 9.4h1.6V11H3.2zM8 9.4h1.6V11H8z" />
        </>
      ) : (
        <>
          <path fill="#229e45" d="M0 0h24v24H0z" />
          <path fill="#f8e509" d="m12 4 9.5 8-9.5 8-9.5-8z" />
          <circle cx={12} cy={12} r={4.3} fill="#2b49a3" />
          <path stroke="#fff" strokeWidth={1} fill="none" d="M8 11.2c2.9-.5 5.6.2 7.8 2.3" />
        </>
      )}
    </svg>
  )
}

/** Same page in the other store; search terms and filters are per language, so they are dropped. */
const samePage = (path: string) => {
  const page = window.location.pathname.replace(/^\/(?:pt-BR|es-ES)(?=\/|$)/, '')
  return `${path}${page === '/s' ? '' : page}` || '/'
}

/**
 * Country picker. Each store is a plain link; currency, prices and shipping
 * follow the store. `inline` is the open version used in the mobile drawer.
 */
function StoreSwitcher({ inline = false }: { inline?: boolean }) {
  const { locale } = useSession()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  const current = STORES.find((store) => store.locale === locale) ?? STORES[0]
  const copy = COPY[current.locale.slice(0, 2) as Lang]

  useEffect(() => {
    if (!open) return

    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const link = (store: Store) => ({
    href: store.path || '/',
    hrefLang: store.locale,
    'data-store': store.locale,
    'aria-current': store === current ? ('true' as const) : undefined,
    // The page is only known in the browser, so the link is completed on use
    onPointerDown: (event: { currentTarget: HTMLAnchorElement }) => {
      event.currentTarget.href = samePage(store.path)
    },
    onFocus: (event: { currentTarget: HTMLAnchorElement }) => {
      event.currentTarget.href = samePage(store.path)
    },
  })

  const panel = (
    <div data-panel role="group" aria-label={copy.label}>
      <p data-title>{copy.label}</p>
      <ul>
        {(['US', 'BR'] as const).map((country) => {
          const stores = STORES.filter((store) => store.country === country)
          const selected = current.country === country
          const main = selected ? current : stores[0]

          return (
            <li key={country} data-selected={selected || undefined}>
              <a {...link(main)} data-country={country}>
                <Flag country={country} />
                <span>{copy[country]}</span>
                {selected && <Icon name="Checked" width={18} height={18} />}
              </a>
              {stores.length > 1 && (
                <div data-languages>
                  {stores.map((store) => (
                    <a key={store.locale} {...link(store)} lang={store.locale}>
                      {store.language}
                    </a>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )

  if (inline) {
    return (
      <div className={styles.switcher} data-store-switcher="inline">
        {panel}
      </div>
    )
  }

  return (
    <div
      ref={root}
      className={styles.switcher}
      data-store-switcher="popover"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={trigger}
        type="button"
        data-trigger
        aria-expanded={open}
        aria-label={`${copy.label}: ${copy[current.country]}`}
        onClick={() => setOpen(!open)}
      >
        <Flag country={current.country} />
        <span>{copy[current.country]}</span>
        <Icon name="CaretDown" width={14} height={14} weight="bold" />
      </button>
      {open && panel}
    </div>
  )
}

export default StoreSwitcher
