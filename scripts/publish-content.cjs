// Publishes content/index.cjs to the VTEX CMS (Content Platform), en-US and pt-BR in the same entry.
// usage: VTEX_TOKEN="$(vtex local token)" node scripts/publish-content.cjs <branch-name> [--merge]
const { entries } = require('../content/index.cjs')
const ACCOUNT = 'gustavostore'
const STORE = 'faststore'
const LOCALES = ['en-US', 'pt-BR']
const BASE = `https://api.vtexcommercestable.com.br/api/content-platform/manage/${ACCOUNT}/${STORE}`
const [, , branchName, flag] = process.argv
const token = (process.env.VTEX_TOKEN || '').trim().split('\n').pop()
if (!token || !branchName) throw new Error('VTEX_TOKEN and a branch name are required')

const call = async (method, path, body) => {
  const res = await fetch(`${BASE}/${path}`, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 900)}`)
  return text ? JSON.parse(text) : null
}
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
let nextId = Date.now()
const list = (values) => ({ $fnType: 'array', values: Object.fromEntries(values.map((v, $position) => { const id = nextId++; return [id, { ...v, id, $position }] })) })
const plain = (v) => Array.isArray(v) ? (v.every(isObject) ? list(v.map(plain)) : v) : isObject(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v
const localize = (en, pt, path = '') => {
  if (JSON.stringify(en) === JSON.stringify(pt)) return plain(en)
  if (Array.isArray(en) && Array.isArray(pt) && en.length === pt.length && [...en, ...pt].every(isObject)) return list(en.map((v, i) => localize(v, pt[i], `${path}[${i}]`)))
  if (isObject(en) && isObject(pt)) return Object.fromEntries([...new Set([...Object.keys(en), ...Object.keys(pt)])].map((k) => [k, localize(en[k], pt[k], `${path}.${k}`)]))
  if (isObject(en) || isObject(pt) || Array.isArray(en) || Array.isArray(pt)) throw new Error(`en-US and pt-BR differ in shape at ${path}`)
  return { $fnType: 'switch', varyByKeys: ['locale'], cases: { [LOCALES[0]]: en ?? '', [LOCALES[1]]: pt ?? '' }, defaultCase: en ?? '' }
}

;(async () => {
  const [en, pt] = LOCALES.map((l) => entries(l))
  const live = (await call('GET', 'branches/main/entries')).entries
  const branches = await call('GET', 'branches')
  const branch = branches.find((b) => b.name === branchName) || (await call('POST', 'branches', { name: branchName, description: 'Content from the storefront repository' }))
  const id = branch.id || branch.branchId
  for (const [i, entry] of en.entries()) {
    const found = live.filter((e) => e.contentTypeId === entry.type)
    if (found.length > 1) throw new Error(`more than one ${entry.type} entry on main`)
    await call('POST', `branches/${id}/commits`, {
      message: `Update ${entry.type}`, contentTypeId: entry.type, data: localize(entry.data, pt[i].data, entry.type),
      ...(found[0] ? { entryId: found[0].id } : { entryName: entry.name }),
    })
    console.log('saved', entry.type)
  }
  console.log('validate', JSON.stringify(await call('GET', `branches/${id}/validate`)).slice(0, 2500))
  if (flag === '--merge') console.log('merge', JSON.stringify(await call('POST', 'merges', { sourceBranch: id, targetBranch: 'main' })).slice(0, 600))
})().catch((e) => { console.error(e.message); process.exit(1) })
