import type { ComponentProps } from 'react'

import { NavbarSection, getOverriddenSection } from '@faststore/core'

import DepartmentMenu from './DepartmentMenu'
import { MenuProvider, type MenuDepartment } from './MenuContext'

const Navbar = getOverriddenSection({
  Section: NavbarSection,
  components: { NavbarLinksList: { Component: DepartmentMenu } },
})

type NavbarProps = ComponentProps<typeof NavbarSection>

/** Core Navbar plus a department menu fed by `navigation.pageLinks` in the CMS. */
function StoreNavbar(props: NavbarProps) {
  return (
    <MenuProvider value={props.navigation.pageLinks as MenuDepartment[]}>
      <Navbar {...props} />
    </MenuProvider>
  )
}

StoreNavbar.$componentKey = 'Navbar'

export default StoreNavbar
