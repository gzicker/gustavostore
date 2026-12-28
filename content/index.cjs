// CMS content for both stores. Same shape as Content Platform entries, so it can be published as is.
// en-US and es-ES = policy 1 (USD), pt-BR = policy 2 (BRL). Spanish copy lives in es.cjs.
const ES = require('./es.cjs')
const spanish = (v) => typeof v === 'string' ? ES[v] ?? v : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spanish(x)])) : v
const cdn = (id, file) => `https://gustavostore.vtexassets.com/arquivos/ids/${id}/${file}.jpg`

module.exports.entries = (locale) => {
  const t = (en, br) => (locale === 'pt-BR' ? br : locale === 'es-ES' ? spanish(en) : en)
  const img = (id, file, en, br) => ({ src: cdn(id, file), alt: t(en, br) })
  const link = (en, br, url) => ({ text: t(en, br), url })
  const section = (key, data) => ({ $componentKey: key, ...data })
  const suffix = t('%s | Gustavo Store', '%s | Gustavo Store')

  const departments = [link('Fashion', 'Moda', '/fashion'), link('Home', 'Casa', '/home'), link('Grocery', 'Mercado', '/grocery'), link('Business Supplies', 'Para empresas', '/business-supplies')]
  // Header menu: every subcategory, with the department colour and one photo
  const menu = [
    { tone: 'fashion', allLabel: t('Shop all fashion', 'Ver toda a moda'), image: img(158607, 'fsh-033-coral-1', 'Coral crossbody bag', 'Bolsa transversal coral'), links: [['Dresses', 'Vestidos', 'dresses'], ["Men's shirts", 'Camisas masculinas', 'men-s-shirts'], ["Women's shoes", 'Calçados femininos', 'women-s-shoes'], ["Men's shoes", 'Calçados masculinos', 'men-s-shoes'], ['Handbags & wallets', 'Bolsas e carteiras', 'handbags---wallets'], ['Accessories', 'Acessórios', 'accessories'], ['Luggage & backpacks', 'Malas e mochilas', 'luggage---backpacks']] },
    { tone: 'home', allLabel: t('Shop all home', 'Ver tudo para casa'), image: img(158735, 'hom-012-blush-1', 'Ceramic table lamp', 'Luminária de mesa de cerâmica'), links: [['Sofas', 'Sofás', 'sofas'], ['Accent chairs', 'Poltronas', 'accent-chairs'], ['Tables & storage', 'Mesas e armazenamento', 'tables---storage'], ['Lighting', 'Iluminação', 'lighting'], ['Rugs & pillows', 'Tapetes e almofadas', 'rugs---pillows'], ['Bedding', 'Roupa de cama', 'bedding'], ['Kitchen', 'Cozinha', 'kitchen']] },
    { tone: 'grocery', allLabel: t('Shop all grocery', 'Ver todo o mercado'), image: img(158644, 'gro-002-1lb-1', 'Strawberries', 'Morangos'), links: [['Fruits & vegetables', 'Frutas e verduras', 'fruits---vegetables'], ['Meat & seafood', 'Carnes e peixes', 'meat---seafood'], ['Dairy & eggs', 'Laticínios e ovos', 'dairy---eggs'], ['Bakery', 'Padaria', 'bakery'], ['Pantry', 'Mercearia', 'pantry'], ['Beverages', 'Bebidas', 'beverages'], ['Prepared meals', 'Refeições prontas', 'prepared-meals']] },
    { tone: 'business', allLabel: t('Shop all business supplies', 'Ver tudo para empresas'), image: img(158853, 'biz-029-gray-1', 'Gray desk chair', 'Cadeira de escritório cinza'), links: [['Office furniture', 'Móveis para escritório', 'office-furniture'], ['Office supplies', 'Material de escritório', 'office-supplies'], ['Hand tools', 'Ferramentas manuais', 'hand-tools'], ['Safety & PPE', 'Segurança e EPI', 'safety---ppe'], ['Janitorial', 'Limpeza profissional', 'janitorial'], ['Food service', 'Food service', 'food-service'], ['Packing & shipping', 'Embalagem e envio', 'packing---shipping']] },
  ].map(({ links, ...group }, i) => ({ ...departments[i], ...group, links: links.map(([en, br, slug]) => link(en, br, `${departments[i].url}/${slug}`)) }))

  const taxes = { usePriceWithTaxes: false }
  const shelf = (title, facets, sort) => section('ProductShelf', {
    title, numberOfItems: 10, itemsPerPage: 5, after: '0', sort, term: '',
    selectedFacets: facets.map(([key, value]) => ({ key, value })),
    productCardConfiguration: { bordered: false, showDiscountBadge: true, buyButton: { showBuyButton: false } },
    taxesConfiguration: taxes,
  })
  const postal = {
    label: t('ZIP code', 'CEP'),
    errorMessage: t('This ZIP code is not valid.', 'Este CEP não é válido.'),
    noProductsAvailableErrorMessage: t('No products available for %s.', 'Nenhum produto disponível para %s.'),
    buttonActionText: t('Apply', 'Aplicar'),
    errorMessageHelper: t('Try a different ZIP code.', 'Tente outro CEP.'),
    loadingLabel: t('Loading…', 'Carregando…'),
  }

  const navbar = section('Navbar', {
    logo: { src: '/logo.svg', alt: 'Gustavo Store', link: { url: '/', title: t('Gustavo Store home', 'Página inicial da Gustavo Store') } },
    searchInput: {
      sort: 'score_desc', placeholder: t('Search products and brands', 'Busque produtos e marcas'),
      submitButtonAriaLabel: t('Search', 'Buscar'), collapseSearchAriaLabel: t('Close search', 'Fechar busca'), loadingLabel: t('Loading…', 'Carregando…'),
      searchHistoryTitle: t('Recent searches', 'Buscas recentes'), searchHistoryClearLabel: t('Clear', 'Limpar'),
      searchTopTitle: t('Top searches', 'Mais buscados'), searchProductsTitle: t('Products', 'Produtos'),
    },
    signInButton: { icon: { icon: 'User', alt: t('Account', 'Conta') }, label: t('Sign in', 'Entrar'), myAccountLabel: t('My account', 'Minha conta') },
    cartIcon: { icon: 'ShoppingCart', alt: t('Cart', 'Carrinho') },
    navigation: {
      regionalization: { enabled: false, icon: { icon: 'MapPin', alt: postal.label }, label: postal.label },
      localizationButton: { shouldDisplayLocalizationButton: true, icon: { icon: 'Globe' }, ariaLabel: t('Choose country and language', 'Escolher país e idioma') },
      localizationSelector: {
        title: t('Choose your store', 'Escolha sua loja'), languageLabel: t('Language', 'Idioma'), currencyLabel: t('Currency', 'Moeda'),
        description: t('Prices and shipping change with the store.', 'Preços e entrega mudam conforme a loja.'), saveLabel: t('Save', 'Salvar'),
      },
      pageLinks: menu,
      menu: { icon: { icon: 'List', alt: t('Open menu', 'Abrir menu') } },
      home: { label: t('Home page', 'Página inicial') },
    },
  })

  const footer = section('Footer', {
    incentives: [
      t({ icon: 'Truck', title: 'Flat $5 shipping', firstLineText: 'Standard delivery', secondLineText: 'across the US' }, { icon: 'Truck', title: 'Entrega a partir de R$ 19,90', firstLineText: 'Padrão ou expressa', secondLineText: 'para todo o Brasil' }),
      { icon: 'Storefront', title: t('Four departments', 'Quatro departamentos'), firstLineText: t('Fashion, home, grocery', 'Moda, casa, mercado'), secondLineText: t('and business supplies', 'e empresas') },
      { icon: 'ShieldCheck', title: t('VTEX checkout', 'Checkout VTEX'), firstLineText: t('One cart for', 'Um só carrinho para'), secondLineText: t('every department', 'todos os departamentos') },
    ],
    footerLinks: [
      { sectionTitle: t('Fashion', 'Moda'), items: [link('Dresses', 'Vestidos', '/fashion/dresses'), link("Women's shoes", 'Sapatos femininos', '/fashion/women-s-shoes'), link("Men's shoes", 'Sapatos masculinos', '/fashion/men-s-shoes'), link('Handbags & wallets', 'Bolsas e carteiras', '/fashion/handbags---wallets')] },
      { sectionTitle: t('Home', 'Casa'), items: [link('Sofas', 'Sofás', '/home/sofas'), link('Lighting', 'Iluminação', '/home/lighting'), link('Bedding', 'Roupa de cama', '/home/bedding'), link('Kitchen', 'Cozinha', '/home/kitchen')] },
      { sectionTitle: t('Grocery', 'Mercado'), items: [link('Fruits & vegetables', 'Frutas e verduras', '/grocery/fruits---vegetables'), link('Bakery', 'Padaria', '/grocery/bakery'), link('Pantry', 'Mercearia', '/grocery/pantry'), link('Prepared meals', 'Refeições prontas', '/grocery/prepared-meals')] },
      { sectionTitle: t('Business Supplies', 'Para empresas'), items: [link('Office furniture', 'Móveis de escritório', '/business-supplies/office-furniture'), link('Hand tools', 'Ferramentas', '/business-supplies/hand-tools'), link('Safety & PPE', 'Segurança e EPI', '/business-supplies/safety---ppe'), link('Food service', 'Food service', '/business-supplies/food-service')] },
    ],
    footerSocial: { title: '', socialLinks: [] },
    logo: { src: '/logo.svg', alt: 'Gustavo Store', link: { url: '/', title: t('Gustavo Store home', 'Página inicial da Gustavo Store') } },
    copyrightInfo: t(
      'Demo store: products, brands and orders are fictional. Product photos: Amazon Berkeley Objects (CC BY 4.0) and DummyJSON.',
      'Loja de demonstração: produtos, marcas e pedidos são fictícios. Fotos: Amazon Berkeley Objects (CC BY 4.0) e DummyJSON.'
    ),
    acceptedPaymentMethods: { showPaymentMethods: false, title: '', paymentMethods: [] },
  })

  const cart = section('CartSidebar', {
    title: t('Your cart', 'Seu carrinho'),
    alert: { icon: { icon: 'Truck', alt: t('Shipping', 'Entrega') }, text: t('Standard shipping is a flat $5', 'Entrega padrão a partir de R$ 19,90') },
    emptyCart: { title: t('Your cart is empty', 'Seu carrinho está vazio'), buttonLabel: t('Start shopping', 'Começar a comprar') },
    checkoutButton: { label: t('Checkout', 'Finalizar compra'), loadingLabel: t('Loading…', 'Carregando…'), icon: { icon: 'ArrowRight', alt: t('Continue', 'Continuar') } },
    quantitySelector: { useUnitMultiplier: false },
    taxesConfiguration: taxes,
    recommendations: { shouldDisplayRecommendationShelf: false },
  })

  const gallery = section('ProductGallery', {
    searchTermLabel: t('Results for:', 'Resultados para:'), totalCountLabel: t('products', 'produtos'),
    previousPageButton: { icon: { icon: 'ArrowLeft', alt: '' }, label: t('Previous page', 'Página anterior') },
    loadMorePageButton: { label: t('Load more', 'Ver mais') },
    sortBySelector: { label: t('Sort by', 'Ordenar por'), options: t(
      { price_desc: 'Price, high to low', price_asc: 'Price, low to high', orders_desc: 'Top sales', name_asc: 'Name, A–Z', name_desc: 'Name, Z–A', release_desc: 'Newest', discount_desc: 'Discount', score_desc: 'Relevance' },
      { price_desc: 'Maior preço', price_asc: 'Menor preço', orders_desc: 'Mais vendidos', name_asc: 'Nome, A–Z', name_desc: 'Nome, Z–A', release_desc: 'Novidades', discount_desc: 'Desconto', score_desc: 'Relevância' }
    ) },
    filter: { title: t('Filters', 'Filtros'), mobileOnly: { filterButton: { label: t('Filters', 'Filtros'), icon: { icon: 'FadersHorizontal', alt: t('Filters', 'Filtros') } }, clearButtonLabel: t('Clear all', 'Limpar'), applyButtonLabel: t('Apply', 'Aplicar') } },
    productCard: { showDiscountBadge: true, bordered: false, taxesConfiguration: taxes, sponsoredLabel: t('Sponsored', 'Patrocinado'), buttonLabel: t('Add', 'Adicionar'), outOfStockLabel: t('Out of stock', 'Esgotado') },
    emptyGallery: {
      title: t('Nothing matches your search', 'Nada encontrado para a sua busca'),
      firstButton: { label: t('Shop fashion', 'Ver moda'), url: '/fashion', icon: 'CircleWavyWarning' },
      secondButton: { label: t('Shop home', 'Ver casa'), url: '/home', icon: 'RocketLaunch' },
    },
    productComparison: { enabled: false },
  })
  const breadcrumb = section('Breadcrumb', { icon: 'House', alt: t('Home page', 'Página inicial'), fallbackLabel: t('All products', 'Todos os produtos') })
  const productGallery = { itemsPerPage: 12, sortBySelection: 'score_desc' }

  const pages = {
    globalSections: {
      regionalization: { inputField: postal, idkPostalCodeLink: { text: '', to: '', icon: { icon: 'ArrowSquareOut', alt: '' } } },
      sections: [navbar, section('Children', {}), footer, cart],
    },
    home: {
      seo: {
        slug: '/', title: t('Fashion, home, grocery and business supplies', 'Moda, casa, mercado e suprimentos para empresas'), titleTemplate: suffix,
        description: t('One department store for fashion, home, grocery and business supplies.', 'Uma loja de departamentos com moda, casa, mercado e suprimentos para empresas.'),
        organization: { name: 'Gustavo Store', url: 'https://gustavostore.vtex.app' },
      },
      sections: [
        section('StoreHero', {
          title: t('Everything for the house, in one cart.', 'Tudo para a casa, em um só carrinho.'),
          subtitle: t('Pick a chair, a lamp and tonight’s dinner. Four departments, one checkout, flat $5 shipping.', 'Escolha a poltrona, a luminária e o jantar de hoje. Quatro departamentos, um checkout, entrega a partir de R$ 19,90.'),
          link: link('Shop home', 'Ver casa', '/home'), secondaryLink: link('See grocery', 'Ver mercado', '/grocery'),
          tone: 'home', size: 'large', imageSide: 'right',
          images: [img(158711, 'hom-005-navy-1', 'Navy velvet wingback chair', 'Poltrona de veludo azul-marinho'), img(158732, 'hom-011-black-1', 'Black arc floor lamp', 'Luminária de piso em arco preta')],
        }),
        section('DepartmentGrid', {
          title: t('Shop by department', 'Compre por departamento'),
          departments: [
            { ...departments[0], tone: 'fashion', image: img(158607, 'fsh-033-coral-1', 'Coral crossbody bag', 'Bolsa transversal coral'), links: [link('Dresses', 'Vestidos', '/fashion/dresses'), link("Women's shoes", 'Sapatos femininos', '/fashion/women-s-shoes'), link('Luggage', 'Malas e mochilas', '/fashion/luggage---backpacks')] },
            { ...departments[1], tone: 'home', image: img(158735, 'hom-012-blush-1', 'Ceramic table lamp', 'Luminária de mesa de cerâmica'), links: [link('Sofas', 'Sofás', '/home/sofas'), link('Lighting', 'Iluminação', '/home/lighting'), link('Kitchen', 'Cozinha', '/home/kitchen')] },
            { ...departments[2], tone: 'grocery', image: img(158644, 'gro-002-1lb-1', 'Strawberries', 'Morangos'), links: [link('Fruits & vegetables', 'Frutas e verduras', '/grocery/fruits---vegetables'), link('Bakery', 'Padaria', '/grocery/bakery'), link('Prepared meals', 'Refeições prontas', '/grocery/prepared-meals')] },
            { ...departments[3], tone: 'business', image: img(158853, 'biz-029-gray-1', 'Gray desk chair', 'Cadeira de escritório cinza'), links: [link('Office furniture', 'Móveis de escritório', '/business-supplies/office-furniture'), link('Hand tools', 'Ferramentas', '/business-supplies/hand-tools'), link('Safety & PPE', 'Segurança e EPI', '/business-supplies/safety---ppe')] },
          ].map(({ text, ...d }) => ({ name: text, ...d })),
        }),
        shelf(t('Fashion on sale', 'Moda em promoção'), [['category-1', 'fashion']], 'discount_desc'),
        section('StoreHero', {
          title: t('Dinner is already on the list.', 'O jantar já está na lista.'),
          subtitle: t('Fresh fruit, bread and ready-to-cook meals sit next to everything else you came for.', 'Frutas frescas, pães e pratos prontos ao lado de tudo o que você veio buscar.'),
          link: link('Shop grocery', 'Ver mercado', '/grocery'),
          tone: 'grocery', size: 'compact', imageSide: 'left',
          images: [img(158663, 'gro-021-std-1', 'Rosemary sourdough loaf', 'Pão de fermentação natural com alecrim'), img(158648, 'gro-006-std-1', 'Bowl of mixed berries', 'Bowl de frutas vermelhas'), img(158646, 'gro-004-each-1', 'Lemons', 'Limões sicilianos')],
        }),
        shelf(t('Fresh this week', 'Frescos da semana'), [['category-2', 'fruits---vegetables']], 'score_desc'),
        section('StoreHero', {
          title: t('Set up the office, too.', 'Monte o escritório também.'),
          subtitle: t('Desks, chairs, tools and packing supplies for small teams.', 'Mesas, cadeiras, ferramentas e embalagens para pequenas equipes.'),
          link: link('Shop business supplies', 'Ver para empresas', '/business-supplies'),
          tone: 'business', size: 'compact', imageSide: 'right',
          images: [img(158862, 'biz-032-white-1', 'White storage desk', 'Escrivaninha branca com gavetas'), img(158853, 'biz-029-gray-1', 'Gray desk chair', 'Cadeira de escritório cinza')],
        }),
        shelf(t('Home on sale', 'Casa em promoção'), [['category-1', 'home']], 'discount_desc'),
      ],
    },
    plp: { seo: { titleTemplate: suffix }, template: { value: '' }, productGallery, sections: [breadcrumb, gallery] },
    search: { seo: { titleTemplate: t('%s | Search | Gustavo Store', '%s | Busca | Gustavo Store') }, productGallery, sections: [breadcrumb, gallery] },
    pdp: {
      template: { value: '' }, seo: { titleTemplate: suffix },
      sections: [
        breadcrumb,
        section('ProductDetails', {
          productTitle: { discountBadge: { showDiscountBadge: true, size: 'big' }, refNumber: true },
          loadingLabel: t('Loading…', 'Carregando…'),
          buyButton: { title: t('Add to cart', 'Adicionar ao carrinho'), icon: { icon: 'ShoppingCart', alt: '' } },
          notAvailableButton: { title: t('Unavailable', 'Indisponível') },
          shippingSimulator: { title: t('Shipping', 'Entrega'), inputLabel: postal.label, link: { text: '', to: '' }, shippingOptionsTableTitle: t('Shipping options', 'Opções de entrega') },
          productDescription: { initiallyExpanded: 'first', displayDescription: true, title: t('Description', 'Descrição'), accordionAriaLabel: t('Product description', 'Descrição do produto') },
          quantitySelector: { useUnitMultiplier: false, invalidQuantityToastLabels: { title: t('Invalid quantity', 'Quantidade inválida'), message: t("The quantity must be between '%{min}' and '%{max}'.", "A quantidade precisa estar entre '%{min}' e '%{max}'.") } },
          taxesConfiguration: taxes,
          skuMatrix: { shouldDisplaySKUMatrix: false },
        }),
        section('CrossSellingShelf', { title: t('People also viewed', 'Quem viu, também viu'), numberOfItems: 5, itemsPerPage: 5, kind: 'view', taxesConfiguration: taxes }),
      ],
    },
    404: { sections: [section('EmptyState', { title: t('We couldn’t find this page', 'Não encontramos esta página'), titleIcon: { icon: 'CircleWavyWarning', alt: '' }, subtitle: t('Try the search above or pick a department from the menu.', 'Use a busca acima ou escolha um departamento no menu.'), showLoader: false })] },
    500: { sections: [section('EmptyState', { title: t('Something went wrong', 'Algo deu errado'), titleIcon: { icon: 'CircleWavyWarning', alt: '' }, subtitle: t('Reload the page in a moment.', 'Recarregue a página em instantes.'), showLoader: false })] },
    login: { sections: [section('EmptyState', { title: t('Taking you to sign in', 'Levando você para o login'), titleIcon: { icon: 'CircleWavyWarning', alt: '' }, subtitle: '', showLoader: true })] },
  }

  return Object.entries(pages).map(([type, data]) => ({ id: `${type}-main`, type, name: `${type}`, data }))
}
