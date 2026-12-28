import { useEffect, type ComponentProps } from 'react'

import { NavbarSection, getOverriddenSection } from '@faststore/core'
import { NavbarButtons, NavbarSliderFooter } from '@faststore/ui'

import { watchFixedLabels } from '../../sdk/fixedLabels'
import StoreSwitcher from '../StoreSwitcher/StoreSwitcher'
import DepartmentMenu from './DepartmentMenu'
import { MenuProvider, type MenuDepartment } from './MenuContext'

function ButtonsWithSwitcher({ children, ...props }: ComponentProps<typeof NavbarButtons>) {
  return (
    <NavbarButtons {...props}>
      <StoreSwitcher />
      {children}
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
