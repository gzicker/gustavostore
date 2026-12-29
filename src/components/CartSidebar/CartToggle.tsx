import { useCartToggleButton_unstable as useCartToggleButton } from '@faststore/core/experimental'
import { Badge, Icon, IconButton } from '@faststore/ui'

import { countUnits, useCartLines } from './cartLines'

/** Core cart button, counting an item and its assembly options as one. */
function CartToggle({ alt, icon }: { alt: string; icon: string }) {
  const units = countUnits(useCartLines())
  const buttonProps = useCartToggleButton()

  return (
    <IconButton
      data-fs-cart-toggle
      aria-label={alt}
      icon={<Icon name={icon} width={32} height={32} />}
      {...buttonProps}
      data-items={units}
    >
      <Badge counter>{units}</Badge>
    </IconButton>
  )
}

export default CartToggle
