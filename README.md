# Heritage Capital

A polished, fully interactive front-end demo for a fictional community bank. Built with **React 19, TypeScript, Vite 8, Tailwind CSS 4, and react-router**.

Live demo: https://heritage-capital.zencon-agency.workers.dev

> **Demo brand notice.** Heritage Capital is an illustrative brand. Rates, balances, holdings, contact details, and legal copy are examples only and do not constitute an offer. No real accounts, deposits, loans, or trades exist.

## What's included

- 16 routes: Home, Personal, Business, Loans, Investments (+ 8 asset-class pages), Wealth, Currencies, About, Contact, Login, Dashboard, 404, and legal pages (Privacy, Terms, Accessibility, Disclosures).
- 8-language i18n (en, es, fr, de, pt, ar/RTL, zh, hi) with locale-aware formatting.
- Multi-currency display (9 currencies incl. BTC/NGN) persisted to `localStorage`.
- Market data + FX tables with a built-in demo feed and an optional live-data adapter.
- Working contact form (Netlify Function + Resend) with validation, success/error states, and a mailto fallback.
- Demo sign-in that creates a client-side session and opens a member dashboard (illustrative balances/holdings).

## Getting started

```bash
npm install
npm run dev      # start Vite dev server
```

Other scripts:

```bash
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build
npm run test     # run the Vitest suite
npm run lint     # run oxlint
```

## Environment variables

Copy `.env.example` to `.env` for local builds. Client vars are prefixed with `VITE_`.

| Variable | Purpose | Default |
| --- | --- | --- |
| `VITE_SITE_URL` | Canonical origin for `canonical`/`og:url` tags | production workers.dev URL |
| `VITE_CONTACT_ENDPOINT` | URL the contact form posts to | `/api/contact` |
| `VITE_MARKET_DATA_ENDPOINT` | Optional live quotes endpoint | demo feed |
| `VITE_MARKET_DATA_TOKEN` | Bearer token for quotes | — |
| `VITE_FX_RATE_ENDPOINT` | Optional live FX endpoint | static rates |
| `VITE_FX_RATE_TOKEN` | Bearer token for FX | — |

### Contact function env vars (server-side, set in Netlify)

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | API key from [resend.com](https://resend.com) |
| `CONTACT_TO_EMAIL` | Inbox that receives messages |
| `CONTACT_FROM_EMAIL` | Verified sender, e.g. `Heritage Capital <noreply@yourdomain.com>` |

If the function env vars are missing, the form returns a clear error and surfaces a direct `mailto:` fallback instead of failing silently.

## Deploying to Cloudflare Pages

This is a static SPA, so Cloudflare Pages serves it directly.

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and pick this repository.
2. Set **Build command** to `npm ci && npm run build` and **Build output directory** to `dist`.
3. Deploy. SPA deep links (e.g. `/investments/stocks`) are handled by `public/_redirects` (`/* /index.html 200`).

If you later add a backend, put the contact handler in a `functions/` directory (Cloudflare Pages Functions). Without one, the form shows a direct `mailto:` fallback instead of pretending to send.

### Alternative: Netlify

A `netlify.toml` and `netlify/functions/contact.mjs` (Resend) are included for Netlify. Import the repo, leave **Base directory** blank, and the build/publish settings come from `netlify.toml`. Add the function env vars above under **Site settings → Environment variables**. To test the function locally, run `netlify dev` via the Netlify CLI.

### Using a different backend

The contact form posts to `VITE_CONTACT_ENDPOINT`, so you can point it at a Vercel/Render endpoint instead. The endpoint should accept `POST` JSON `{ name, email, topic, message }` and return `2xx` on success.

## Notes before a real launch

- Replace demo contact details, rates, and copy with approved institutional information.
- Have the legal pages reviewed by counsel.
- Connect a live market/FX provider if real numbers are required.
- The sign-in is a demo session only; wire a real identity provider for production auth.
