import { setupPriceFormat } from '../sdk/priceFormat'
import { setupStoreHost } from '../sdk/storeHost'
import CartSidebar from './CartSidebar/CartSidebar'
import DepartmentGrid from './DepartmentGrid/DepartmentGrid'
import ProductDetails from './ProductConfigurator/ProductConfigurator'
import StoreHero from './StoreHero/StoreHero'
import StoreNavbar from './StoreNavbar/StoreNavbar'

// Called, not just imported: bare imports are tree-shaken in FastStore builds
setupPriceFormat()
setupStoreHost()

export default { StoreHero, DepartmentGrid, Navbar: StoreNavbar, ProductDetails, CartSidebar }
