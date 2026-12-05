# jaredaller.com

This repository is the GitHub Pages site for [jaredaller.com](https://jaredaller.com). One workflow builds the Sunday School app and publishes it together with the other static pages.

## Layout

| URL | Source | What it is |
| --- | --- | --- |
| `/` | `index.html` | The current folio. It meta-refreshes to the Canva site. Replace this one file when the new portfolio is ready. The rest of the site does not depend on it. |
| `/church-map/` | `church-map/` | Bethania Ward second-hour class map. One static page, copied as-is. |
| `/sundayschool/` | `sundayschool-app/` | Bethania Ward Sunday School schedule. A Vite, React, and TypeScript app, built with `base: '/sundayschool/'`. |

`CNAME` contains `jaredaller.com`. `.nojekyll` stays so Pages serves the files as they are. `404.html` is the GitHub Pages fallback: a missing path under `/sundayschool/` is sent back into the app (so a refresh or a deep link still loads it). Any other missing path stays a normal 404 and does not touch the home page or the class map.

## Local development

The Sunday School app is the only part that needs a build.

```bash
cd sundayschool-app
npm install
npm run dev
```

Open [http://localhost:5173/sundayschool/](http://localhost:5173/sundayschool/).

Look around without signing in: [http://localhost:5173/sundayschool/?preview=1](http://localhost:5173/sundayschool/?preview=1). That sample stays in the browser. It does not read or write the database, and it does not send email. `/?preview=empty` shows the same screens before any Sundays or subs have been added.

`npm test` checks dates, the sub text, the schedule rules, and the magic-link return URL. `npm run build` typechecks and writes `sundayschool-app/dist/`.

Optional Supabase overrides live in `sundayschool-app/.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). If they are unset, the app uses the public Bethania project defaults in `sundayschool-app/src/lib/supabase.ts`. The key in the app is public by design. Row level security decides what a signed-in teacher can read or change. Do not put a service role key in this repository.

On the public site, a magic link returns to `https://jaredaller.com/sundayschool/`. On localhost it returns to that dev origin plus `/sundayschool/` (for example `http://localhost:5173/sundayschool/`). The app still sets `shouldCreateUser: false`, so signing in does not create an account.

### Assemble the site the way Actions does

```bash
cd sundayschool-app
npm ci
npm test
npm run build
cd ..
bash scripts/assemble-site.sh
```

That writes `_site/` with `index.html`, `church-map/index.html`, and `sundayschool/index.html`. Asset URLs in the app point at `/sundayschool/assets/`.

## What to click before the domain serves this site

Merging to `main` runs `.github/workflows/pages.yml`. The deploy job can publish only after Pages is set to GitHub Actions.

### 1. GitHub Pages

On this repository: **Settings → Pages**.

- **Build and deployment → Source:** GitHub Actions.
- **Custom domain:** `jaredaller.com`.
- **Enforce HTTPS** after GitHub has issued the certificate. That checkbox appears once the domain is saved and DNS points here. If the domain was saved while the old redirect was still in place, open this page again after the Namecheap change and save `jaredaller.com` once more, then turn on Enforce HTTPS.

### 2. Namecheap

On the `jaredaller.com` domain, replace the **root URL-redirect** record with these **A** records:

- `185.199.108.153`
- `185.199.109.153`
- `185.199.110.153`
- `185.199.111.153`

Optionally add a **CNAME** for `www` pointing at `bodyodor.github.io`.

Leave the **MX** records and **SPF** alone.

### 3. Supabase Auth

In the existing Bethania project: **Authentication → URL Configuration**.

- **Site URL:** `https://jaredaller.com/sundayschool/`
- **Redirect URLs:** `https://jaredaller.com/sundayschool/**` and `http://localhost:5173/**` (or whatever port `npm run dev` prints).

This does not change the database, and it does not send email or create users. Teachers still have to be invited in **Authentication → Users** before a link will work. Details are in `sundayschool-app/README.md`.
