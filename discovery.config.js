module.exports = {
  contentSource: {
    type: 'CP',
  },
  seo: {
    title: "Gustavo Store",
    description: "Fashion, home, grocery and business supplies in one department store.",
    titleTemplate: "%s | Gustavo Store",
    author: "Gustavo Store",
  },

  // Theming
  theme: "custom-theme",

  // Ecommerce Platform
  platform: "vtex",

  // Platform specific configs for API
  api: {
    storeId: "gustavostore",
    workspace: "master",
    environment: "vtexcommercestable",
    hideUnavailableItems: true,
    incrementAddress: false,
  },

  // Default session
  session: {
    currency: {
      code: "USD",
      symbol: "$",
    },
    locale: "en-US",
    channel: '{"salesChannel":"1","regionId":""}',
    country: "USA",
    deliveryMode: null,
    addressType: null,
    postalCode: null,
    geoCoordinates: null,
    person: null,
  },

  // One project: "/" (en-US) and "/es-ES" = policy 1 (USD), "/pt-BR" = policy 2 (BRL).
  // Locales, currencies and sales channels come from the account bindings
  // (Admin > /admin/binding) when the CLI runs generate-i18n.
  localization: {
    enabled: true,
  },

  cart: {
    id: "",
    items: [],
    messages: [],
    shouldSplitItem: true,
  },

  // Production URLs
  storeUrl: "https://gustavostore.vtex.app",
  secureSubdomain: "https://gustavostore.myvtex.com/",
  checkoutUrl: "https://gustavostore.myvtex.com/checkout",
  loginUrl: "https://gustavostore.myvtex.com/api/io/login",
  accountUrl: "https://gustavostore.myvtex.com/api/io/account",

  previewRedirects: {
    home: "/",
    plp: "/fashion",
    search: "/s?q=dress",
    pdp: "/willow-polka-dot-fit-and-flare-dress-9/p",
  },

  // Lighthouse CI
  lighthouse: {
    server: process.env.BASE_SITE_URL || "http://localhost:3000",
    pages: {
      home: "/",
      pdp: "/willow-polka-dot-fit-and-flare-dress-9/p",
      collection: "/fashion",
    },
  },

  // E2E CI
  cypress: {
    pages: {
      home: "/",
      pdp: "/willow-polka-dot-fit-and-flare-dress-9/p",
      collection: "/fashion",
      collection_filtered:
        "/fashion?category-1=fashion&fuzzy=0&operator=and&facets=category-1%2Cfuzzy%2Coperator&sort=score_desc&page=0",
      search: "/s?q=dress",
    },
    browser: "electron",
  },

  experimental: {
    nodeVersion: 24,
    cypressVersion: 12,
    enableFaststoreMyAccount: false,
    optimizedFonts: true, 
    mainLandmark: true,
  },

  vtexHeadlessCms: {
    webhookUrls: ["https://gustavostore.myvtex.com/cms-releases/webhook-releases"],
  },
};
