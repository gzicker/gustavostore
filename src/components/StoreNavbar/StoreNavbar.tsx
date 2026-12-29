import { Children, isValidElement, useEffect, type ComponentProps, type ReactNode } from 'react'

import { NavbarSection, getOverriddenSection } from '@faststore/core'
import { NavbarButtons, NavbarSliderFooter } from '@faststore/ui'

import { watchFixedLabels } from '../../sdk/fixedLabels'
import CartToggle from '../CartSidebar/CartToggle'
import StoreSwitcher from '../StoreSwitcher/StoreSwitcher'
import DepartmentMenu from './DepartmentMenu'
import { MenuProvider, type MenuDepartment } from './MenuContext'

type CartToggleProps = ComponentProps<typeof CartToggle>

/** The cart button is the only child with an icon and its text; core has no slot for it. */
const withStoreCart = (child: ReactNode) =>
  isValidElement<CartToggleProps>(child) &&
  typeof child.props.icon === 'string' &&
  typeof child.props.alt === 'string' ? (
    <CartToggle {...child.props} />
  ) : (
    child
  )

function ButtonsWithSwitcher({ children, ...props }: ComponentProps<typeof NavbarButtons>) {
  return (
    <NavbarButtons {...props}>
      <StoreSwitcher />
      {Children.map(children, withStoreCart)}
    </NavbarButtons>
  )
}

function DrawerFooterWithSwitcher({ children, ...props }: ComponentProps<typeof NavbarSliderFooter>) {
  return (
    <NavbarSliderFooter {...props}>
      <StoreSwitcher inline />
      {children}
    </NavbarSliderFooter>
  )
}

const Navbar = getOverriddenSection({
  Section: NavbarSection,
  components: {
    NavbarLinksList: { Component: DepartmentMenu },
    NavbarButtons: { Component: ButtonsWithSwitcher },
    NavbarSliderFooter: { Component: DrawerFooterWithSwitcher },
  },
})

type NavbarProps = ComponentProps<typeof NavbarSection>

/**
 * Core Navbar plus a department menu fed by `navigation.pageLinks` in the CMS and
 * a country picker in place of the native language/currency form.
 */
function StoreNavbar(props: NavbarProps) {
  useEffect(watchFixedLabels, [])

  return (
    <MenuProvider value={props.navigation.pageLinks as MenuDepartment[]}>
      <Navbar
        {...props}
        navigation={{
          ...props.navigation,
          localizationButton: { icon: { icon: '' }, shouldDisplayLocalizationButton: false },
        }}
      />
    </MenuProvider>
  )
}

StoreNavbar.$componentKey = 'Navbar'

export default StoreNavbar
