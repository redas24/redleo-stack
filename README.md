# redleo-vps-server

Home lab, VPS and AI agents for **Redleo Lab**, a one-person shop selling small tech on
**TikTok Shop UK**. The website [redas23.com](https://redas23.com) is the main domain; [redas24.com](https://redas24.com) redirects to it.

I have an HND in Computing Networking and I'm getting back into the field. This repo is
both the setup for the business and a record of what I learn.

> **Next personal step: apply for university.** See [docs/roadmap.md](docs/roadmap.md#1-university-application).

---

## Start here

New to this repo? Pick what interests you:

- **Build a free cloud server:** [docs/oracle-free-vps-guide.md](docs/oracle-free-vps-guide.md)
  walks through an Oracle Cloud free-tier VPS step by step, with the reason behind each step.
- **Try a minimal Linux desktop:** [reddwm/](reddwm/README.md) is an Arch Linux and dwm
  setup that you can test in VirtualBox.
- **See how the pieces connect:** [How it fits together](#how-it-fits-together) below.

---

## Status (2026-12-21)

| Area | Status |
|---|---|
| Website | **Live** on [redas23.com](https://redas23.com): daily security and networking news, shop, my networking timeline, and a daily log at /daily/. Merge in progress (see news/README.md) |
| Server | Oracle Cloud free VPS `redleo-vps` (Oracle Linux 9, ARM), Docker, Tailscale-only SSH |
| Domain | DNS on Cloudflare; site served through a Cloudflare Tunnel (no open ports) |
| Shop | Planning: **TikTok Shop UK**, CJ dropshipping (UK warehouse first, then EU) |
| Products | Flat Ethernet cables, phone screen protectors, clean-desk items |
| Channels | TikTok [@reddas24](https://www.tiktok.com/@reddas24) and YouTube [@LucasCh](https://www.youtube.com/@LucasCh) (Shorts started 2026-12-21) |
| AI agents | Content agent v1 running on the VPS (drafts video ideas; I approve and post) + promo agent (3 posts a week sending people to redas23.com) |
| reddwm | Base build in [reddwm/](reddwm/README.md): Arch + dwm installer, not yet tested in a VM |
| On hold | UTR (tax number) until everything else is ready |
| Dropped | Shopify store and the kits + guides plan ([archive](docs/archive/README.md)) |

## Priorities

1. Apply to university
2. Security updates and backups on the VPS
3. Pick products in CJ's UK warehouse, order samples
4. Post product videos on TikTok @reddas24 (https://www.tiktok.com/@reddas24)
5. Open TikTok Shop UK (needs UTR)
6. Update the content agent for TikTok Shop, run it 2–3 times a week

Details and checklists: [docs/roadmap.md](docs/roadmap.md)

---

## How it fits together

```
          Customers on TikTok            Visitors
                 │                           │
         TikTok Shop UK ◄─── link ─── redas23.com (Cloudflare)
                 │                           │ Cloudflare Tunnel
     CJ Dropshipping (UK / EU)    ┌──────────┴──────────────┐
                                  │ Oracle VPS "redleo-vps" │
                                  │  site: Caddy+cloudflared│
                                  │  agents: content-agent  │
                                  └──────────┬──────────────┘
                                             │ Tailscale (private)
                                  ┌──────────┴──────────────┐
                                  │ redlab (home lab)       │
                                  │  build and test, backups│
                                  └─────────────────────────┘
```

- **redlab**: home machine (CachyOS, Docker, Python, Node, Claude Code, ufw, fail2ban, Tailscale). Build and test here.
- **VPS**: always on. Runs the website and the agents.
- **Agents draft, I decide.** Anything that spends money, posts publicly or talks to a customer needs my approval.

## reddwm (part of Redleo Lab)

reddwm is a small, lightweight Linux desktop built on **Arch Linux** and the
[dwm](https://dwm.suckless.org/) window manager, for VirtualBox and an old laptop.
The code lives in [`reddwm/`](reddwm/README.md): an installer for a minimal Arch
system, the dwm `config.h`, and dotfiles. It is a base build and has not been run
end to end in a VM yet. The plan is to publish it as its own GitHub repo and on
redas23.com within about three months.

_Screenshot coming soon: it will go here once the first VirtualBox build works._

## Repo layout

```
redleo-vps-server/
├── README.md               # this page
├── LICENSE                 # MIT
├── CONTRIBUTING.md         # how to report problems and suggest changes
├── docs/
│   ├── roadmap.md          # priorities, uni application, 12-month plan
│   ├── business-model.md   # TikTok Shop plan, products, suppliers, costs
│   ├── website.md          # redas23.com: how it runs, deploy, problems we hit
│   ├── agents.md           # content + promo agents: what they do, update, check
│   ├── vps-setup.md        # rebuild the Oracle VPS from scratch
│   ├── oracle-free-vps-guide.md # beginner guide: build a free Oracle VPS
│   ├── log.md              # what happened, day by day
│   └── archive/            # old Shopify plans, kept for history
├── news/                   # redas23.com news homepage: feeds, build script, template, tests, timer
├── site/                   # website: compose.yaml, Caddyfile (redas24 → redas23 redirect), html/, .env.example
├── netsec-tools/           # tools.redas23.com: network, security and Linux calculators (Cloudflare Worker)
├── reddwm/                 # custom Linux desktop: Arch installer, dwm config (see reddwm/README.md)
└── agents/
    └── content-agent/      # content agent + promo agent (Docker + Claude API)
```

## License

MIT. See [LICENSE](LICENSE).

## Contributing

Questions, ideas and fixes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to
open an issue or a pull request.

## Security rules

- Never commit passwords, API keys, tokens, `.env` files, IP addresses or Oracle OCIDs.
- SSH only over Tailscale; public port 22 is closed. No password logins.
- The website uses a Cloudflare Tunnel, so no web ports are open on the VPS.
- Set a monthly spend limit on the Claude API.
- Agents never touch payments or refunds without my approval.
