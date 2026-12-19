# Roadmap and priorities (updated 2026-12-12)

I'm learning as I go. Dates are targets, not promises.

## Priorities right now (in order)

1. **Apply to university** (my next personal step, see below)
2. **Keep the server safe:** security updates and backups on the VPS
3. **Pick products:** find flat Ethernet cables, screen protectors and desk items in
   CJ's **UK warehouse**, check prices and margins, order samples
4. **TikTok:** use @reddas24 (https://www.tiktok.com/@reddas24), start posting product videos
5. **TikTok Shop UK:** open the shop when samples are good (needs a UTR, on hold until then)
6. **Agents:** update the content agent for TikTok Shop and run it 2–3 times a week

## 1. University application

I have an **HND in Computing Networking** (some years ago). The goal is a degree to
build on it.

- [ ] Decide the route:
  - **Top-up degree** (BSc Hons, final year only, 1 year full time): made for HND holders
  - or a full degree with advanced entry (start in year 2)
- [ ] Shortlist 3–5 courses (networking, cyber security or computing) and check:
  entry requirements, whether my HND is accepted (age of the HND, grades, units),
  full time / part time / distance learning, start date, fees
- [ ] Find my HND certificate and transcript (units and grades)
- [ ] Ask someone for a reference (old tutor or employer)
- [ ] Write the personal statement. Use this repo and redas23.com as evidence:
  home lab, Oracle VPS, Tailscale, Docker, Cloudflare Tunnel, AI agents
- [ ] Apply through **UCAS** (or directly, if the university allows it for top-ups).
  For 2027 entry the main "equal consideration" deadline is in **January 2027**;
  check the exact date on [ucas.com](https://www.ucas.com). Many top-up courses
  still accept later applications.
- [ ] Apply for student finance (Student Finance England) once I have applied
- [ ] Add the application to the timeline on redas23.com

## 2. Server and website
- [x] Oracle free VPS with Tailscale-only SSH and Docker ([vps-setup.md](vps-setup.md))
- [x] redas23.com live via Cloudflare Tunnel ([website.md](website.md))
- [ ] Automatic security updates (`dnf-automatic`) and fail2ban on the VPS
- [ ] Back up `~/site` and `~/content-agent` (to redlab over Tailscale)
- [ ] Simple uptime check for redas23.com

## 3–5. Shop
- [ ] List 3–5 products in CJ UK warehouse (EU as backup); target cost and sale price for each
- [ ] Order samples, film them
- [x] First TikTok videos posted on @reddas24 (7 so far, 1,000+ views combined, 2026-12-19)
- [ ] Post 2–3 videos a week on TikTok @reddas24
- [ ] Get a UTR (sole trader), then open TikTok Shop UK and link CJ
- [ ] Add TikTok Shop links to redas23.com

## 6. Agents
- [x] Content agent v1 on the VPS ([agents/content-agent](../agents/content-agent/README.md))
- [ ] Copy the updated `brand.md` to the VPS and rebuild the image
- [ ] Cron 2–3 times a week, monthly API spend limit set
- [ ] Next agents: weekly stats report, comment reply drafts, order/shipping checks

## 12-month view (Dec 2026 – Nov 2027)

| When | Business | Learning |
|---|---|---|
| **Dec 2026** | VPS, website live, plan switched to TikTok Shop | Linux, Docker, DNS, Cloudflare Tunnel |
| **Jan 2027** | Pick products in CJ UK, order samples, TikTok account | **University application** |
| **Feb–Mar 2027** | First product videos; UTR and TikTok Shop when ready | Git, Python basics, Claude API |
| **Apr–Jun 2027** | Shop open; agents for content, stats and customer messages (I approve) | APIs, webhooks, server security |
| **Jul–Sep 2027** | More products (EU warehouse), small ads tests | Marketing numbers: margin, return rate, ad cost |
| **Oct–Nov 2027** | Black Friday / Christmas; year-one review | Plan around the university start date |

## Open questions
- Which university route (top-up or full degree), full time or part time, and start date?
- How does study time fit with running the shop?
- Real CJ UK prices and delivery times for each product
- When to get the UTR
