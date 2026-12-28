// Serves content/ in the Content Platform data-plane format, for local development only.
const http = require('http')
const path = require('path')
const PORT = Number(process.env.CONTENT_PORT || 3939)
const file = path.join(__dirname, '../content/index.cjs')
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const m = url.pathname.match(/^\/api\/content-platform\/data\/[^/]+\/[^/]+\/([^/]+)\/entries(?:\/(slug\/)?(.+))?$/)
  const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
  if (!m) return send(404, {})
  for (const k of Object.keys(require.cache)) if (k.startsWith(path.dirname(file))) delete require.cache[k]
  const [, type, bySlug, key] = m
  try {
    const entries = require(file).entries(url.searchParams.get('locale') || 'en-US').filter((e) => e.type === type)
    if (!key) return send(200, { entries: entries.map(({ id, name, data }) => ({ id, name, ...(url.searchParams.get('content') === 'all' && { blobContent: data }) })) })
    const hit = entries.find((e) => (bySlug ? e.data.slug === decodeURIComponent(key) : e.id === key))
    return hit ? send(200, hit.data) : send(404, {})
  } catch (e) { console.error(e); return send(500, { error: String(e) }) }
}).listen(PORT, '127.0.0.1', () => console.log(`content server on ${PORT}`))
