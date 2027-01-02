# PetFinder

A single-seller pet store: Next.js, TypeScript, Tailwind CSS, Lucide, and Supabase.

## Run it (no accounts needed)

Needs Node 20.9 or newer.

```bash
npm install
npm run setup   # creates .env.local and prints your admin password
npm run dev     # http://localhost:3000   (admin at /admin)
```

Without Supabase settings, data is kept in `.data/db.json`, seeded with sample pets.
Delete `.data` to start again. The local store is for preview and single-server testing only.

## Connect Supabase

1. Create a project. In the SQL editor run `supabase/schema.sql`, then `supabase/storage.sql`.
2. Run `supabase/seed.sql` for sample pets. At minimum run its category and breed lines.
3. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (the secret or service role key) and restart.

Row level security is on with no policies, so only your server can read or write.
Never put the secret key in a `NEXT_PUBLIC_` variable.

## Connect payments

| | Paystack | Flutterwave (v3 API) |
|---|---|---|
| `PAYMENT_PROVIDER` | `paystack` | `flutterwave` |
| Keys | `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET` | `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_HASH` |
| Webhook URL | `SITE_URL/api/webhooks/paystack` | `SITE_URL/api/webhooks/flutterwave` |

Use test keys first, then swap in live keys. `SITE_URL` must be your real https address in production.
For Flutterwave, use a v3 secret key; v4 credentials work differently.

An order is marked paid only after the server asks the provider and the reference, amount and
currency match. Redirect parameters and webhook bodies are never trusted on their own.

## Customer accounts

Visitors must create an account to add pets to a cart or check out. Passwords are stored hashed
(scrypt), and sessions are signed with `ADMIN_SESSION_SECRET`, which must be set in production.
"Forgot password" emails a link that works once, for 30 minutes. It needs `RESEND_API_KEY`,
`EMAIL_FROM` (on a domain verified with Resend) and the correct `SITE_URL`. Under `npm run dev`
without email settings, the link is printed in your terminal. There is no email verification at sign-up.

## How stock works

- Placing an order holds each pet for 30 minutes.
- A verified payment marks the pets sold.
- If money arrives after the pet has gone to someone else, the order is marked
  **needs review** so you can refund it. Refunds are done in your provider's dashboard.
- Publishing a listing requires ticking the review box, health information, a price and a photo.

## Delivery and store details

Contact details, currency, delivery and collection are set in `.env.local` (see `.env.example`).
Delivery fees are set per category in Admin > Categories; an order pays the largest one.

## Before launch

- [ ] Replace sample pets, health text and photos with your own. Sample photos are hot-linked
      from Wikimedia Commons and were chosen by filename and description, so check each one.
- [ ] If you keep any Commons photo, follow its licence (see `/credits`).
- [ ] **African Grey parrots:** they are on CITES Appendix I and Nigerian law restricts their
      capture and sale. Get advice before listing one. The sample listing is held unpublished.
- [ ] Check permit and animal welfare rules for every species you sell.
- [ ] Have a lawyer finish the Privacy Policy and Terms, including refunds.
- [ ] Set up email (`RESEND_API_KEY`, `EMAIL_FROM` with a verified domain).
- [ ] Make a real test payment, including a cancelled one, and confirm the webhook arrives.
- [ ] Add rate limiting at your host. The built-in limit is per server instance, and someone
      could otherwise place unpaid orders to keep pets on hold.

## Deploy

Use Supabase and any Node host (for example Vercel). Add the variables from `.env.local` to the host.
Vercel caps request bodies at about 4.5 MB, so upload photos one or two at a time there.

## Commands and layout

`npm test` (order rules and database SQL) · `npm run typecheck` · `npm run build`

```
src/app          pages and API routes      src/actions    server actions
src/components   reusable UI               src/lib        orders, payments, auth, database
supabase         SQL                       tests
```
