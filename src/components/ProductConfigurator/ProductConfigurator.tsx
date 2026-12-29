import { useId, useRef, useState, type ComponentProps, type MouseEvent } from 'react'

import { ProductDetailsSection, getOverriddenSection, usePDP } from '@faststore/core'
import { gql } from '@faststore/core/api'
import {
  cartStore_unstable as cartStore,
  sessionStore_unstable as sessionStore,
  useLazyQuery_unstable as useLazyQuery,
} from '@faststore/core/experimental'
import { sendAnalyticsEvent, type AddToCartEvent, type CurrencyCode } from '@faststore/sdk'
import { BuyButton, ProductPrice, QuantitySelector, useUI } from '@faststore/ui'

import { ConfiguratorProvider, useConfigurator, type View } from './ConfiguratorContext'
import { useLabels } from './labels'
import OptionGroup, { Price } from './OptionGroup'
import { toInput, visibleGroups } from './options'
import styles from './product-configurator.module.scss'

const ADD_CONFIGURED_ITEM = gql(`
  mutation AddConfiguredItem($item: ConfiguredItemInput!, $session: IStoreSession!) {
    addConfiguredItem(item: $item, session: $session) {
      orderNumber
    }
  }
`)

const VIEWS: View[] = ['buttons', 'list']

function ViewSwitch() {
  const { view, setView } = useConfigurator()
  const labels = useLabels()
  const name = useId()

  return (
    <div data-view-switch role="radiogroup" aria-label={labels.view}>
      {VIEWS.map((option) => (
        <label key={option}>
          <input type="radio" name={name} checked={view === option} onChange={() => setView(option)} />
          {labels[option]}
        </label>
      ))}
    </div>
  )
}

function Summary({ basePrice }: { basePrice: number }) {
  const { extras, quantity } = useConfigurator()
  const labels = useLabels()

  return (
    <dl data-summary>
      <div>
        <dt>{labels.base}</dt>
        <dd><Price value={basePrice} /></dd>
      </div>
      <div>
        <dt>{labels.options}</dt>
        <dd>{extras > 0 ? <Price value={extras} plus /> : labels.included}</dd>
      </div>
      <div data-total>
        <dt>{quantity > 1 ? `${labels.total} (${quantity}×)` : labels.total}</dt>
        <dd aria-live="polite"><Price value={(basePrice + extras) * quantity} /></dd>
      </div>
    </dl>
  )
}

/** The choices, above a buy button that adds the item already assembled. */
function ConfiguredPurchase(props: ComponentProps<typeof BuyButton>) {
  const { groups, selection, extras, problems, setShowProblems, quantity } = useConfigurator()
  const labels = useLabels()
  const { openCart } = useUI()
  const { product } = usePDP().data ?? {}
  const root = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'idle' | 'adding' | 'failed'>('idle')
  const [add] = useLazyQuery(ADD_CONFIGURED_ITEM, {})
  if (!product) return null

  const [{ price, listPrice, seller }] = product.offers.offers

  const onClick = async (event: MouseEvent) => {
    event.preventDefault()
    if (status === 'adding') return

    const [invalid] = groups.filter(({ id }) => problems[id])
    setShowProblems(Boolean(invalid))
    if (invalid) {
      root.current
        ?.querySelector<HTMLElement>(`[data-option-group="${CSS.escape(invalid.id)}"]`)
        ?.focus()
      return
    }

    setStatus('adding')
    try {
      const session = sessionStore.read()
      await add({
        item: {
          sku: product.sku,
          seller: seller.identifier,
          quantity,
          groups: toInput(groups, selection),
        },
        session: {
          channel: session.channel,
          country: session.country,
          currency: session.currency,
          locale: session.locale,
        },
      })
      setStatus('idle')
      // The cart changed on the server: a validation brings it to the browser.
      // Checkout fails to split units of an item with attachments, so it must not try.
      cartStore.set({ ...cartStore.read(), shouldSplitItem: false })
      openCart()

      const value = price + extras
      sendAnalyticsEvent<AddToCartEvent>({
        name: 'add_to_cart',
        params: {
          currency: session.currency.code as CurrencyCode,
          value: value * quantity,
          items: [
            {
              item_id: product.isVariantOf.productGroupID,
              item_name: product.isVariantOf.name,
              item_brand: product.brand.name,
              item_variant: product.sku,
              quantity,
              price: value,
              discount: listPrice - price,
              currency: session.currency.code as CurrencyCode,
            },
          ],
        },
      })
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div ref={root} className={styles.configurator}>
      <header>
        <h2>{labels.title}</h2>
        <ViewSwitch />
      </header>
      {visibleGroups(groups, selection).map(({ group, required }) => (
        <OptionGroup key={group.id} group={group} required={required} />
      ))}
      <Summary basePrice={price} />
      {status === 'failed' && (
        <p data-problem role="alert">
          {labels.failed}
        </p>
      )}
      <BuyButton {...props} onClick={onClick} aria-disabled={status === 'adding'}>
        {status === 'adding' ? labels.adding : props.children}
      </BuyButton>
    </div>
  )
}

function StoreBuyButton(props: ComponentProps<typeof BuyButton>) {
  const { groups } = useConfigurator()
  return groups.length ? <ConfiguredPurchase {...props} /> : <BuyButton {...props} />
}

function StoreProductPrice({ value, listPrice, ...props }: ComponentProps<typeof ProductPrice>) {
  const { extras } = useConfigurator()
  return <ProductPrice {...props} value={value + extras} listPrice={listPrice + extras} />
}

function StoreQuantitySelector({ onChange, ...props }: ComponentProps<typeof QuantitySelector>) {
  const { setQuantity } = useConfigurator()
  return (
    <QuantitySelector
      {...props}
      onChange={(quantity) => {
        setQuantity(quantity)
        onChange?.(quantity)
      }}
    />
  )
}

const ProductDetails = getOverriddenSection({
  Section: ProductDetailsSection,
  components: {
    BuyButton: { Component: StoreBuyButton },
    ProductPrice: { Component: StoreProductPrice },
    QuantitySelector: { Component: StoreQuantitySelector },
  },
})

/**
 * Core product page. A product with assembly options or attachments in the
 * catalog also gets a configurator; nothing here is specific to a product.
 */
function StoreProductDetails(props: ComponentProps<typeof ProductDetailsSection>) {
  return (
    <ConfiguratorProvider>
      <ProductDetails {...props} />
    </ConfiguratorProvider>
  )
}

StoreProductDetails.$componentKey = 'ProductDetails'

export default StoreProductDetails
