# Website: redas23.com (main domain)

One site, one repo. The homepage (`index.html`, static) leads with the **digital guide** (Weekend Homelab Playbook), then free guides and the latest Daily entries. The daily news is at **/news/** (noindex while AdSense reviews the site). Physical products are out; the portfolio stays. The guides and
privacy page sit beside it.

- **Main domain:** redas23.com. **redas24.com** redirects to it with a permanent 301 (Caddy).
- Files: [../site/](../site/) (`compose.yaml`, `Caddyfile`, `html/`, `.env.example`).
- News pipeline: [../news/](../news/) (build script, template, tests, daily timer). See [news/README.md](../news/README.md).

Pages: `/` (guide + news homepage), `/guide/oracle-vps/` (the Oracle free VPS guide,
from [oracle-free-vps-guide.md](oracle-free-vps-guide.md); update both together),
`/guides/` (guides index), `/guides/slow-internet-ping-test/`, `/guides/tailscale-private-ssh/`, `/guides/caddy-cloudflare-tunnel/`, `/guides/secure-ssh-linux/`, `/privacy/`, `/ads.txt`, `/sitemap.xml`.

## How it works

```
Visitor ──► Cloudflare (DNS + HTTPS) ──► Cloudflare Tunnel "redleo-vps"
                                               │ (outbound only, no open ports)
                                   Oracle VPS  ▼
                              ┌─────────────────────────────┐
                              │ docker compose (~/site)     │
                              │  tunnel: cloudflared        │
                              │  web:    Caddy, serves html │
                              │          + 301 redas24→23   │
                              └─────────────────────────────┘
```

- **No ports are open** on the VPS. `cloudflared` connects out to Cloudflare.
- The tunnel is **remotely managed** in Cloudflare Zero Trust. Public hostnames
  `redas23.com`, `www.redas23.com` (and, after the merge, `redas24.com`,
  `www.redas24.com`) all point to `http://web:80`.
- DNS: nameservers for redas23.com are at Cloudflare; the zone is active. redas24.com is also a zone on Cloudflare.

## Deploy or update the site

The full steps are in [news/README.md](../news/README.md#deploy-to-the-vps). In short:
the news pipeline goes to `~/news/`, the Caddy config and static pages go to `~/site/`,
and `docker compose up -d` in `~/site` restarts the containers.

The tunnel token goes in **`~/site/.env`** (copy `.env.example`). It is in
`.gitignore` and must **never** be committed.

## Check it

```bash
docker compose ps             # web and tunnel both "running"
docker compose logs tunnel    # "Registered tunnel connection" lines
curl -sI https://redas24.com | head -3    # 301, location: https://redas23.com/
curl -sI https://redas23.com | head -1    # HTTP/2 200
```

## Problems we hit

| Error | Cause | Fix |
|---|---|---|
| cloudflared: `requires the ID or name of the tunnel` | `.env` was not in `~/site`, so `TUNNEL_TOKEN` was empty | Put `.env` in the same folder as `compose.yaml`, then `docker compose up -d` |
| Site not reachable right after the switch | Nameserver change still spreading | Wait (minutes to hours); Cloudflare shows the zone as **Active** when done |

## Next for the site
- [ ] Add the next digital guide to `/shop/` and the homepage guide section
- [ ] Keep the learning timeline updated (uni application, certificates)
