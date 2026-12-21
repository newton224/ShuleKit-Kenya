# Deploying ShuleKit Kenya

Follow the steps in order. Do the whole thing with **M-Pesa sandbox** first and only switch to production once a test purchase works end to end.

## 0. Before you start

- GitHub repository: `newton224/ShuleKit-Kenya`
- Accounts: Supabase, Vercel, Safaricom Daraja developer portal
- A domain (`shulekit.co.ke`) is optional at first; Vercel and most hosts give you a free test address.

## 1. Supabase (database, login, file storage)

1. Create a project (choose a region close to Kenya, for example Europe or South Africa if offered; there is no Nairobi region).
2. **Project settings, API:** copy the Project URL, the `anon` key and the `service_role` key.
3. **SQL editor:** run these files in order, each as its own query:
   1. `supabase/migrations/20261216000001_core_schema.sql`
   2. `supabase/migrations/20261216000002_rls_and_grants.sql`
   3. `supabase/migrations/20261216000003_storage.sql`
   4. `supabase/migrations/20261216000004_checkout.sql`
   5. `supabase/migrations/20261216000005_downloads.sql`
   6. `supabase/migrations/20261216000006_admin.sql`
   7. `supabase/seed.sql`
4. **Storage:** you should now see four buckets: `covers`, `previews`, `promo` (public) and `resources` (**private**). If `resources` shows as public, stop and fix it before going on.
5. **Authentication, URL configuration:** set *Site URL* to your live address and add `https://<your-address>/auth/callback` (and `http://localhost:3000/auth/callback` for local work) to *Redirect URLs*.
6. **Authentication, Email templates:** change the confirm-signup and reset-password links as described in the README.
7. **Authentication, SMTP:** Supabase's built-in email sender is heavily rate-limited and meant for testing. Before launch, add your own SMTP provider (for example Resend, Brevo or Amazon SES) so verification and reset emails reach real customers.
8. **Authentication, providers, Email:** keep *Confirm email* turned on.

## 2. Choose how to host the website

ShuleKit is a standard Next.js app (Node.js 20 or newer). Pick **one** option. All of them need the same settings, listed once here.

### Settings every host needs

| Variable | Value | Secret? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | your live address, e.g. `https://shulekit.co.ke` (no trailing slash) | no |
| `NEXT_PUBLIC_CONTACT_EMAIL` | the support address you actually monitor | no |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL | no |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | no |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key | **yes** |
| `MPESA_ENV` | `sandbox` for now | no |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET` | from Daraja | **yes** |
| `MPESA_SHORTCODE` | `174379` in the sandbox | no |
| `MPESA_PASSKEY` | from Daraja | **yes** |
| `MPESA_CALLBACK_URL` | `https://<your-domain>/api/mpesa/callback` | no |
| `MPESA_CALLBACK_SECRET` | a new long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` | **yes** |

Optional: `NEXT_PUBLIC_FACEBOOK_URL`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_X_URL`, `NEXT_PUBLIC_YOUTUBE_URL` (a footer link appears only when set).

Two things to know:

- Variables starting with `NEXT_PUBLIC_` are built into the website's code, so **after changing one you must rebuild/redeploy**. Changing the others needs a restart or redeploy.
- Enter secrets only in your host's environment-variable settings. Never put them in the zip, in GitHub or in a chat.

### Option A: GitHub + Vercel (easiest, free to start)

1. Vercel, Add New, Project, import `newton224/ShuleKit-Kenya`. Framework: Next.js (auto). Leave build settings alone.
2. Add the variables above (Production and Preview) and deploy. Every push to GitHub then redeploys automatically.

### Option B: Upload a zip (no GitHub needed)

1. Create the zip: in the project folder run `npm run package`. This makes `shulekit-source.zip` with no secrets, no `node_modules` and no build output. (No terminal? Delete `node_modules`, `.next` and any `.env*` file other than `.env.example`, then zip the folder.)
2. Upload it where your host takes a zip:
   - **Vercel:** unzip locally, then `npx vercel` in the folder (it uploads directly), or drag the folder into vercel.com/new.
   - **Netlify:** Add new site, Deploy manually, or `npx netlify deploy --build --prod` in the unzipped folder. Netlify detects Next.js itself (`netlify.toml` is included).
   - **cPanel / shared hosting with "Setup Node.js App":** upload and extract the zip, set the application root to that folder, startup file `server.js` (see Option D), add the variables in the app's settings, run NPM Install, then the build (step 3 of Option D), then Restart.
   - **Any other host that runs Node.js:** see Option D.
