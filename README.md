# redleo-vps-server

Home lab and (later) VPS infrastructure for a **one-person dropshipping company** on
[redas23.com](https://redas23.com), run day to day by AI agents.

This repo is also a learning journal. I'm a beginner and I'm learning as I go; the
roadmap below is a 12-month learning curve, not a promise of dates.

---

## Goal

Build a small, real business where I am the only human and AI agents handle the
routine work:

| Agent | Responsible for |
|---|---|
| **Sales agent** | Product research, pricing, ad copy, campaign monitoring |
| **Store agent** | Product listings, descriptions, images, store updates |
| **Shipping agent** | Supplier orders, tracking numbers, delivery problems |
| **Customer service agent** | Answering emails/chat, returns, refunds (with my approval) |
| **Ops / finance agent** | Daily summary, sales vs. costs, alerts, bookkeeping exports |

Rule of thumb: agents draft and do routine work; **I approve anything that spends
money, refunds money, or talks to a customer in a new way.**

---

## Current setup (done December 2026)

**Machine:** `redlab` (home lab)

| Component | Purpose |
|---|---|
| CachyOS | Host operating system |
| Docker | Run every service in containers |
| Python | Agent scripts and automation |
| Node.js | Store tooling, web scripts |
| Claude Code | AI pair programmer / agent runner |
| ufw | Firewall (deny incoming by default) |
| fail2ban | Block brute-force login attempts |
| Tailscale | Private network to reach redlab (and later the VPS) from anywhere |

**Domain:** redas23.com (registered at Squarespace, connected to Shopify and working since 2026-12-08)

**VPS:** `redleo-vps` on Oracle Cloud Always Free (UK South, London), built 2026-12-11.

| Component | Purpose |
|---|---|
| Oracle Linux 9 on Ampere A1 (ARM) | Always-free server, 100 GB disk |
| Tailscale (`redleo-vnic`) | Only way in: public SSH port is closed |
| firewalld | Trusts the Tailscale interface only |
| Docker CE + compose | Run services in containers |

Full steps: [docs/vps-setup.md](docs/vps-setup.md)

---

## Decisions and progress

### Decided on 2026-12-08

| Topic | Decision |
|---|---|
| Market | United Kingdom |
| Budget | About £300 to start |
| Launch | Around April 2027 |
| Niche | Homelab and network tidy-up kits |
| Products | **Homelab Tidy Kit** (£29.99), **Network Builder Kit** (£34.99) |
| Supplier | CJ Dropshipping, China warehouse (UK warehouse lacks most kit parts; changed 2026-12-10) |
| Store platform | Shopify |
| Store brand | **Redleo Lab** |
| Domain | redas23.com connected to Shopify (working) |
| Business model (2026-12-11) | Kits **plus digital homelab guides** in the same store ([details](docs/business-model.md)) |
| Audience | Build-in-public TikTok/Instagram @redleolab + Shopify waitlist ([plan](docs/audience-plan.md)) |

### Planning documents
- [Niche plan](https://claude.ai/artifact/6ddiEQmqMNaLJc1jcyYCde)
- [Reading list and next steps](https://claude.ai/artifact/6V1NAqUfrfvdno6etim6Ty)
- [Store design](https://claude.ai/artifact/QRLfggwCTpeB4EdKApH7py)
- [IT-friendly business niches research](https://claude.ai/artifact/M1LNxM8LpnqLBvbQAwKvD5) → [docs/business-model.md](docs/business-model.md)
- [Pre-launch audience plan](docs/audience-plan.md): 3 videos a week on TikTok + Instagram, waitlist via the Shopify password page (10% off), content agent on the VPS drafts ideas, scripts and captions (I approve and post), about £2–5 a month

### Done on 2026-12-10: store built
Redleo Lab design applied to the Shopify store:
- **Products:** Homelab Tidy Kit (£29.99) and Network Builder Kit (£34.99) added as drafts in a **Kits** collection
- **Pages:** About, Shipping, Returns
- **Navigation:** main menu (Home, Kits, About, Shipping, Contact) and footer menu
- **Theme:** Horizon restyled with Redleo Lab colours, Space Grotesk headings, new homepage and delivery bar; published
- Store stays **password-protected** until launch (April 2027)

### Still to do in Shopify (me)
- [ ] Set store name to Redleo Lab
- [ ] Add refund policy
- [ ] Fill page placeholders (name, email, returns address)
- [ ] UK shipping: £3.99, free from £25
- [ ] Add kit photos and set products to Active
- [ ] Pick a paid Shopify plan before launch

### Done on 2026-12-10 (evening): supplier and brand text
- **CJ Dropshipping app** installed in Shopify.
- Most kit parts are **not in CJ's UK warehouse**, so the kits will ship from **CJ's China warehouse** (tracked, e.g. CJPacket, about 7–15 days).
  - Store text that promises UK 2–5 day delivery **must be reworded before launch**.
- **Cost targets (including shipping):** Homelab Tidy Kit ≤ £17, Network Builder Kit ≤ £20.
- **Parked for later:** Zendbox (UK 3PL), Ampcom/Zoerax, Alibaba wholesale. Growth plan:
  1. Now: CJ China warehouse
  2. After 20–30 sales: small Alibaba batch, packed at home
  3. Around 100 orders/month: a UK 3PL such as Zendbox
- **Business description:** "Redleo Lab sells simple, ready-to-use homelab and network cabling kits, so you can build a tidy, working setup at home without the guesswork."
- **Tagline:** "Homelab kits for people who build and learn."

### Done on 2026-12-11: VPS built
- Oracle Cloud free tier account, home region **UK South (London)**
- Instance `redleo-vps`: **Oracle Linux 9** (picked over Ubuntu), Ampere `VM.Standard.A1.Flex`, 100 GB boot volume
  - First try hit "Out of host capacity" in AD-2, second try worked
- Network `redleo-vcn` + `redleo-public-subnet`, ephemeral public IP
- SSH key `~/.ssh/oracle_vps` on redlab, user `opc`, system updated with `dnf update`
- **Tailscale** installed (shows as `redleo-vnic`); firewalld trusts `tailscale0`
- **Docker CE + compose plugin** installed, `opc` in the docker group, `hello-world` works
- **Public SSH (port 22) closed** in the Oracle security list: SSH only over Tailscale with `ssh vps`
- Runbook: [docs/vps-setup.md](docs/vps-setup.md)

### Next steps
- [ ] Run the first service / agent on the VPS
- [x] Sign up to CJ Dropshipping (app installed in Shopify)
- [ ] Collect CJ China warehouse prices for each kit part and check profit against the cost targets (next open item)
- [ ] Ask CJ whether each kit can ship as one parcel
- [ ] Reword delivery times in the store (7–15 days, not 2–5)
- [ ] Start the reading list

### Done on 2026-12-11
- **Oracle Cloud free VPS** `redleo-vps` (Oracle Linux 9, ARM) built; **Tailscale** only access (public SSH closed); **Docker** installed. Details in the VPS setup PR.
- **Business model decided:** Redleo Lab sells the kits **plus digital homelab guides** (first guide: Tailscale + Oracle free VPS).
- **Audience plan:** build-in-public videos on TikTok + Instagram @redleolab, 3 a week, waitlist on the Shopify password page (10% off at launch).
- **Content agent v1 running on the VPS:** writes a weekly plan with 3 video scripts ([agents/content-agent](agents/content-agent/README.md)). First 3 scripts: [docs/first-3-video-scripts.md](docs/first-3-video-scripts.md).
- **Shopify layout updated** (guides section, waitlist on the password page, delivery text 7–15 days): saved but **not yet published**.
- Lessons: API key is shown only once (401 = placeholder or masked key copied), 400 = no API credit, set a monthly spend limit.

### Next steps for the audience
- [ ] Create @redleolab on TikTok and Instagram (Creator account), add the waitlist link to the bios
- [ ] Publish the Shopify theme changes
- [ ] Film and post the first 3 videos
- [ ] Add the Monday 08:00 cron line on the VPS and set a monthly API spend limit

---

## Planned architecture

```
            Customers
                │
        redas23.com (store)
                │
   ┌────────────┴────────────┐
   │  Shopify (Redleo Lab)   │◄──── CJ Dropshipping (China whs)  
   └────────────┬────────────┘
                │ API / webhooks
        ┌───────┴────────┐
        │   VPS (later)  │  public-facing: webhooks, small services
        └───────┬────────┘
                │ Tailscale (private)
        ┌───────┴────────┐
        │  redlab (home) │  agents, databases, backups, experiments
        └────────────────┘
```

- **redlab** = workshop: build and test agents, run anything that doesn't need to be public.
- **VPS** = shop front helper: always-on, public endpoints (webhooks, status page), nothing secret that doesn't need to be there.
- Secrets live in `.env` files that are **never committed** (see `.gitignore`).

---

## 12-month roadmap (Dec 2026 – Nov 2027)

Each phase lists what I **build** and what I **learn**. If a phase takes longer, that's fine.

### Q0 — December 2026: Foundations
- [x] Set up redlab: CachyOS, Docker, Python, Node, Claude Code, ufw, fail2ban, Tailscale
- [x] Create this repo
- [ ] Learn Git basics: clone, commit, push, branches
- [ ] Learn Docker basics: `docker compose up`, volumes, logs
- [x] Decide niche, market, store platform and budget (see Decisions and progress)
- [x] Connect redas23.com to Shopify
- [x] Build the Redleo Lab store on Shopify (theme, kits, pages, menus), password-protected until launch
- [ ] Sign up to CJ Dropshipping, check kit prices, ask about one-parcel kits
- [x] Build a free VPS on Oracle Cloud (Oracle Linux 9, Tailscale-only SSH, Docker)
- **Learn:** Linux command line, Git, Docker, how dropshipping actually works

### Q1 — January to March 2027: Research and first store
- **Jan:** Validate the two kits: real CJ prices, margins, competitors on UK marketplaces; order samples
- **Feb:** Build the Redleo Lab store on Shopify from the store design; UK legal basics (sole trader registration with HMRC, privacy policy, returns policy, terms)
- **Mar:** Products loaded and tested end to end (test order, shipping time from the UK warehouse); prepare launch content
- **Apr:** Launch (target), with a small ad budget inside the £300
- **Learn:** E-commerce basics, supplier evaluation, store setup, payments, local business rules

### Q2 — April to June 2027: First agents (human in the loop)
- **Apr:** Customer service agent v1: reads inbox, drafts replies, I approve and send
- **May:** Shipping agent v1: syncs tracking numbers, flags late orders
- **Jun:** ~~Get the VPS~~ (done early, 2026-12-11); move public webhooks there; connect VPS ↔ redlab over Tailscale; backups
- **Learn:** APIs and webhooks, Python scripting, the Claude API, prompt writing, basic server security

### Q3 — July to September 2027: Marketing and more automation
- **Jul:** Store agent: generate and update product descriptions and images
- **Aug:** Sales agent: product research reports, ad copy, simple campaign monitoring
- **Sep:** Ops agent: daily summary (orders, revenue, costs, problems) sent to me every morning
- **Learn:** Paid ads and organic marketing, analytics, reading the numbers (margin, CAC, return rate)

### Q4 — October to November 2027: Scale and polish
- **Oct:** Black Friday / holiday prep; stress-test agents; give agents more autonomy where they've proven reliable
- **Nov:** Year-one review: what worked, what didn't, what to automate next; plan year two
- **Learn:** Monitoring and alerting, cost control, when to hire tools vs. build them

---

## Open questions (not decided yet)

Niche, market, store platform, supplier and starting budget are now decided (see Decisions and progress). Still open:

- **Kit pricing:** Do the real CJ prices leave a healthy margin at £29.99 and £34.99?
- **Kit shipping:** Can CJ pack each kit as one parcel?
- **Monthly running costs:** Shopify plan, apps, ads, VPS and AI API usage within the budget
- **Skills:** What I already know vs. what to learn first
- **Business setup:** UK legal form, tax registration, bank/payment provider

---

## Repo layout (planned)

```
redleo-vps-server/
├── README.md
├── docs/          # notes, decisions, learning journal
├── homelab/       # redlab configs (docker compose, ufw, fail2ban notes)
├── vps/           # VPS setup scripts and configs
├── agents/        # one folder per agent
└── .gitignore     # keeps .env and secrets out of git
```

---

## Security basics

- Never commit passwords, API keys or `.env` files.
- SSH only over Tailscale; no password logins.
- ufw default deny incoming; open only what's needed.
- Agents never get direct access to payment or refund actions without my approval.
- Back up redlab regularly; test restoring at least once.
