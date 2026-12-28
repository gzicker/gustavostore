import index from './spanishIndex.json'

/**
 * Intelligent Search shows our Spanish names but finds nothing for any word in
 * es-ES until VTEX Support enables the language. Until then the words are matched
 * here and the search receives the product ids, so sorting, filters and paging
 * stay native. Delete with spanishIndex.json once es-ES search works.
 */
const words = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word))

const STOP_WORDS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'con', 'en', 'para', 'un', 'una', 'y'])

// "lámparas" finds "lámpara", "sillones" finds "sillón"
const stem = (word: string) =>
  word.length > 4 ? word.replace(/(?<=[^aeiou])es$|s$/, '') : word

const products = Object.entries(index as Record<string, string>).map(
  ([id, text]) => ({ id, words: words(text) })
)

export function spanishTerm(term: string): string {
  const wanted = words(term).map(stem)
  if (!wanted.length || /^[\w.]+:/.test(term)) return term

  const ids = products
    .filter((product) =>
      wanted.every((word) => product.words.some((w) => w.startsWith(word)))
    )
    .map(({ id }) => id)

  return ids.length ? `product:${ids.join(';')}` : term
}
