# kasidit-site

Landing page for [Kasidit](https://github.com/kasidit-wansudon/kasidit), an AI coding framework for Claude Code. The same address answers `curl` with a short shell script that prints the install steps.

**Live:** https://kasi.kasion.dev (Cloudflare Worker `kasi-installer`)

## Run

```bash
cd web
npm install
npm run dev     # http://localhost:5173
```

This shows the page only. The `curl` answer comes from the Worker in `main.js`.

## Deploy

By hand; the repository has no publish workflow. Wrangler needs Node 22 (`nvm use 22`).

```bash
cd web && npm run build && cd ..    # type-check, then write dist/
npx wrangler@4 deploy
```

`dist/` is not in git, so always build first.

## Layout

```
web/                 the page: Vite, React, Tailwind
  src/data/site.ts   version, hooks, benchmark, install lines, links
  public/            copied into dist/ as it is; data/catalog.json lists commands and agents
main.js              Worker: browsers get dist/, other clients get the script
install-script.js    the script that curl receives
public/, CNAME       left from the old GitHub Pages site, not used by the Worker
```

## Good to know

- `main.js` picks by User-Agent, and only on `/`. A client without a browser name in it gets the script, not the page.
- A new framework version means editing `VERSION` in `site.ts`, the title and counts in `web/index.html`, the "New in" line in `web/src/components/Sections.tsx`, and `catalog.json`. The counts on the page itself are computed.
- Everything in `web/public/` goes online, also files the page does not read (`data/content.json`, `data/voice.md`).
- `kasi.kasion.dev` is not in `wrangler.toml`. The domain is linked to the Worker in Cloudflare.
- Install commands are written twice: `install-script.js` and `INSTALL_LINES` in `site.ts`. Change both.
- `install-script.js` must stay a JS string. Cloudflare's firewall blocks the upload of a raw shell file.

MIT, see `LICENSE`.
