# Website: redas23.com (live since 2026-12-12)

A one-page portfolio site: product promos, a TikTok Shop section ("coming soon"),
a timeline of my road back into networking (starting from my HND in Computing
Networking), and an About section.

Files: [../site/](../site/) (`compose.yaml`, `html/index.html`, `.env.example`).

Pages: `/` (homepage) and `/guide/oracle-vps/` (the Oracle free VPS guide, from
[oracle-free-vps-guide.md](oracle-free-vps-guide.md); update both together).

## How it works

```
Visitor ──► Cloudflare (DNS + HTTPS) ──► Cloudflare Tunnel "redleo-vps"
                                               │ (outbound only, no open ports)
                                   Oracle VPS  ▼
                              ┌─────────────────────────────┐
                              │ docker compose (~/site)     │
                              │  tunnel: cloudflared        │
                              │  web:    Caddy, serves html │
                              └─────────────────────────────┘
```

- **No ports are open** on the VPS. `cloudflared` connects out to Cloudflare.
- The tunnel is **remotely managed** in Cloudflare Zero Trust. Its public hostnames
  `redas23.com` and `www.redas23.com` point to `http://web:80`.
- DNS: nameservers moved from Squarespace to Cloudflare on 2026-12-12; zone is active.

## Deploy or update the site

From redlab:

```bash
scp -r ~/redleo-vps-server/site/* vps:~/site/
ssh vps
cd ~/site
docker compose up -d          # first time, or after compose.yaml changes
```

Only `index.html` changed? Caddy serves the new file at once, no restart needed.

The tunnel token goes in **`~/site/.env`** (copy `.env.example`). It is in
`.gitignore` and must **never** be committed.

## Check it

```bash
docker compose ps             # web and tunnel both "running"
docker compose logs tunnel    # "Registered tunnel connection" lines
curl -I https://redas23.com   # from any machine: HTTP 200
```

## Problems we hit

| Error | Cause | Fix |
|---|---|---|
| cloudflared: `requires the ID or name of the tunnel` | `.env` was not in `~/site`, so `TUNNEL_TOKEN` was empty | Put `.env` in the same folder as `compose.yaml`, then `docker compose up -d` |
| Site not reachable right after the switch | Nameserver change still spreading | Wait (minutes to hours); Cloudflare shows the zone as **Active** when done |

## Next for the site
- [ ] Add real product photos and TikTok Shop links when the shop is open
- [ ] Keep the learning timeline updated (uni application, certificates)
