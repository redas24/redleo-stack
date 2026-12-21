# YouTube share text: contact form with Cloudflare Turnstile

NOTE: steps follow site/contact-worker/DEPLOY.md in the redleo-stack repo. The guide URL below only works after the site is redeployed.

## Title ideas
- Does your contact form actually work? Quick test (Cloudflare Turnstile)
- Test your contact form in 12 seconds

## Description (copy-paste)
Quick test of a contact form protected by Cloudflare Turnstile: fill in name, email and message, let Turnstile verify you, send, and check the success message.

How the setup works (short guide):
1. The page is plain HTML. Turnstile (Cloudflare dashboard > Turnstile > Add widget, Managed mode, your domain only) gives a public site key and a private secret key.
2. In the page, load https://challenges.cloudflare.com/turnstile/v0/api.js and add <div class="cf-turnstile" data-sitekey="YOUR_SITE_KEY"></div> inside the <form>. It adds a hidden field cf-turnstile-response.
3. The form posts to a Cloudflare Worker (/api/contact). The Worker checks the fields and a honeypot, then sends the token with your secret key to https://challenges.cloudflare.com/turnstile/v0/siteverify. Only if the reply has "success": true does it send the email (Cloudflare Email Service, to a verified address).
4. The secret key and your inbox address are Worker secrets (wrangler secret put), never in the repo. Tokens are single-use and expire after about 5 minutes.
5. Test with Cloudflare's dummy keys first: site key 1x00000000000000000000AA (always passes), 2x00000000000000000000AB (always blocks); secret 1x0000000000000000000000000000000AA (always passes). Then switch to real keys.
6. type="email" gives the browser message "Please include an '@'" you can see at the start of the video. It is a convenience, not security, so the Worker validates too.

Full written guide: https://redas23.com/guides/contact-form-turnstile/

Checklist before you publish: real keys in place, test dummy keys removed, server verifies the token, success and error messages work, the form clears after sending.

## Tags
contact form, cloudflare turnstile, captcha alternative, web development, website tutorial, shorts