3. Set the environment variables on that host, then build/deploy.

### Option C: Docker on your own server (VPS), with automatic HTTPS

Works on any Linux server with Docker (DigitalOcean, Hetzner, AWS Lightsail, Contabo, a local VPS, and so on).

1. Install Docker, copy the project to the server (the zip works), and in that folder run `cp .env.example .env`. Fill in `.env` with the table above, and add one more line: `DOMAIN=shulekit.co.ke`.
2. Point your domain's **A record** (and `www`) at the server's public IP (see "Your own domain" below). Open ports 80 and 443.
3. Run `docker compose up -d --build`. Caddy fetches and renews the HTTPS certificate on its own, and the site is live on your domain.
4. To update: copy the new code over, then `docker compose up -d --build` again. Logs: `docker compose logs -f app`.

Only Docker, not Compose? `docker build -t shulekit --build-arg NEXT_PUBLIC_SITE_URL=... --build-arg NEXT_PUBLIC_SUPABASE_URL=... --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=... --build-arg NEXT_PUBLIC_CONTACT_EMAIL=... .` then `docker run -d -p 3000:3000 --env-file .env shulekit`. Put any HTTPS proxy (Nginx, Caddy, Cloudflare) in front of port 3000.

### Option D: Plain Node.js (Railway, Render, Fly.io, a VPS without Docker, cPanel Node)

1. On the server, in the project folder: `npm ci`.
2. Build with the variables present: `NEXT_OUTPUT=standalone npm run build` (or simply `npm run build` and `npm start`).
3. For the standalone build, copy the static files next to it once, then start:
   ```bash
   cp -r .next/static .next/standalone/.next/static
   cp -r public .next/standalone/public 2>/dev/null || true
   PORT=3000 HOSTNAME=0.0.0.0 node .next/standalone/server.js
   ```
   Keep it running with your host's process manager (`pm2 start`, systemd, or the host's "Start command" field). The plain alternative is `npm run build && npm start`.
4. Put HTTPS in front of it. Managed hosts (Railway, Render, Fly.io) do this for you. On a bare VPS use Caddy, Nginx with Certbot, or Cloudflare.

Health check URL for any host or uptime monitor: `/api/health` (returns `{"status":"ok"}`).

> Tested here: the zip was unzipped on a clean folder, installed, built and served, and the home page, `/api/health` and admin gating all worked. The Docker image, Compose file, Netlify and cPanel steps follow the same build but were **not** run on those platforms from this environment, so check each on first use.

## Your own domain (for example shulekit.co.ke)

1. **Buy it** from a registrar that sells `.co.ke` names (KENIC-accredited registrars in Kenya, or `.com` from any registrar). Use your real details and keep the account secure with two-step verification, because the domain controls your email and your site.
2. **Point it at your host.** In the registrar's DNS settings:
   - **Vercel:** add the domain under Settings, Domains, and create the records Vercel shows (usually an `A` record for the bare domain and a `CNAME` for `www`).
   - **Netlify / Railway / Render / Fly:** add the domain in the host's dashboard; it tells you the exact `A`/`CNAME` records.
   - **Your own server (Option C):** an `A` record for `@` and for `www` pointing to the server's IP.
3. Wait for DNS to update (minutes to a few hours). HTTPS certificates are issued automatically by all the hosts above.
4. **Then update the three places that contain your address:**
   - `NEXT_PUBLIC_SITE_URL` and `MPESA_CALLBACK_URL` on your host, then rebuild/redeploy;
   - Supabase, Authentication, URL configuration: Site URL and the `/auth/callback` redirect URL;
   - your Daraja app's settings if you registered a callback address there.
5. **Business email** (such as `hello@shulekit.co.ke`): set it up with your registrar or an email host and add SPF/DKIM records so your messages are not marked as spam. This also helps Supabase's emails (step 1.7).

