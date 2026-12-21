# ShuleKit Kenya

*Empowering Teachers. Inspiring Learners.*

A marketplace for Kenyan CBC (Competency-Based Curriculum) teaching and learning resources: find a resource, pay with M-Pesa, download it securely.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Safaricom Daraja (M-Pesa) · Vercel

## Status

| Area | State |
| --- | --- |
| Design system, light/dark theme, responsive layout | Done |
| Homepage, browse, filters, resource pages, legal pages, SEO | Done (reads real data; shows honest empty states until resources are published) |
| Database schema, Row Level Security, storage buckets | Done and tested (`npm run test:db`) |
| Registration, login, logout, email verification, password reset | Built; needs your Supabase project to run (see below) |
| Customer dashboard: purchases, downloads, orders with M-Pesa receipts, saved resources, profile | Built; needs your Supabase project |
| Reviews and ratings | Built: only verified buyers can review; averages and structured data appear only when real reviews exist; admins can remove abusive ones |
| Checkout, M-Pesa STK Push, callback settlement, payment status page | Built and tested against a mocked Daraja and the real database rules. **Not yet exercised against Safaricom's live sandbox** (needs a deployed or tunnelled HTTPS callback URL; see "M-Pesa setup"). |
| Secure downloads (purchase check, download limit, 60-second signed links, history) | Built and database-tested; needs a real uploaded file to try end to end (the admin uploader is Phase 7) |
| Admin area: overview, resources (upload, price, publish), categories/grades/subjects, orders, payments, users, reports with CSV export, settings, audit log | Built; needs your Supabase project and a first admin (see below). Not yet clicked through against a live database. |

Nothing on the site fakes a payment, a download, a review or a sale.

Deploying: see [DEPLOYMENT.md](./DEPLOYMENT.md) (GitHub + Vercel, zip upload, Docker/VPS with automatic HTTPS, plain Node hosts, and your own domain).

## Run locally

Requires Node.js 20.9+.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Without Supabase variables the site still runs: browsing shows empty states and sign-in pages say accounts are unavailable.

## Set up Supabase (one-time)

1. Create a project at supabase.com and copy **Project URL**, **anon key** and **service_role key** (Project settings, API) into `.env.local`. The service-role key is server-only. Never prefix it with `NEXT_PUBLIC_`.
2. In the SQL editor, run these files **in order**:
   1. `supabase/migrations/20261216000001_core_schema.sql`
   2. `supabase/migrations/20261216000002_rls_and_grants.sql`
   3. `supabase/migrations/20261216000003_storage.sql`
   4. `supabase/migrations/20261216000004_checkout.sql`
   5. `supabase/migrations/20261216000005_downloads.sql`
   6. `supabase/migrations/20261216000006_admin.sql`
   7. `supabase/seed.sql` (CBC levels, grades, resource types, subjects)
3. **Authentication, URL Configuration:** set *Site URL* to your site (e.g. `http://localhost:3000`) and add `<site>/auth/callback` to *Redirect URLs*.
4. **Authentication, Email templates:** so verification and reset links also work when the email is opened in a different browser, change the link in these templates:
   - Confirm signup: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup&next=/dashboard?notice=verified`
   - Reset password: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
5. **Make yourself the first admin:** register on the site, verify your email, then run in the SQL editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Roles cannot be changed from the website or API by anyone, by design.

> Future migrations must repeat the pattern in `...0002_rls_and_grants.sql`: Supabase grants new tables to `anon`/`authenticated` by default, so every new table needs RLS enabled, explicit grants and policies.

## M-Pesa setup (Daraja)

1. Create an app at developer.safaricom.co.ke and enable **M-Pesa Express (STK Push)**. In the sandbox the shortcode is `174379` and the passkey, consumer key and secret are shown on the app page.
2. Put the values in `.env.local` / Vercel (see `.env.example`): `MPESA_ENV`, `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`.
3. Generate `MPESA_CALLBACK_SECRET` (a long random string) and set `MPESA_CALLBACK_URL` to `https://<your-domain>/api/mpesa/callback`. The app gives Safaricom `<MPESA_CALLBACK_URL>/<MPESA_CALLBACK_SECRET>`. It must be public HTTPS: `localhost` cannot receive callbacks, so use a Vercel deployment or a tunnel while testing.
4. Test in the sandbox with Safaricom's test numbers before going live. For **production** you need a Paybill or Till, Safaricom's go-live approval, and your production passkey. Set `MPESA_ENV=production`, and for a Till set `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline` and `MPESA_PARTY_B`.

