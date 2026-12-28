import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEventHandler,
  type PointerEvent,
  type ReactNode,
} from 'react'

import {
  Image_unstable as Image,
  Link_unstable as Link,
} from '@faststore/core/experimental'
import { Icon } from '@faststore/ui'

import { useMenu } from './MenuContext'
import styles from './department-menu.module.scss'

type LinkElementProps = {
  children?: ReactNode
  onClick?: MouseEventHandler<HTMLAnchorElement>
}

/** The mobile drawer passes its "close" handler on each link it renders. */
const closeHandlerOf = (children: ReactNode) => {
  const [item] = Children.toArray(children)
  if (!isValidElement<{ children?: ReactNode }>(item)) return undefined

  const inner = item.props.children
  return isValidElement<LinkElementProps>(inner)
    ? inner.props.onClick
    : undefined
}

/**
 * Replaces the plain list of navbar links. Desktop: panel on hover, or with the
 * arrow button. Mobile drawer: the same markup works as an accordion.
 */
function DepartmentMenu({ children }: { children?: ReactNode }) {
  const departments = useMenu()
  const [open, setOpen] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const closeDrawer = closeHandlerOf(children)

  useEffect(() => () => clearTimeout(timer.current), [])

  const later = (value: string | null, delay: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(value), delay)
  }

  const onHover = (event: PointerEvent, value: string | null) => {
    if (event.pointerType !== 'mouse') return
    if (!window.matchMedia('(min-width: 1280px)').matches) return
    later(value, value ? 90 : 180)
  }

  const onNavigate: MouseEventHandler<HTMLAnchorElement> = (event) => {
    clearTimeout(timer.current)
    setOpen(null)
    closeDrawer?.(event)
  }

  const onBlur = (event: FocusEvent<HTMLLIElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      setOpen(null)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key !== 'Escape' || !open) return
    event.stopPropagation()
    event.currentTarget.querySelector('button')?.focus()
    setOpen(null)
  }

  return (
    <ul className={styles.menu} data-department-menu>
      {departments.map(({ text, url, tone, image, allLabel, links = [] }, index) => {
        const isOpen = open === url
        const panelId = `department-panel-${index}`

        return (
          <li
            key={url}
            data-tone={tone}
            data-open={isOpen}
            onPointerEnter={(event) => onHover(event, url)}
            onPointerLeave={(event) => onHover(event, null)}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
          >
            <div data-menu-row>
              <Link href={url} data-menu-department onClick={onNavigate}>
                {text}
              </Link>
              {links.length > 0 && (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  aria-label={text}
                  onClick={() => {
                    clearTimeout(timer.current)
                    setOpen(isOpen ? null : url)
                  }}
                >
                  <Icon name="CaretDown" width={16} height={16} />
                </button>
              )}
            </div>

            {links.length > 0 && (
              <div id={panelId} data-menu-panel>
                <div data-menu-panel-content>
                  <ul>
                    {links.map((link) => (
                      <li key={link.url}>
                        <Link href={link.url} onClick={onNavigate}>
                          {link.text}
                        </Link>
                      </li>
                    ))}
                    {allLabel && (
                      <li data-menu-all>
                        <Link href={url} onClick={onNavigate}>
                          {allLabel}
                        </Link>
                      </li>
                    )}
                  </ul>
                  {image && (
                    <span data-menu-image>
                      <Image src={image.src} alt="" width={220} height={220} />
                    </span>
                  )}
                </div>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default DepartmentMenu
