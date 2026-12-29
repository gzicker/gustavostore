import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { usePDP } from '@faststore/core'

import {
  extrasPrice,
  findProblems,
  resolveSelection,
  type Group,
  type Problem,
  type Selection,
} from './options'

export type View = 'buttons' | 'list'

type Configurator = {
  groups: Group[]
  selection: Selection
  pick: (groupId: string, value: Selection[string]) => void
  extras: number
  problems: Record<string, Problem>
  showProblems: boolean
  setShowProblems: (show: boolean) => void
  view: View
  setView: (view: View) => void
  quantity: number
  setQuantity: (quantity: number) => void
}

const ConfiguratorContext = createContext<Configurator | null>(null)

const VIEW_KEY = 'configurator-view'
const NO_GROUPS: Group[] = []

const read = (storage: () => Storage, key: string) => {
  try {
    return storage().getItem(key)
  } catch {
    return null
  }
}
const write = (storage: () => Storage, key: string, value: string) => {
  try {
    storage().setItem(key, value)
  } catch {
    // Private windows may refuse storage; the choice then lasts for this page only
  }
}

export function ConfiguratorProvider({ children }: { children: ReactNode }) {
  const product = usePDP().data?.product
  const groups: Group[] = product?.optionGroups ?? NO_GROUPS
  const productKey = `configurator-${product?.isVariantOf.productGroupID}`

  const [picked, setPicked] = useState<{ key: string; selection: Selection }>({ key: '', selection: {} })
  const [view, setView] = useState<View>('buttons')
  const [quantity, setQuantity] = useState(1)
  const [showProblems, setShowProblems] = useState(false)

  // Each size is a page of its own: the choices follow the shopper between them
  useEffect(() => {
    let selection: Selection = {}
    try {
      selection = JSON.parse(read(() => sessionStorage, productKey) ?? '{}')
    } catch {
      // Unreadable: start from the defaults
    }
    setPicked({ key: productKey, selection })
    setShowProblems(false)
  }, [productKey])

  useEffect(() => {
    if (read(() => localStorage, VIEW_KEY) === 'list') setView('list')
  }, [])

  const value = useMemo((): Configurator => {
    const own = picked.key === productKey ? picked.selection : {}
    const selection = resolveSelection(groups, own)

    return {
      groups,
      selection,
      pick: (groupId, choice) => {
        const next = { ...own, [groupId]: choice }
        setPicked({ key: productKey, selection: next })
        write(() => sessionStorage, productKey, JSON.stringify(next))
      },
      extras: extrasPrice(groups, selection),
      problems: findProblems(groups, selection),
      showProblems,
      setShowProblems,
      view,
      setView: (next) => {
        setView(next)
        write(() => localStorage, VIEW_KEY, next)
      },
      quantity,
      setQuantity,
    }
  }, [groups, picked, productKey, quantity, showProblems, view])

  return <ConfiguratorContext.Provider value={value}>{children}</ConfiguratorContext.Provider>
}

export const useConfigurator = () => {
  const context = useContext(ConfiguratorContext)
  if (!context) throw new Error('useConfigurator needs a ConfiguratorProvider')
  return context
}
