# Deploying Spectra CC on Cloudflare

Services used: Workers, D1, R2, Turnstile. Run every command from the project folder.

**Read this first**
- Workers, D1 and Turnstile need no payment card on the free plan. **R2 does ask for a payment method** when you first enable it (Cloudflare's own getting-started page says an R2 subscription is added at checkout). The R2 free allowance is 10 GB, 1 million writes and 10 million reads a month, and uploads here are capped at 1.5 MB per image and 15 MB per PDF, so a normal site stays at $0. Usage above the allowance is billed and there is no hard spending cap, so set a budget alert (step 2).
- Do not point your real domain at this yet. First deploy to the free `workers.dev` address, test it in a browser, and only then move the domain (step 9).

## 0. Once
```
node -v                 # must be 22 or newer
npm install             # (the package has no lock file, so not "npm ci")
npx wrangler login      # opens the browser to log in to Cloudflare
```

## 1. Database
```
npx wrangler d1 create spectracc
```
Copy the printed `database_id` into `wrangler.jsonc`, replacing `REPLACE_ME` in `d1_databases`.

## 2. File storage (R2)
Dashboard -> Storage & databases -> R2 -> Overview -> complete the checkout to add the R2 subscription (free tier, card required). Then:
```
npx wrangler r2 bucket create spectracc-media
```
Dashboard -> Billing -> Notifications (or "Budget alerts"): add an alert at a small amount, for example $1, so you are emailed if usage ever goes beyond the free allowance.

## 3. Tables and starting data
```
npx wrangler d1 migrations apply spectracc --remote
npx wrangler d1 execute spectracc --remote --file=seed/seed.sql
```
The seed holds settings, the 8 disciplines, 5 social links, and sample/placeholder records as **drafts**. It publishes nothing. Publications starts as "Coming soon".

## 4. First deploy (to a free workers.dev address)
```
npm run cf:deploy
```
The first time, Wrangler asks you to choose a workers.dev subdomain. When it finishes it prints the address, for example `https://spectracc.YOURNAME.workers.dev`. Open it: the site loads, the lists are empty, and `/admin/login` shows "Turnstile is not configured" (that is correct for now).

## 5. Turnstile (bot check on the login), free
Dashboard -> Turnstile -> Add widget. Hostname: the workers.dev host from step 4 (without https://), for example `spectracc.YOURNAME.workers.dev`. Widget mode: Managed. Keep the **site key** and the **secret key**.

## 6. Settings and secrets
Generate two long random values (run twice) and keep them in your password manager, because the admin account depends on them:
```
openssl rand -base64 48
```
```
npx wrangler secret put AUTH_SECRET        # paste the first value
npx wrangler secret put AUTH_PEPPER        # paste the second value
npx wrangler secret put TURNSTILE_SECRET   # paste the Turnstile secret key
```
In `wrangler.jsonc`, under `vars`, fill in `TURNSTILE_SITE_KEY` (the site key) and `SITE_URL` (the workers.dev address, `https://...`). Leave `MEDIA_BASE_URL` empty for now. Never put secrets in `vars`, never add `TURNSTILE_VERIFY_URL`. Then deploy again:
```
npm run cf:deploy
```

## 7. Create the admin account (this also sets up 2FA)
Use the same two secret values in your shell:
```
export AUTH_SECRET='...the first value...' AUTH_PEPPER='...the second value...'
npm run admin:create -- --email you@example.org
```
It prints once: a generated password, an authenticator setup key (plus an `otpauth://` link) and 8 recovery codes. Add the setup key to an authenticator app, store the recovery codes offline, then load the account and delete the file:
```
npx wrangler d1 execute spectracc --remote --file=seed/admin.sql
rm seed/admin.sql
```
Lost phone or password: run this step again for the same email. It replaces the password, the 2FA secret and the recovery codes, and signs everyone out.

## 8. Test it in a browser (do not skip)
On the workers.dev address:
1. `/admin/login`: the Turnstile box appears; sign in with email, password and the 6-digit code.
2. **CPU check.** Sign in and out 3 or 4 times. In the dashboard (Workers -> spectracc -> Metrics / Logs) or with `npx wrangler tail`, look for "Exceeded CPU Limit" / error 1102. If it shows up, see docs/AUTH.md (Cloudflare Access in front of /admin, or Workers Paid). Do not lower the hash strength.
3. Admin -> Settings: contact, social links, region, site title/description.
4. Add one real item of each kind (a team member, a project, a case study, a publication, a course). Publish, open it on the public site, unpublish, confirm the public page is gone. Upload an image and a PDF.
5. Click through the public site on a computer and on a phone and compare with the old site: menu and submenus, loading screen, light/dark switch, Team network and filters, Case Study slider, figures, Course search and filters, copy buttons on Contact. **This has never been checked in a browser.** Send what looks different.
6. `/robots.txt` and `/sitemap.xml` load.

## 9. Move your real domain (only after step 8 looks right)
1. Dashboard -> Workers & Pages -> spectracc -> Settings -> Domains & Routes -> add your domain.
2. Turnstile widget -> add the new hostname. Change `SITE_URL` in `wrangler.jsonc` to the new address and redeploy.
3. Optional but recommended: keep images off the free request quota. R2 -> spectracc-media -> Settings -> Custom Domains -> add `media.your-domain`, set `MEDIA_BASE_URL` to `https://media.your-domain`, redeploy.
4. The old site used Cloudflare Pages (`wrangler.toml`). Remove its domain binding only after the new site is serving the domain. Old links like `/#projects` and `/#course-detail/<id>` are forwarded automatically.

## Limits to remember (free plan)
100,000 Worker requests a day (static files are free and unlimited; each page view, and each image served through `/media`, runs the Worker; error 1027 = limit reached); 10 ms CPU per request; 3 MB compressed Worker (now about 1.2 MB); D1 5 million row reads and 100,000 row writes a day (past that, queries fail rather than bill); R2 as described above.

## Rolling back
Dashboard -> Workers -> spectracc -> Deployments: roll back to the previous version. For the database see D1 Time Travel in the Cloudflare docs and check the retention for your plan.
