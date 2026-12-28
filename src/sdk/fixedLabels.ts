import specValues from './specValues.json'

/**
 * FastStore ships some labels in English only, with no CMS field or prop to change
 * them ("Subtotal (2 products)", "Up to 3 business days", aria-labels, facet names).
 * They are translated in the page, by exact text, so product copy is never touched.
 */
type Lang = 'en' | 'pt' | 'es'

const COLUMN: Record<Exclude<Lang, 'en'>, 0 | 1> = { pt: 0, es: 1 }

const LABELS: Record<string, [string, string]> = {
  'cor': ['Cor', 'Color'],
  'Search': ['Buscar', 'Buscar'],
  'Price': ['Preço', 'Precio'],
  'price': ['preço', 'precio'],
  'Price:': ['Preço:', 'Precio:'],
  'Original price:': ['Preço original:', 'Precio original:'],
  '% off': ['% de desconto', '% de descuento'],
  'Discount': ['Desconto', 'Descuento'],
  'Free': ['Grátis', 'Gratis'],
  'Apply': ['Aplicar', 'Aplicar'],
  'Clear Field': ['Limpar campo', 'Borrar campo'],
  'Standard delivery': ['Entrega padrão', 'Entrega estándar'],
  'Today': ['Hoje', 'Hoy'],
  'Now': ['Agora', 'Ahora'],
  'Close': ['Fechar', 'Cerrar'],
  'Close modal': ['Fechar', 'Cerrar'],
  'Remove': ['Remover', 'Eliminar'],
  'Quantity': ['Quantidade', 'Cantidad'],
  'Decrement Quantity': ['Diminuir quantidade', 'Reducir cantidad'],
  'Increment Quantity': ['Aumentar quantidade', 'Aumentar cantidad'],
  'Product Images': ['Imagens do produto', 'Imágenes del producto'],
  'Backward slide image selector': ['Imagens anteriores', 'Imágenes anteriores'],
  'Forward slide image selector': ['Próximas imagens', 'Imágenes siguientes'],
  'Breadcrumb': ['Caminho de navegação', 'Ruta de navegación'],
  'View More': ['Ver mais', 'Ver más'],
  'Add product to cart': ['Adicionar produto ao carrinho', 'Agregar producto al carrito'],
  'previous': ['anterior', 'anterior'],
  'next': ['próximo', 'siguiente'],
  'Footer Links Navigation': ['Links do rodapé', 'Enlaces del pie de página'],
  'Footer Information': ['Informações da loja', 'Información de la tienda'],
  'Incentives List undefined': ['Vantagens da loja', 'Ventajas de la tienda'],
}

// The search names category facets by level, in the store language or in Portuguese
const FACETS: Record<string, Record<Lang, string>> = {
  1: { en: 'Department', pt: 'Departamento', es: 'Departamento' },
  2: { en: 'Category', pt: 'Categoria', es: 'Categoría' },
}

const UNITS: Record<string, [string, string]> = {
  'business day': ['dia útil', 'día hábil'],
  'business days': ['dias úteis', 'días hábiles'],
  'day': ['dia', 'día'],
  'days': ['dias', 'días'],
  'hour': ['hora', 'hora'],
  'hours': ['horas', 'horas'],
  'minute': ['minuto', 'minuto'],
  'minutes': ['minutos', 'minutos'],
}

export function translateLabel(text: string, lang: Lang): string {
  const facet = /^(?:Category|Categoria|Categoría) ([12])$/.exec(text)
  if (facet) return FACETS[facet[1]][lang]
  if (/^pickup \(.+\)$/.test(text)) return { en: 'Store pickup', pt: 'Retirada na loja', es: 'Recogida en tienda' }[lang]
  if (lang === 'en') return text === 'Incentives List undefined' ? 'Store benefits' : text

  const i = COLUMN[lang]
  if (Object.hasOwn(LABELS, text)) return LABELS[text][i]

  // Search machine-translates colours, sizes and packs ("Navy" as "Marinha")
  const values: Record<string, string> = specValues[lang]
  if (Object.hasOwn(values, text)) return values[text]
  const spec = /^((?:Cor|Color|Tamanho|Tamaño|Talla|Embalagem|Presentación|Material): )(.+)$/.exec(text)
  if (spec && Object.hasOwn(values, spec[2])) return spec[1] + values[spec[2]]

  const pick = (pt: string, es: string) => (i ? es : pt)

  return text
    .replace(/^Subtotal \((\d+) products\)$/, (_, n) => `Subtotal (${n} ${n === '1' ? pick('produto', 'producto') : pick('produtos', 'productos')})`)
    .replace(/^(In|Up to) (\d+) ((?:business )?day|(?:business )?days|hours?|minutes?)$/, (_, prefix, n, unit) =>
      `${prefix === 'In' ? pick('Em', 'En') : pick('Até', 'Hasta')} ${n} ${UNITS[unit][i]}`)
    .replace(/ - Image (\d+) of (\d+)$/, (_, n, total) => ` - ${pick('Imagem', 'Imagen')} ${n} de ${total}`)
    .replace(/^Current page from .+$/, pick('Página atual', 'Página actual'))
    .replace(/^Go to page (\d+) from .+$/, (_, n) => `${pick('Ir para a página', 'Ir a la página')} ${n}`)
}

// What was written here, so the observer never translates a translation
const written = new WeakMap<Node, string>()

const SKIP = 'script,style,noscript,textarea,input'

function translateTree(root: Node, lang: Lang) {
  const text = (node: Node) => {
    const raw = node.nodeValue ?? ''
    const label = raw.trim()
    if (!label || written.get(node) === label || node.parentElement?.closest(SKIP)) return
    const translated = translateLabel(label, lang)
    if (translated === label) return
    written.set(node, translated)
    node.nodeValue = raw.replace(label, () => translated)
  }
  const attribute = (el: Element) => {
    const label = el.getAttribute('aria-label')
    if (!label || written.get(el) === label) return
    const translated = translateLabel(label, lang)
    if (translated === label) return
    written.set(el, translated)
    el.setAttribute('aria-label', translated)
  }

  if (root.nodeType === Node.TEXT_NODE) return text(root)
  if (!(root instanceof Element)) return

  attribute(root)
  root.querySelectorAll('[aria-label]').forEach(attribute)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) text(walker.currentNode)
}

/** Translates the page and keeps up with later renders. Returns the cleanup. */
export function watchFixedLabels(): () => void {
  const lang = document.documentElement.lang.slice(0, 2) as Lang
  if (!['en', 'pt', 'es'].includes(lang)) return () => {}

  const observer = new MutationObserver((records) => {
    for (const { type, target, addedNodes } of records) {
      if (type === 'childList') addedNodes.forEach((node) => translateTree(node, lang))
      else translateTree(target, lang)
    }
  })

  // After load, so the server markup is already hydrated when it changes
  const start = () => {
    translateTree(document.body, lang)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] })
  }
  let timer = 0
  const schedule = () => { timer = window.setTimeout(start, 300) }

  if (document.readyState === 'complete') schedule()
  else window.addEventListener('load', schedule, { once: true })

  return () => {
    window.removeEventListener('load', schedule)
    window.clearTimeout(timer)
    observer.disconnect()
  }
}
