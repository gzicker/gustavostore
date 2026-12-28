// Sends Content Platform data-plane reads to scripts/content-server.cjs. Used only by scripts/dev.sh.
const http = require('http')
const https = require('https')
const original = https.request
https.request = function (options, ...rest) {
  const p = options && (options.path || options.pathname)
  if (typeof p === 'string' && p.startsWith('/api/content-platform/data/')) {
    return http.request({ path: p, method: 'GET', headers: { accept: 'application/json' }, hostname: '127.0.0.1', port: Number(process.env.CONTENT_PORT || 3939) }, ...rest)
  }
  return original.call(this, options, ...rest)
}
