import { createContext, useContext } from 'react'

export type MenuDepartment = {
  text: string
  url: string
  tone?: 'fashion' | 'home' | 'grocery' | 'business'
  image?: { src: string; alt: string }
  allLabel?: string
  links?: Array<{ text: string; url: string }>
}

const MenuContext = createContext<MenuDepartment[]>([])

export const MenuProvider = MenuContext.Provider
export const useMenu = () => useContext(MenuContext)
