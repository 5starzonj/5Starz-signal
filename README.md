# 5starz: set up your paid website

This folder is the whole business side of 5starz:

- **Your website**: a sales page, pricing, FAQ, and Terms, Privacy and Risk pages.
- **Payments**: monthly subscriptions through Stripe. Customers cancel or change their card themselves.
- **Login**: subscribers type their email and get a 6-digit code. No passwords.
- **The app**: only paying subscribers can open it. Your server fetches Coinbase and Kalshi data for them, so the Kalshi target and YES/NO prices are always exact.
- **Live track record**: the server runs the signals itself every minute and logs every BTC scalp flip and Kalshi call with its real result (Kalshi P&L at the price at the time of the call). Members see it on the Track record page; the sales page shows it once there are 20+ settled calls.
- **Alerts**: push notifications to phones and computers, plus email alerts.
- **Watchlist** of 9 coins, a chart you can drag, zoom and expand, the Kalshi edge view, and **Train settings** in Backtest.
- **Phone-friendly**: bottom tabs on phones, and members can add it to their home screen like an app.

It needs Node 20 or newer and one package (`web-push`, installed automatically by Render).

---

## What you need (about an hour the first time)

| Account | What it's for | Cost |
|---|---|---|
| Domain name (Namecheap, Cloudflare, Porkbun…) | Your web address, like 5starz.com | Yearly fee |
| GitHub | Holds the code so Render can run it | Free |
| Stripe | Takes payments | A fee per payment |
| Resend | Sends login-code emails | Free tier |
| Render | Runs the website 24/7 | Monthly fee for the "Starter" plan (the free plan sleeps, so don't use it) |

Check each company's site for current prices.

---

## Step 1: Stripe (payments)

1. Make a Stripe account at stripe.com. Stay in **Test mode** (toggle at the top) while you set up.
2. **Product catalog → Add product.** Name it "5starz membership", choose **Recurring**, **Monthly**, and set your price.
3. Open the product and copy the price ID (starts with `price_`). That's `STRIPE_PRICE_ID`.
4. **Developers → API keys**: copy the **Secret key** (starts with `sk_test_`). That's `STRIPE_SECRET_KEY`.
5. **Settings → Billing → Customer portal**: turn on "Cancel subscriptions" and "Update payment methods", then click **Save**. The Manage billing button needs this saved once.

## Step 2: Resend (login emails)

1. Make an account at resend.com.
2. **Domains → Add domain**, enter your domain, and add the DNS records it shows at your domain company. Wait until it says Verified.
3. **API Keys → Create**. Copy it (starts with `re_`). That's `RESEND_API_KEY`.
4. `EMAIL_FROM` is the sender, for example `5starz <login@yourdomain.com>`.

## Step 3: GitHub (store the code)

1. Make an account at github.com, then **New repository**, name it `5starz`, make it **Private**, and create it.
2. Click **uploading an existing file** and drag in everything from this folder, including the `site` and `lib` folders (skip `node_modules` and `data` if you have them). Don't upload a `.env` file if you made one. Click **Commit changes**.

## Step 4: Render (run the site)

1. Make an account at render.com and connect your GitHub.
2. **New → Blueprint**, pick your `5starz` repo. Render reads `render.yaml` and sets most things up.
   The blueprint also adds a small **disk** (where the track record and alert settings are saved). Disks need a paid instance type, which you're using anyway.
3. Fill in the settings it asks for:
   - `BASE_URL`: `https://yourdomain.com` (no slash at the end)
   - `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `RESEND_API_KEY`, `EMAIL_FROM` from the steps above
   - `SUPPORT_EMAIL`: where customers can reach you
   - `ADMIN_EMAILS`: your own email, so you get free access
   - `PRICE_LABEL`: what the website shows, like `$19 / month`. Make it match your Stripe price.
   - `BUSINESS_NAME`: your name or business name (used on the legal pages)
4. Click **Apply**. In a minute or two your site is live at a `.onrender.com` address.
5. **Settings → Custom Domains** on the service: add your domain and create the DNS record it shows at your domain company.

## Step 5: Test before you go live

1. Open your site and click **Subscribe**.
2. Pay with Stripe's test card `4242 4242 4242 4242`, any future date, any CVC.
3. You should land in the app, logged in. Check that the status says **Live** and that Kalshi mode shows the target.
4. Go to **Account → Manage billing** and try cancelling.
5. Log out, then log back in with the emailed code.

## Step 6: Go live

1. In Stripe, switch off Test mode and repeat Step 1 (make the product and price again in live mode, and copy the live `sk_live_` key and live `price_` ID).
2. Put the live values into Render's **Environment** tab and save. Render restarts the site.

---

## Updating a site you already set up

You already have version 1 running. To switch to this version:

1. In your GitHub repo, click **Add file → Upload files** and drag in everything from this folder (including the `site` and `lib` folders, but not `node_modules` or `data`). Click **Commit changes**. This replaces the old files.
2. In Render, open your 5starz service:
   - **Settings → Build Command**: set it to `npm install --omit=dev`.
   - **Disks → Add disk**: name `data`, mount path `/var/data`, size 1 GB.
   - **Environment**: add `DATA_DIR` = `/var/data`.
3. Render redeploys by itself. If it doesn't, click **Manual Deploy → Deploy latest commit**.

Without the disk, the app still works, but the track record and alert settings reset whenever Render restarts or redeploys.

## Alerts

- **Push notifications** work on Android, Windows, Mac and Linux browsers. On iPhone, members must first tap Share → **Add to Home Screen**, open 5starz from the home screen, then turn on push (Apple's rule). The keys for push are created automatically and saved on the disk.
- **Email alerts** use the same Resend account as login codes.
- Alerts, the track record and the edge view use the standard rules on BTC, so every member sees the same calls.

## Restyling

See **STYLE-GUIDE.md**. It explains which file ChatGPT can change safely (`site/app.css`) and has a message you can paste to it.

## Running it on your own computer (optional)

With Node 20+ installed, open a terminal in this folder and run `node server.js`, then open http://localhost:3000.
Run `npm install` first. With no Stripe key it runs in **test mode**: anyone who logs in gets access, and login codes print in the terminal, not by email.

## Settings reference

All settings are listed in `.env.example`. `TRIAL_DAYS` adds a free trial (for example `3`). Promo codes you create in Stripe work at checkout automatically.

---

## Before you take real money (talk to a lawyer about these)

- **Trading-advisor rules.** Selling signals on Kalshi contracts may fall under CFTC rules for commodity trading advisors. There is an exemption for advice that is the same for everyone and published online, as long as you don't give personal advice or trade for anyone. 5starz is built that way: every subscriber sees the same signals. Don't add one-on-one advice or account management without checking first.
- **Data terms.** The server uses Coinbase's and Kalshi's public data. Read the Kalshi Developer Agreement and Coinbase's API terms to confirm you can show their data in a paid product.
- **Legal pages.** `/terms`, `/privacy` and `/risk` are starter templates. They say 5starz gives general information, isn't advice, and doesn't trade for anyone. Have a lawyer review them for your situation. They're in `server.js` under `LEGAL`.
- **Marketing.** Don't promise profits or win rates. Show real, dated results with the risk disclosure.
- **Taxes.** You may need to collect sales tax. Stripe Tax can do it (Stripe dashboard → Tax).
