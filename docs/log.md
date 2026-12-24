# Progress log

Newest first. Old plans are in [archive/](archive/README.md).

## 2026-12-23
- **NetSec Tools:** tools grouped into Network, Security and Linux. Results can be saved in the browser, emailed, sent to a phone with a QR code, or downloaded. Umask and cron calculators added to the Linux section. See [netsec-tools/](../netsec-tools/README.md#saving-and-sending-a-result).

## 2026-12-24
- **Clock in the site header** (digital, binary and analogue), live on the homepage, Daily, Shop and About.
- **Social and promo agents fixed.** The social agent runs Monday, Wednesday and Friday. The promo agent now covers the daily page, the calculators, the guides and the return to IT.
- **First paid guide** (Weekend Homelab Playbook) in final testing. Not on sale yet.

## 2026-12-22
- **New TikTok video posted** on @reddas24: [watch it](https://www.tiktok.com/@reddas24/video/7722187354555075843).
- Shop page "New on TikTok" section now links to this video. Daily page has a short entry for it.
- **NetSec Tools** at tools.redas23.com (PR 28, a Cloudflare Worker). Linked from the site menu on every page, and the Daily page has an entry for it.
- **NetSec Tools app built** in [netsec-tools/](../netsec-tools/README.md): subnet, chmod, password, hash, port and transfer calculators for tools.redas23.com. Deployed the same day.

## 2026-12-21
- **YouTube channel started** with Shorts: [@LucasCh](https://www.youtube.com/@LucasCh). The Shorts have reached 270 views in 7 hours.
- **Six networking TikToks ready** for 28 December to 8 January (Monday, Wednesday, Friday at 18:00 UK). Stored on the home lab machine, not in the repo.
- **Posting stays manual.** TikTok's API only allows private posts for apps that have not been audited.
- **iPhone 15 Pro set up for recording.** First test clip: 48 seconds, vertical 4K at 25 fps. Lesson: filming a monitor up close gives blur and moiré.
- **Daily news page** added at `/daily/`, with one short entry per day. How to add one: [site/daily](../daily/README.md).

## 2026-12-19
- **7th TikTok video posted** on @reddas24. The first seven videos have passed 1,000 views combined (a total across all seven, not one video).
- redas23.com: short "New on TikTok" section added to the shop page.
- Roadmap: first TikTok videos marked as started.
- Three how-to guides (PR #20) and the contact form page (PR #21) merged. Copying them to the VPS is a separate step.

## 2026-12-18
- **Main domain is redas23.com.** redas24.com will redirect to it with a permanent 301 (Caddy in `site/Caddyfile`).
- **Merge:** the rednews-lab news site is merged into this repo: news pipeline in `news/`, pages in `site/html/`. Homepage in the dark Gruvbox look with Redleo red and blue accents, plus a Redleo Lab shop section.
- Design proposals A, B and C were shown; the person chose **A** (dark Gruvbox + Redleo accents).

## 2026-12-14
- Test batch of 3 Linux CLI TikTok videos (about 34 s, silent, vertical): tiling WM (Hyprland), tmux, ranger + Neovim. Captions, hashtags and the render script are in [video/linux-cli-batch-1](../video/linux-cli-batch-1/README.md). The MP4s are not in the repo; they are in project files.

## 2026-12-13
- First test TikTok video made from the Oracle guide: 35 s, vertical. Not posted yet (planned for @reddas24). Caption and voiceover script: [video/caption-and-script.md](../video/caption-and-script.md).
- The Oracle VPS guide is now a page on the site: redas24.com/guide/oracle-vps/, linked from the homepage.
- New [oracle-free-vps-guide.md](oracle-free-vps-guide.md): short beginner guide to building a free Oracle Cloud VPS like mine, each step explained.
- Promo agent deployed to the VPS (Sunday 18:00 cron).
- New [agents.md](agents.md): what both agents do, how they run, how to update and check them.
- **Promo agent** added to the content agent: drafts 3 posts a week (TikTok + Instagram)
  that send people to redas24.com before the shop opens. I approve and post. See
  [agents/content-agent](../agents/content-agent/README.md#promo-agent-added-2026-12-13-promote-redas24com-before-the-shop-opens).

## 2026-12-12
- **Pivot:** dropped Shopify. Now selling on **TikTok Shop UK** with CJ dropshipping
  (UK warehouse first, then EU). Products: flat Ethernet cables, phone screen
  protectors, clean-desk items. Name stays **Redleo Lab**. UTR on hold.
- Dropped the "learning projects" video angle; TikTok is for products only.
- Domain DNS moved from Squarespace to **Cloudflare**; zone active.
- **redas24.com is live**: portfolio site on the Oracle VPS (Caddy + Cloudflare Tunnel in Docker). See [website.md](website.md).
- Repo reorganised: plan, roadmap and priorities rewritten; old Shopify plans archived.
- **Next personal step: apply for university.**

## 2026-12-11
- Oracle Cloud free VPS `redleo-vps` built: Oracle Linux 9 (ARM), Tailscale-only SSH, Docker. See [vps-setup.md](vps-setup.md).
- Content agent v1 running on the VPS (Docker + Claude API). See [agents/content-agent](../agents/content-agent/README.md).
- Lessons: API key is shown only once (401 = placeholder or masked key), 400 = no API credit, set a monthly spend limit.
- (Shopify kits + guides plan and build-in-public videos, now archived.)

## 2026-12-10
- Shopify store built and CJ app installed (now archived: [archive/shopify-store-readme-2026-12-10.md](archive/shopify-store-readme-2026-12-10.md)).

## 2026-12-08
- Market: UK. Brand: Redleo Lab. Niche: networking / homelab / phone tech.

## 2026-12-07
- Home lab `redlab` set up: CachyOS, Docker, Python, Node, Claude Code, ufw, fail2ban, Tailscale. Repo created.
