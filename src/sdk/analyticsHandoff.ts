/** Cookie names and measurement ID set in GTM (analytics/build_gtm.py). */
const CLIENT = 'gs_ga'
const SESSION = 'gs_ga_SD0WGQT2TZ'

/**
 * Checkout is on another domain, where GA4 would count the shopper as a new visit.
 * Adds the GA4 cookies to the address so Checkout's GTM can carry on the same one.
 */
export function withAnalyticsVisit(url: string) {
  const jar = new Map(
    document.cookie.split('; ').map((pair) => {
      const at = pair.indexOf('=')
      return [pair.slice(0, at), pair.slice(at + 1)] as const
    })
  )
  const client = jar.get(CLIENT)
  const session = jar.get(SESSION)
  if (!client || !session) return url
  const value = encodeURIComponent([client, session, Date.now()].join('~'))
  return `${url}${url.includes('?') ? '&' : '?'}gs_ga=${value}`
}