How a payment is protected:

- The server recreates the order from **database prices**; amounts sent by the browser are ignored.
- Daraja does not sign callbacks, so the callback URL carries the secret and any other path is a 404.
- The database settles a payment only if it is one we created, the paid amount equals the order total, a receipt number is present, the receipt has never been used before, and it has not been settled already (replays do nothing).
- If a callback is lost, the status page asks Daraja about the payment. Daraja's query returns no receipt, so only **failures** are applied that way; a payment is never granted without the callback's receipt. A "success" with no callback stays pending for an admin to resolve.
- Every callback is stored in `mpesa_callbacks` for audit.

## Security model (short version)

- **Deny by default:** all table privileges are revoked and granted back minimally; RLS limits rows.
- **Paid files are private.** `resources.storage_path` is not readable through the API by anyone (column-level privilege); the `resources` storage bucket has no read policy. Downloads use short-lived signed URLs minted on the server after verifying the purchase and the per-purchase download limit (`app_settings`).
- **Orders, payments and purchases are written only on the server** (service role). Users cannot create or edit them. Database triggers also refuse a purchase without a paid order, an order marked paid without a successful payment for the full amount, a "success" payment without an M-Pesa receipt, and receipt reuse.
- **Users cannot change their own role, status or email.** Signup metadata is never trusted for roles.
- The service-role key lives in `lib/supabase/admin.ts`, which imports `server-only` so the build fails if it is ever pulled into browser code.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm test` | Unit tests (validation, redirects, phone numbers, filters, rate limiting) |
| `npm run test:db` | Applies the migrations to a real Postgres engine and checks RLS, privileges and payment/purchase integrity |
| `npm run db:seed:generate` | Regenerates `supabase/seed.sql` from `lib/taxonomy.ts` |
| `npm run package` | Creates `shulekit-source.zip` (no secrets, no node_modules) to upload to a host |
| `npm run verify` | All of the above plus a production build |

## Admin area

Sign in as the admin you created, then open **/admin** (also linked from your dashboard). Everyone else gets a 404.

- **Resources:** create, edit, price, upload the paid file and a cover, publish or unpublish. Files upload straight to private storage with a one-off signed token. The server then checks the real file header (a renamed program or web page is rejected), the size, and a SHA-256 hash to refuse duplicate files.
- **Payments:** a "Needs review" filter lists payments still waiting after 15 minutes or with a mismatched amount. If you have seen the real M-Pesa message, you can confirm it by typing the receipt code. It goes through the same safety rules as a callback.
- **Users:** suspend, reactivate, change role. You cannot change your own account, and the database refuses to remove the last active admin.
- **Reports:** revenue, daily totals, top resources, by type; CSV downloads (spreadsheet formulas in text are neutralised).
- **Reviews and activity log:** remove abusive reviews; browse every admin change (who, what, when).

## Known limitations

- There is no admin screen for coupons, bundles or the contributor programme yet (the tables exist).

- The sign-in/sign-up rate limiter is in-memory (best effort per server instance). Supabase Auth applies its own limits too. Payment endpoints will need a shared store (e.g. Upstash Redis).
- A customer who pays after a long delay on a second order for the same item could be charged twice; the 3-minute "one prompt at a time" guard makes this unlikely, but there is no automatic refund. Duplicate payments need a manual M-Pesa reversal.
- Accounts with order history cannot be hard-deleted (financial records are retained); they would be anonymised.
- Legal pages are well-structured drafts. Have a Kenyan lawyer review them before launch.

## Content and rights

Only publish resources you created or have permission to distribute. Do not claim KICD approval unless it has been verified.
