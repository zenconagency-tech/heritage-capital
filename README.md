# Heritage Capital

A polished, fully interactive front-end for a community bank. Built with **React 19, TypeScript, Vite 8, Tailwind CSS 4, and react-router**.

Live: https://heritage-capital.zencon-agency.workers.dev

## What's included

- 16 routes: Home, Personal, Business, Loans, Investments (+ 8 asset-class pages), Wealth, Currencies, About, Contact, Login, Dashboard, 404, and legal pages (Privacy, Terms, Accessibility, Disclosures).
- 8-language i18n (en, es, fr, de, pt, ar/RTL, zh, hi) with locale-aware formatting.
- Multi-currency display (9 currencies incl. BTC/NGN) persisted to `localStorage`.
- Market data + FX tables with a built-in sample feed and an optional live-data adapter.
- Working contact form (Cloudflare Worker + Resend) with validation, success/error states, and a mailto fallback.
- Sign-in that creates a client-side session and opens a member dashboard (balances/holdings).

## Getting started

```bash
npm install
npm run dev      # start Vite dev server
```

Other scripts:

```bash
npm run build    # type-check + production build to dist/
npm run deploy   # build + wrangler deploy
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
| `VITE_MARKET_DATA_ENDPOINT` | Optional live quotes endpoint | sample feed |
| `VITE_MARKET_DATA_TOKEN` | Bearer token for quotes | — |
| `VITE_FX_RATE_ENDPOINT` | Optional live FX endpoint | static rates |
| `VITE_FX_RATE_TOKEN` | Bearer token for FX | — |
| `VITE_ENABLE_ADMIN` | Enable the admin area (`/admin`) and content hydration | `false` |

### Contact form secrets (server-side)

Set as Cloudflare Worker secrets (`wrangler secret put <NAME>`) or Netlify environment variables.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | API key from [resend.com](https://resend.com) |
| `CONTACT_TO_EMAIL` | Inbox that receives messages |
| `CONTACT_FROM_EMAIL` | Verified sender, e.g. `Heritage Capital <noreply@yourdomain.com>` |

If the secrets are missing, the form returns a clear error and surfaces a direct `mailto:` fallback instead of failing silently.

### Transaction settlement alerts (server-side, optional)

Sends an email (Resend) and SMS (Termii) when a transaction is persisted as **settled/successful** (member deposit/payment/crypto trade, or an admin-created/transitioned successful transaction). No alerts are sent for pending/failed/non-settled events. Missing provider config is skipped safely (the transaction still succeeds).

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Reused for alert emails |
| `ALERT_FROM_EMAIL` | Alert sender (falls back to `CONTACT_FROM_EMAIL`) |
| `ALERT_SUPPORT_EMAIL` | Support address shown in the alert |
| `BRAND_NAME` | Brand name in the alert (default: Heritage Capital) |
| `APP_BASE_URL` | App URL included in the alert |
| `TERMII_API_KEY` | Termii SMS API key |
| `TERMII_SENDER_ID` | Approved Termii sender ID |
| `TERMII_BASE_URL` / `TERMII_CHANNEL` | Optional Termii overrides |

### Live chat widget (build-time, optional)

The site can load a responsive live-chat widget globally (see `src/components/LiveChat.tsx`). Configure one provider via build-time `VITE_*` vars:

- **LenoChat (recommended):** set `VITE_LENOCHAT_LICENSE` to the license key from your LenoChat dashboard/widget install snippet (loads the official `https://my-cdn.lenochat.com/lenochat.js` loader).
- **Tawk.to fallback:** set `VITE_TAWK_PROPERTY_ID` and `VITE_TAWK_WIDGET_ID`.
- **Other provider:** set `VITE_LIVECHAT_SCRIPT_URL` to the provider's embed script URL.

If none are set, no chat widget is loaded.

### Admin/content backend secrets (server-side)

Set as Cloudflare Worker secrets (`wrangler secret put <NAME>`) or Netlify environment variables.

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service-role key (server-only) |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password |
| `SESSION_SECRET` | Secret used to sign the admin session cookie |

## Admin area

The site ships with an admin panel at `/admin` that lets an admin add, edit, and delete site content, rates, products, and member accounts. It follows the same auth model as the Vault Bank backend: a hard-coded admin credential (set via env) plus a signed, HTTP-only session cookie, with every management route behind a `requireAdmin` gate and Supabase used as the persistence layer.

1. Run `supabase/schema.sql` in your Supabase SQL editor to create the tables. Existing databases should also run `supabase/transfer-details-migration.sql` and `supabase/bank-name-migration.sql` to add the bank-transfer identifier columns used by the domestic/international transfer form.
2. Set the backend secrets above as Cloudflare Worker secrets (or Netlify env vars). These are server-only; the admin panel never receives the Supabase service key.
3. Set `VITE_ENABLE_ADMIN=true` in your build environment (for local development, put it in `.env.local`).
4. Restart the dev server or redeploy, then sign in at `/admin`.

The admin login is handled by `/api/admin/login` on the backend, which checks `ADMIN_EMAIL` / `ADMIN_PASSWORD` and signs a session cookie; Supabase is used server-side for persistence. The frontend does not initialize a Supabase client, so `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not required for the admin panel.

The public site still renders instantly from static defaults and hydrates from the backend only when `VITE_ENABLE_ADMIN=true`, so the build works and looks correct without any backend configured.

## Deploying to Cloudflare Workers

The site is deployed as a Cloudflare Worker that serves the static build (`dist`) and exposes the `/api/*` routes (contact form, admin/content API) from a single `worker.mjs` entry, configured by `wrangler.jsonc`.

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Workers** and connect this repository.
2. Set **Build command** to `npm ci && npm run build` and **Deploy command** to `npx wrangler deploy`.
3. Add the secrets above with `wrangler secret put <NAME>`.
4. Set the `VITE_*` build variables in the dashboard (or a `.env` file).
5. Deploy. SPA deep links are handled by `wrangler.jsonc`'s `assets.not_found_handling`.

Local equivalents: `npm run dev` (Vite only) and `wrangler dev` (full Worker + assets).

### Alternative: Netlify

A `netlify.toml` and `netlify/functions/*.mjs` (Resend contact + admin API) are also included. Import the repo, leave **Base directory** blank, and the build/publish settings come from `netlify.toml`. Add the function env vars above under **Site settings → Environment variables**. To test locally, run `netlify dev` via the Netlify CLI.

### Using a different backend

The contact form posts to `VITE_CONTACT_ENDPOINT`, so you can point it at a Vercel/Render endpoint instead. The endpoint should accept `POST` JSON `{ name, email, topic, message }` and return `2xx` on success.

## Notes before launch

- Have the legal pages reviewed by counsel.
- Connect a live market/FX provider if real numbers are required.
- The sign-in uses a client-side session; wire a real identity provider for production auth.
