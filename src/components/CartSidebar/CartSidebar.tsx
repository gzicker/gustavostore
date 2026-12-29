import { useEffect, type MouseEvent } from 'react'

import {
  Image_unstable as Image,
  useCart_unstable as useCart,
  useCheckoutButton_unstable as useCheckoutButton,
  useFormattedPrice_unstable as useFormattedPrice,
  useSession_unstable as useSession,
  type CartItem,
} from '@faststore/core/experimental'
import storeConfig from 'discovery.config'
import { sendAnalyticsEvent, type CurrencyCode } from '@faststore/sdk'
import {
  Button,
  CartItem as UICartItem,
  CartItemImage,
  CartItemSummary,
  CartSidebar as UICartSidebar,
  CartSidebarFooter,
  CartSidebarList,
  EmptyState,
  Icon,
  OrderSummary,
  useFadeEffect,
  useUI,
} from '@faststore/ui'

import { withAnalyticsVisit } from '../../sdk/analyticsHandoff'
import { countUnits, partName, setLineQuantity, useCartLines, type CartLine } from './cartLines'
import styles from './cart-sidebar.module.scss'

type IconProps = { icon: string; alt: string }

type Props = {
  title: string
  alert: { icon: IconProps; text: string }
  emptyCart?: { title?: string; buttonLabel?: string }
  checkoutButton: { label: string; loadingLabel: string; icon: IconProps }
}

const toAnalytics = (item: CartItem, quantity: number, currency: CurrencyCode) => ({
  item_id: item.itemOffered.isVariantOf.productGroupID,
  item_name: item.itemOffered.isVariantOf.name,
  item_brand: item.itemOffered.brand.name,
  item_variant: item.itemOffered.sku,
  quantity,
  price: item.price,
  discount: item.listPrice - item.price,
  currency,
})

function Part({ part, units }: { part: CartItem; units: number }) {
  const price = useFormattedPrice(part.price)

  return (
    <li>
      <span>
        {units > 1 && `${units}× `}
        {partName(part)}
      </span>
      {part.price > 0 && <span>{`+ ${price}`}</span>}
    </li>
  )
}

function Line({ line }: { line: CartLine }) {
  const { item, parts, notes, unitPrice, unitListPrice } = line
  const currency = useSession().currency.code as CurrencyCode
  const { isVariantOf, image } = item.itemOffered

  const change = (quantity: number) => {
    const delta = quantity - item.quantity
    if (!delta) return
    sendAnalyticsEvent({
      name: delta > 0 ? 'add_to_cart' : 'remove_from_cart',
      params: {
        currency,
        value: unitPrice * Math.abs(delta),
        items: [toAnalytics(item, Math.abs(delta), currency)],
      },
    })
    setLineQuantity(line, quantity)
  }

  return (
    <UICartItem
      price={{ value: unitPrice, listPrice: unitListPrice, formatter: useFormattedPrice }}
      quantity={item.quantity}
      onQuantityChange={change}
      removeBtnProps={{ onClick: () => change(0) }}
      data-sku={item.itemOffered.sku}
      data-seller={item.seller.identifier}
    >
      <CartItemImage>
        <Image src={image[0]?.url ?? ''} alt={image[0]?.alternateName ?? ''} width={56} height={56} />
      </CartItemImage>
      <CartItemSummary
        title={isVariantOf.name}
        activeVariations={Object.entries(isVariantOf.skuVariants?.activeVariations ?? {}).map(
          ([label, option]) => ({ label, option: String(option) })
        )}
      >
        {(parts.length > 0 || notes.length > 0) && (
          <ul data-cart-parts>
            {parts.map((part) => (
              <Part key={part.id} part={part} units={part.quantity / item.quantity} />
            ))}
            {notes.map(([field, value]) => (
              <li key={field}>
                <span>{`${field}: ${value}`}</span>
              </li>
            ))}
          </ul>
        )}
      </CartItemSummary>
    </UICartItem>
  )
}

/**
 * Core cart drawer, except that an item and its assembly options are one line.
 * The core one lists each option as a separate product, or as a gift when free.
 */
function CartSidebar({ title, alert, emptyCart, checkoutButton }: Props) {
  const lines = useCartLines()
  const { id: cartId, isValidating, subTotal, total } = useCart()
  const checkoutProps = useCheckoutButton()
  const { cart: isOpen, closeCart } = useUI()
  const { fadeOut } = useFadeEffect()
  const currency = useSession().currency.code as CurrencyCode
  const units = countUnits(lines)
  const discount = subTotal - total
  const formattedDiscount = useFormattedPrice(discount)
  const formattedSubTotal = useFormattedPrice(subTotal)
  const formattedTotal = useFormattedPrice(total)

  useEffect(() => {
    if (!isOpen) return
    sendAnalyticsEvent({
      name: 'view_cart',
      params: {
        currency,
        value: total,
        items: lines.map(({ item }) => toAnalytics(item, item.quantity, currency)),
      },
    })
    // Once per opening or change of total, not on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currency, total])

  if (!isOpen) return null

  // Same address as the core button, plus the GA4 visit
  const goToCheckout = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    if (isValidating) return
    window.location.href = withAnalyticsVisit(
      cartId ? `${storeConfig.checkoutUrl}?orderFormId=${cartId}` : storeConfig.checkoutUrl
    )
  }

  return (
    <UICartSidebar
      overlayProps={{ className: `section ${styles.section} section-cart-sidebar` }}
      title={title}
      totalItems={units}
      alertIcon={<Icon name={alert.icon.icon} aria-label={alert.icon.alt} />}
      alertText={alert.text}
      onClose={fadeOut}
    >
      {lines.length === 0 ? (
        <EmptyState
          title={emptyCart?.title}
          titleIcon={<Icon name="ShoppingCart" width={56} height={56} weight="thin" />}
        >
          <Button onClick={closeCart} variant="secondary">
            {emptyCart?.buttonLabel}
          </Button>
        </EmptyState>
      ) : (
        <>
          <CartSidebarList>
            {lines.map((line) => (
              <li key={line.item.id}>
                <Line line={line} />
              </li>
            ))}
          </CartSidebarList>
          <CartSidebarFooter>
            <OrderSummary
              subtotalLabel={`Subtotal (${units} products)`}
              subtotalValue={formattedSubTotal}
              discountValue={discount > 0 ? `-${formattedDiscount}` : undefined}
              totalValue={formattedTotal}
            />
            <Button
              variant="primary"
              icon={
                !isValidating && (
                  <Icon
                    name={checkoutButton.icon.icon}
                    aria-label={checkoutButton.icon.alt}
                    width={18}
                    height={18}
                  />
                )
              }
              iconPosition="right"
              {...checkoutProps}
              onClick={goToCheckout}
            >
              {isValidating ? checkoutButton.loadingLabel : checkoutButton.label}
            </Button>
          </CartSidebarFooter>
        </>
      )}
    </UICartSidebar>
  )
}

CartSidebar.$componentKey = 'CartSidebar'

export default CartSidebar
