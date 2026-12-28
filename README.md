# Gustavo Store

Demo department store (fashion, home, grocery, business) on VTEX FastStore v4. Demo data only.

| Store | URL | Currency | Trade policy |
|---|---|---|---|
| US | https://gustavostore.vtex.app/ | USD | 1 |
| Brazil | https://gustavostore.vtex.app/pt-BR | BRL | 2 |

- Locales, currencies and trade policies come from the account bindings, read at build time.
- Page content lives in the VTEX CMS (Admin > Content). `content/index.cjs` holds the source text and `scripts/publish-content.cjs` sends it to a CMS branch.
- `yarn dev` needs Node 24 and the `FS_DISCOVERY_APP_KEY` / `FS_DISCOVERY_APP_TOKEN` environment variables. Never commit them.
- Every push to `main` is deployed by FastStore WebOps.
