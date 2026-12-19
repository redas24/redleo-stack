# Deploy the contact form (step by step)

This guide sets up the contact form on https://redas23.com/contact/. When a visitor sends the form, a small program called a **Cloudflare Worker** checks the message and emails it to you. Nothing new runs on the VPS.

Each step says **what** to do and **why**.

## How it fits together

```
Visitor's browser
   │  fills in /contact/ (static page, served by Caddy on the VPS)
   │  Turnstile checks "is this a human?"
   ▼
POST /api/contact  ──►  Cloudflare Worker (this folder)
                          • checks fields, honeypot, Turnstile token
                          • sends email via Cloudflare Email Service
                          ▼
                     your inbox (Gmail, through Email Routing)
```

The VPS only serves the static HTML page. The Worker does everything else, so the server never handles the form data.

---

## Step 1: Email Routing for redas23.com (you may have done this already)

**What:** In the Cloudflare dashboard, open **redas23.com → Email → Email Routing**. Add your Gmail as a **destination address** and click the verification link Cloudflare sends you. Then create a rule that forwards `contact@redas23.com` to that Gmail.

**Why:** Email Routing receives mail for `@redas23.com` and forwards it to Gmail. It also gives visitors a real address to write to. The Worker needs a **verified destination** to send to, and on the Free plan Cloudflare only sends to verified addresses. Verifying your Gmail here is what makes it allowed.

## Step 2: Turn on Email Sending for redas23.com

**What:** Run this from the `site/contact-worker` folder (you need Node.js 18 or newer):

```sh
npm install
npx wrangler login
npx wrangler email sending enable redas23.com
```

If the command is not available in your Wrangler version, do the same in the dashboard: **Email → Email Sending → Onboard domain → redas23.com**. Follow the DNS records it shows. They are usually added to the zone automatically.

**Why:**
- `npm install` downloads Wrangler, the tool that builds and deploys the Worker. Its version is pinned in `package.json`.
- `wrangler login` opens your browser so Wrangler can deploy to your Cloudflare account. It asks for permission once. No password is stored in the repo.
- Email Sending adds DNS records (SPF and DKIM). They prove to Gmail and other providers that messages really come from redas23.com. Without them, the messages go to spam or get rejected.

## Step 3: Create the Turnstile widget

**What:** In the Cloudflare dashboard, open **Turnstile → Add widget**.
- Name: `redas23 contact`
- Domains: `redas23.com` (only the production domain)
- Widget mode: **Managed**

Copy the **Site key** and the **Secret key**. Put the site key into `site/html/contact/index.html`, replacing `REPLACE_WITH_SITE_KEY`. Keep the secret key for Step 5.

**Why:** Turnstile is Cloudflare's free check against bots. The page shows a small widget. It gives the browser a one-time token. The Worker sends that token to Cloudflare to confirm a real visitor solved it. The **site key** is public and is safe in the HTML. The **secret key** is private, so it goes into the Worker as a secret (Step 5), never into the repo.

Only list the production domain. Turnstile checks the domain of each request, so the widget won't work on `localhost` unless you add it too.

## Step 4: Check the settings in `wrangler.jsonc`

**What:** Open `site/contact-worker/wrangler.jsonc` and check:
- `routes` points to `redas23.com/api/contact`. This means only that one address runs the Worker.
- `CONTACT_FROM` is an address on redas23.com (default `noreply@redas23.com`). It is the sender, not where replies go.
- `TURNSTILE_HOSTNAMES` is `redas23.com`.

**Why:** The route tells Cloudflare which requests belong to the Worker. Everything else (all other pages) still goes straight to your VPS. The file is public, so it contains **no** private addresses or keys. Your Gmail and the keys go in as secrets in the next step.

## Step 5: Store the secrets

**What:** Run these two commands. Each one asks you to type the value.

```sh
npx wrangler secret put TURNSTILE_SECRET
npx wrangler secret put CONTACT_TO
```

- For `TURNSTILE_SECRET`, paste the **secret key** from Step 3.
- For `CONTACT_TO`, type your **Gmail address** (the one verified in Step 1).

**Why:** A secret is stored encrypted on Cloudflare and is never shown again in the dashboard. Keeping your Gmail out of the repo matters because the repo is public, and it keeps your personal email out of search results and scrapers.

## Step 6: Deploy the Worker

**What:**

```sh
npx wrangler deploy
```

Wrangler prints the Worker's name and the route it is attached to.

**Why:** This uploads the code to Cloudflare's network and attaches it to `redas23.com/api/contact`. From then on, every form submission is handled there.

## Step 7: Publish the contact page

**What:** Make sure the Turnstile site key is in `site/html/contact/index.html` (Step 3). Then, on your computer in the repo folder, copy the site to the VPS the same way as the other pages:

```sh
cd ~/redleo-stack
git pull
scp -r site/html vps:~/site/
```

(`vps` is the SSH alias for the Oracle server.)

Caddy serves files straight from that folder, so there is no restart. Check that https://redas23.com/contact/ loads.

**Why:** The form page is plain HTML. Caddy serves it, and Caddy does not need to know about the Worker. The Worker only takes over the `/api/contact` address.

## Step 8: Test it

1. Open https://redas23.com/contact/ and send a message from a real browser.
2. You should land back on `/contact/` with a green "Thanks, your message was sent" box.
3. Check your Gmail. The subject starts with `Contact form:`. Click **Reply** to check that the reply goes to the visitor's address (it is set as Reply-To).
4. If something fails, open **Workers & Pages → redas23-contact → Logs** in the dashboard. The Worker logs the reason, for example `Turnstile check failed` or `Sending the contact email failed`.

**Why:** Testing the full path once tells you more than reading the code. The logs show what happened if it didn't work.

## If the page shows an error

| Message on the page | What it means | What to do |
|---|---|---|
| "Please check the form…" | A field is empty, the email looks wrong, or the message is too long. | Fill in the fields again. |
| "The security check failed or expired." | Turnstile rejected the token, or the widget is set for another domain. | Check the domain list in the Turnstile widget and the `TURNSTILE_HOSTNAMES` var. Try again. |
| "Something went wrong on our side." | The Worker could not send the email, or a secret is missing. | Check the Worker logs. Check that `CONTACT_TO` is verified in Email Routing and that Email Sending is enabled for redas23.com. |
| Form does nothing or goes to a 404 | The Worker route is not active, or the page was not uploaded. | Run `npx wrangler deploy` again and check the route in the dashboard. |

## Notes

- **Spam:** the honeypot field, Turnstile and the length limits block most bots. If spam still gets through, add a Cloudflare rate-limit rule on `/api/contact`.
- **Privacy:** the [privacy page](https://redas23.com/privacy/) describes the form. Update it if you change what the form collects.
- **Changing the email address:** run `npx wrangler secret put CONTACT_TO` again. No code change needed.
- **Local testing:** `npx wrangler dev` runs the Worker on your computer. Email sending in local mode may not deliver real mail, so use Step 8 on the deployed version to test delivery.