Check the Admin overview: the **Setup check** card turns green when the site address and M-Pesa settings are complete.

## 3. Your first admin

1. Register on the live site and verify your email.
2. In the Supabase SQL editor run (with your email):
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
3. Open `/admin`.

## 4. Publish the first real resource

1. Admin, Resources, New resource: fill in the details and save.
2. Upload the paid file (PDF, Word, PowerPoint, Excel or ZIP, up to 50 MB) and an optional cover.
3. Publish. It appears on the site within a minute.

## 5. M-Pesa sandbox test

1. Make a second test account (a customer, not your admin).
2. Add the resource to the cart and check out with a Safaricom **test** number from the Daraja simulator, or your own number in the sandbox.
3. Expected: a prompt, then "Payment received" on the status page, the item under *My Purchases*, and a working *Download*.
4. In Admin, Payments, confirm the payment shows `success` with a receipt code.
5. Try the unhappy paths too: cancel the prompt, enter a wrong PIN, and let a prompt expire. Each should end on a clear message with nothing granted.

If the status page stays on "Waiting" forever, the callback is not reaching the site: check `MPESA_CALLBACK_URL` is the public HTTPS address, `MPESA_CALLBACK_SECRET` is identical in Vercel and what the site sent, and look at the Vercel function logs for `/api/mpesa/callback`. Admin, Payments, "Needs review" will list the stuck payment.

## 6. Going live with real money

You need all of these. None can be skipped.

- [ ] A registered business and a **Paybill or Till number** (Safaricom, via your M-Pesa business account).
- [ ] A Daraja **production app** approved through Safaricom's go-live process, with your production consumer key, secret and **passkey**. (For a Till, also set `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline` and `MPESA_PARTY_B=<till number>`.)
- [ ] Production variables set in Vercel: `MPESA_ENV=production`, the production key, secret, shortcode and passkey. **Generate a fresh `MPESA_CALLBACK_SECRET`.** Rotate any sandbox credential that was ever shared in chat or email.
- [ ] A real `MPESA_CALLBACK_URL` on your own domain (HTTPS).
- [ ] One real purchase of the cheapest resource, with your own phone, checked end to end, then refunded through M-Pesa if you wish.
- [ ] Own SMTP provider configured (step 1.7).
- [ ] Privacy Policy, Terms and Refund Policy reviewed by a Kenyan lawyer. The included pages are drafts. If you collect personal data of Kenyans, check your obligations under the Data Protection Act, 2019 (including registration with the Office of the Data Protection Commissioner, where required).
- [ ] The contact email in the footer and legal pages is one you answer.
- [ ] Nothing on the site claims KICD approval or endorsement unless you hold it.

## 7. After launch

- **Backups:** on a paid Supabase plan enable daily backups (and Point-in-Time Recovery if you can). Free projects have none.
- **Monitoring:** check Admin, Overview for the "payments need review" banner daily at first. Watch Vercel logs for `[mpesa]` and `[checkout]` lines.
- **Duplicate or disputed payments:** there is no automatic refund. Reverse through your M-Pesa business portal and note it for your records.
- **Rate limiting:** the built-in limiter is per server instance. For heavy traffic add a shared store (Upstash Redis) behind `lib/rate-limit.ts`.
- **Secrets hygiene:** rotate keys if anyone who should not have them has seen them. The service-role key and Daraja secrets must exist only in Vercel's environment settings.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Pages say accounts are unavailable | Supabase variables missing or the deployment has not been redone after adding them |
| Sign-up email never arrives | Supabase's default sender is throttled; set up SMTP |
| Email link says "expired" in another browser | Email templates were not changed to the `token_hash` form |
| Checkout says payments are unavailable | An `MPESA_*` variable is missing or invalid (the Vercel log names which) |
| "Prompt not sent" / credentials rejected | Wrong consumer key or secret, or `MPESA_ENV` does not match where they were created |
| Paid but nothing unlocked | Callback not received: see step 5, then Admin, Payments, "Needs review" |
| Upload fails on the resource page | Run migration 3 (buckets); check `SUPABASE_SERVICE_ROLE_KEY` is set |
