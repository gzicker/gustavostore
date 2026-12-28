/**
 * FastStore formats prices with `minimumFractionDigits: 0` and has no setting
 * for it, so R$ 444,90 is shown as "R$ 444,9". Currency amounts formatted that
 * way get two digits here, and whole amounts stay short ("$89").
 * Runs on server and client, so both render the same text.
 */
type Options = Intl.NumberFormatOptions & { trailingZeroDisplay?: string }

const withCents = (options?: Options): Options | undefined =>
  options?.style === 'currency' && options.minimumFractionDigits === 0
    ? {
        ...options,
        minimumFractionDigits: 2,
        trailingZeroDisplay: 'stripIfInteger',
      }
    : options

const PATCHED = Symbol.for('gustavostore.priceFormat')
const intl = Intl as typeof Intl & { [PATCHED]?: true }

export const setupPriceFormat = () => {
  if (intl[PATCHED]) return

  intl[PATCHED] = true
  Intl.NumberFormat = new Proxy(Intl.NumberFormat, {
    apply: (target, _, [locale, options]) =>
      new target(locale, withCents(options) as Intl.NumberFormatOptions),
    construct: (target, [locale, options]) =>
      new target(locale, withCents(options) as Intl.NumberFormatOptions),
  })
}
