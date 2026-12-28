# Jameel's Kitchen

Menu website for Jameel's Kitchen, a home kitchen in Mumbra, with a cart that
sends the order on WhatsApp and an admin panel for editing the menu.

- Live site: https://jameels-kitchen.pages.dev
- Admin panel: https://jameels-kitchen.pages.dev/admin/
- Hosting: Cloudflare Pages, connected to this GitHub repo. **Every push to
  `main` deploys the site** (about a minute). No build step.

## Files

| Path | What it is |
| --- | --- |
| `menu.js` | **All content**: categories, dishes, prices, contact details, photos. Written by the admin panel |
| `index.html`, `styles.css`, `app.js` | The public menu page, its look, and the script that draws it from `menu.js` |
| `terms.html` | Terms and conditions (no-refund policy); charges and areas are filled from `menu.js` |
| `admin/orders.js`, `functions/api/order.js`, `functions/api/orders.js`, `shared/orders.mjs` | Orders page: a copy of each order is kept in Cloudflare KV (`ORDERS`, set in `wrangler.toml`) for 30 days |
| `privacy.html` | Privacy policy |
| `credits.html` | Photo credits page, filled from `menu.js` |
| `media/` | Photos (and later videos), one per category |
| `admin/` | The admin panel page |
| `functions/api/` | Cloudflare Pages Functions behind the admin panel: `login`, `menu`, `save` |
| `shared/` | Code used by both the admin page and the functions (menu rules, GitHub calls) |
| `tests/` | Automated tests (`npm test`) |
| `og.png`, `apple-touch-icon.png` | Link-preview image (WhatsApp shares) and home-screen icon |
| `serve.js` | Small local preview server for the public site only |

## Admin panel

Open `/admin/`, enter the admin password, edit, press **Publish changes**.
You can change the tagline, WhatsApp number, packing and delivery charges, free
delivery areas and the UPI ID, add / rename / reorder / delete
categories and dishes, set prices, veg or non-veg, notes, category colours, and
upload or remove category photos (photos are shrunk to 1200 px in the browser).

Publishing checks the menu, then writes `menu.js` and any new photos to this
repo as one commit ("Menu update from the admin panel"). Cloudflare then
redeploys, so changes show on the site after about a minute. Photos that are no
longer used are deleted in the same commit. Every change is in the git history
and can be undone by reverting its commit.

### One-time setup (two Cloudflare secrets)

The panel refuses to work until both exist. Run each command and type the value
when asked; they are stored encrypted by Cloudflare and are not in this repo.

```
npx wrangler pages secret put ADMIN_PASSWORD --project-name jameels-kitchen
npx wrangler pages secret put GITHUB_TOKEN --project-name jameels-kitchen
```

- `ADMIN_PASSWORD`: the password for the panel. Make it long; anyone who has it
  can change the menu.
- `GITHUB_TOKEN`: a GitHub *fine-grained personal access token* limited to the
  `pmurtaza/JameelsKitchen` repository with **Contents: Read and write** and
  nothing else (GitHub → Settings → Developer settings → Fine-grained tokens).

Secrets apply from the next deployment, so push any commit (or press "Retry
deployment" in the Cloudflare dashboard) after setting them.

## Working on the code

```
node serve.js        # public site only, http://127.0.0.1:8094
npm run dev          # site + admin panel + functions, http://127.0.0.1:8788
npm test             # run the tests
```

For `npm run dev`, copy `.dev.vars.example` to `.dev.vars` first. With
`DRY_RUN=1` the admin panel checks a save and reports what it would commit,
without touching GitHub. The same tests run on GitHub for every push.

`menu.js` can still be edited by hand: keep it valid JSON between
`window.KITCHEN =` and the final `;`, and run `npm test` before pushing.

The script font (Kaushan Script) and body font (Nunito) load from Google Fonts.
