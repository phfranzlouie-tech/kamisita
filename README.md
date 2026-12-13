# Kamiseta Bohol — custom T-shirt shop for Boholanos

Next.js 16 (App Router) · Neon Postgres (Drizzle) · Vercel Blob · free AI image generation · QR payment with manual verification.

## What's inside
- **Storefront**: home, ready-made designs, design studio (3 modes: ready-made / AI / upload), cart, checkout, order page, order tracking.
- **Interactive editor**: shirt styles + colours, drag/resize, front / back / left sleeve / right sleeve, printing instructions.
- **Server-side pricing** (`src/lib/pricing.ts`): the browser only *displays* prices; orders are re-priced on the server and rejected if the total changed.
- **Bohol shipping**: all 48 LGUs seeded with placeholder fees — edit them in Admin → Shipping fees.
- **QR payment**: admin uploads a GCash/bank QR; customer pays the exact total and uploads a receipt. Orders are **never** auto-marked paid — admin clicks "Payment verified".
- **Admin** (`/admin`): orders + status updates (with messages the customer sees), payment verification, shirt types/colours/sizes/fabrics, design catalog, shipping fees, handcrafted ₱99 toggle, QR/account settings, all customer AI/uploaded artwork.

## Deploy to Vercel (≈10 minutes)
1. Push this folder to a GitHub repo and **Import** it in Vercel.
2. In the Vercel project → **Storage**: create **Neon Postgres** and **Blob** and connect both (this adds `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`).
3. Project → **Settings → Environment Variables**, add:
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD` (long passphrase), `SESSION_SECRET` (`openssl rand -base64 32`)
   - `HF_TOKEN` — free token from https://huggingface.co/settings/tokens (permission: "Make calls to Inference Providers")
   - optional `POLLINATIONS_API_KEY` (fallback provider)
4. Create the tables and sample data once, from your computer:
   ```bash
   npm i -g vercel && vercel link && vercel env pull .env.local
   npm install
   npm run db:push     # creates tables
   npm run db:seed     # shirt types, colours, sizes, 7 Bohol designs, 48 locations
   ```
5. Redeploy. Open `/admin/login` → **Settings & payment**: upload your QR, enter account name/number, review fees. Then **Shipping fees** and **Shirts & prices**.

## Local development
`cp .env.example .env.local`, fill it in (any Postgres URL works locally), then `npm run db:push && npm run db:seed && npm run dev`.

## Things to know
- **AI cost/limits**: Hugging Face's free tier is rate-limited and can queue under load; Pollinations is the fallback. Each visitor is limited to N generations/hour (Admin → Settings). Swapping providers = edit `src/lib/ai.ts`.
- **Handcrafted ₱99** applies per shirt, only to AI/uploaded designs; every such order shows a "HANDCRAFTED REQUEST" badge to admin.
- **Files**: designs/receipts are stored in Vercel Blob with unguessable URLs. Blob URLs are not login-protected; for stricter privacy of receipts, move them to a Blob private store and serve through an admin-only route.
- **Customer updates** appear on the order tracking page (reference + mobile number). Email/SMS notifications are not included — add a provider in `src/app/admin/actions.ts` if wanted.
- Admin login is a single shared account with an HttpOnly signed cookie. Add more admins / 2FA before growing a team.
- Before launch: test a real GCash payment end-to-end, and confirm the AI provider's terms allow commercial printing.
