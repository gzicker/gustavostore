// Publishes content/index.cjs to the VTEX CMS (Content Platform), all locales in the same entry.
// usage: VTEX_TOKEN="$(vtex local token)" node scripts/publish-content.cjs <branch-name> [--merge]
const { entries } = require('../content/index.cjs')
const ACCOUNT = 'gustavostore'
const STORE = 'faststore'
const LOCALES = ['en-US', 'pt-BR', 'es-ES']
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
// versions: one value per locale, in LOCALES order; the first one is the fallback
const localize = (versions, path = '') => {
  const [base] = versions
  if (versions.every((v) => JSON.stringify(v) === JSON.stringify(base))) return plain(base)
  if (versions.every((v) => Array.isArray(v) && v.length === base.length && v.every(isObject))) return list(base.map((_, i) => localize(versions.map((v) => v[i]), `${path}[${i}]`)))
  if (versions.every(isObject)) return Object.fromEntries([...new Set(versions.flatMap(Object.keys))].map((k) => [k, localize(versions.map((v) => v[k]), `${path}.${k}`)]))
  if (versions.some((v) => isObject(v) || Array.isArray(v))) throw new Error(`the locales differ in shape at ${path}`)
  return { $fnType: 'switch', varyByKeys: ['locale'], cases: Object.fromEntries(LOCALES.map((l, i) => [l, versions[i] ?? ''])), defaultCase: base ?? '' }
}

;(async () => {
  const all = LOCALES.map((l) => entries(l))
  const live = (await call('GET', 'branches/main/entries')).entries
  const branches = await call('GET', 'branches')
  const branch = branches.find((b) => b.name === branchName) || (await call('POST', 'branches', { name: branchName, description: 'Content from the storefront repository' }))
  const id = branch.id || branch.branchId
  for (const [i, entry] of all[0].entries()) {
    const found = live.filter((e) => e.contentTypeId === entry.type)
    if (found.length > 1) throw new Error(`more than one ${entry.type} entry on main`)
    await call('POST', `branches/${id}/commits`, {
      message: `Update ${entry.type}`, contentTypeId: entry.type, data: localize(all.map((e) => e[i].data), entry.type),
      ...(found[0] ? { entryId: found[0].id } : { entryName: entry.name }),
    })
    console.log('saved', entry.type)
  }
  console.log('validate', JSON.stringify(await call('GET', `branches/${id}/validate`)).slice(0, 2500))
  if (flag === '--merge') console.log('merge', JSON.stringify(await call('POST', 'merges', { sourceBranch: id, targetBranch: 'main' })).slice(0, 600))
})().catch((e) => { console.error(e.message); process.exit(1) })
