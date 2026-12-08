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

**Domain:** redas23.com (owned)

**VPS:** not yet. Planned for later (see roadmap).

---

## Planned architecture

```
            Customers
                │
        redas23.com (store)
                │
   ┌────────────┴────────────┐
   │  Store platform (TBD)   │◄──── Supplier / dropship app (TBD)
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
- [ ] Decide the open questions below (niche, market, store platform, budget)
- **Learn:** Linux command line, Git, Docker, how dropshipping actually works

### Q1 — January to March 2027: Research and first store
- **Jan:** Niche and market research; pick 1 niche and 10–20 candidate products; check competitors and suppliers
- **Feb:** Set up the store platform on redas23.com; legal basics (business registration, VAT/tax, privacy policy, returns policy, terms)
- **Mar:** First products live; order samples to check quality and shipping time; first test sales (friends/family or small ad budget)
- **Learn:** E-commerce basics, supplier evaluation, store setup, payments, local business rules

### Q2 — April to June 2027: First agents (human in the loop)
- **Apr:** Customer service agent v1: reads inbox, drafts replies, I approve and send
- **May:** Shipping agent v1: syncs tracking numbers, flags late orders
- **Jun:** Get the VPS; move public webhooks there; connect VPS ↔ redlab over Tailscale; backups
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

These are being worked out in a separate planning discussion. Nothing here is a choice yet.

- **Niche / product:** Which niche item to start with?
- **Market:** Which country/countries to sell to first? (affects language, shipping, VAT)
- **Store platform:** Hosted (e.g. Shopify) vs. self-hosted (e.g. WooCommerce on the VPS)?
- **Supplier / dropship app:** Which supplier network?
- **VPS provider and size:** Which provider, which region, what budget?
- **Budget:** Monthly budget for store, apps, ads, VPS, AI API usage?
- **Skills:** What I already know vs. what to learn first
- **Business setup:** Legal form, tax/VAT registration, bank/payment provider

---

## Repo layout (planned)

```
redleo-vps-server/
├── README.md
├── docs/          # notes, decisions, learning journal
├── homelab/       # redlab configs (docker compose, ufw, fail2ban notes)
├── vps/           # VPS setup scripts and configs (later)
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
