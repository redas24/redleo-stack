# rednews-lab

Source for the **redas23.com** news homepage (part of the merged redleo-vps-server repo): daily headlines on hacking and cybersecurity, networking, Linux and backend engineering. Each headline has a short summary and links to the original article.

The page is a single static file. A small Python script (standard library only, no pip install) rebuilds it from RSS and Atom feeds once a day. There is no framework and no analytics. Google AdSense is wired in but off until `ADSENSE_CLIENT` is set (see "Ads" below).

## What is in this folder

| Path | What it is |
|---|---|
| `scripts/build_news.py` | Fetches the feeds, filters them and writes `site/html/index.html`. The feed list is at the top of the file. |
| `template/index.html` | The page design (Gruvbox Dark, Redleo red and blue accents), with markers the script fills in. Includes the digital guide section. |
| `scripts/discord_threads.py` | Optional. Posts each headline to a Discord forum channel and saves the thread link. |
| `tests/` | Offline tests for parsing, filtering, topic tagging, rendering and the Discord step. Made-up fixture feeds, no network. |
| `deploy/rednews-build.service` and `.timer` | systemd user units for a daily 07:00 London rebuild on the VPS. |

The rest of the site (guides, privacy, ads.txt, sitemap) is in [`../site/html/`](../site/html/). The Caddy config that serves it and redirects redas24.com is [`../site/`](../site/).

Design: Gruvbox Dark palette chosen for readable contrast (WCAG AA is the target; not yet measured), a skip link, visible focus styles, and reduced-motion support.

## How the headlines are picked

For each feed in `FEEDS`, the script:

1. Fetches the feed. A feed that fails is logged and skipped; the build goes on.
2. Keeps items from the last 3 days, with an `https://` link.
3. Drops sponsored posts (title, link or category says sponsored, partner content or advertorial).
4. Uses the feed's own description as the summary. Tags and entities are removed and the text is cut at about 220 characters. Items with less than 40 characters of summary are dropped.
5. Tags each item with topics. A single-topic feed gives its default topic; keywords can add more. Mixed feeds (InfoQ) only keep items that match a keyword.
6. Removes duplicate links and titles, sorts newest first and keeps 20 items.

If fewer than 5 items survive, the script exits with an error and leaves the current page unchanged. The page is written to a temporary file and moved into place, so a visitor never sees a half-written page.

Run it locally, from the repo root:

```bash
python3 -m unittest discover -s news/tests      # offline tests
python3 news/scripts/build_news.py --dry-run    # fetch feeds, list items, write nothing
python3 news/scripts/build_news.py              # rebuild site/html/index.html
```

The feed URLs are checked by the first live run, not by the tests. If a feed moves, the log says which one was skipped.

## Pages

| Address | Source | Built by |
|---|---|---|
| `/` | `site/html/index.html` (static: guide, free guides, latest Daily) | by hand; the Daily block by `daily/build_daily.py` |
| `/news/` | `news/template/index.html` (news, topics), noindex | `build_news.py`, daily at 07:00 |
| `/shop/` | `site/html/shop/index.html` (digital guides) | by hand |
| `/about/` | `site/html/about/index.html` (road back into networking, portfolio) | by hand |
| `/guide/oracle-vps/`, `/guides/`, `/privacy/` | `site/html/...` | by hand |

The shop and about pages copy the template's CSS. If you change the look in the template, copy the change into those two pages too. Ads are only on the static homepage (`site/html/index.html`). `/news/` has no ads and is `noindex` while AdSense reviews the site. The AdSense tag in the homepage is written by hand: if `ADSENSE_CLIENT` changes, change it there too.

## Where it runs

- **Host:** the Oracle Cloud Always Free VPS `redleo-vps` (Oracle Linux 9, ARM). SSH is over Tailscale only.
- **Traffic path:** visitor → Cloudflare (DNS + HTTPS) → Cloudflare Tunnel `redleo-vps` → `cloudflared` container → Caddy container → `~/site/html`.
- **No ports are open** on the VPS. `cloudflared` connects out to Cloudflare.
- **Domains:** **redas23.com** is the main domain. **redas24.com** (and www) answer with a permanent 301 to redas23.com (`site/Caddyfile`).

## Domain and tunnel

- **redas23.com** is in our Cloudflare account. It is still registered at Squarespace until the transfer completes; its nameservers are at Cloudflare.
- **redas24.com** zone is active on Cloudflare. Its tunnel public hostnames must point to `http://web:80` so the redirect works (see Deploy, step 4).
- Both main hostnames are proxied CNAMEs to the tunnel (`<tunnel-id>.cfargotunnel.com`). Do not add A records for them.

## Deploy to the VPS

The tunnel token stays in `~/site/.env` on the VPS. It is never committed.

The build script finds its output relative to its own folder. On the VPS, copy this `news/` folder to `~/news/`, and the news page is written to `~/site/html/news/`, which Caddy serves. The timer and `~/news/.env` and `~/news/state/` stay where they are.

From redlab, with Tailscale access to the VPS (`ssh vps`):

```bash
# 1. Copy the news pipeline (its template holds the header clock) and the site config
scp -r news vps:~/
scp site/Caddyfile site/compose.yaml vps:~/site/

# 2. Copy the static pages, assets and the static homepage. The news page is built on the
#    VPS in step 5, so it is not copied from redlab.
ssh vps 'mkdir -p ~/site/html/news'
scp -r site/html/assets site/html/about site/html/daily site/html/shop site/html/contact site/html/guide site/html/guides site/html/privacy site/html/sitemap.xml site/html/ads.txt site/html/index.html vps:~/site/html/

# 3. Restart the web and tunnel containers with the new Caddy config
ssh vps 'cd ~/site && docker compose up -d'

# 4. In the Cloudflare Zero Trust dashboard, tunnel redleo-vps, add public hostnames
#    redas24.com and www.redas24.com, service http://web:80 (the person does this)

# 5. Rebuild the news page from the VPS news template and the live feeds, then check it
ssh vps 'python3 ~/news/scripts/build_news.py && grep -c data-clock ~/site/html/news/index.html'   # expect 1
curl -sI https://redas24.com | head -3     # expect 301 and location: https://redas23.com/
curl -sI https://redas23.com | head -1     # expect HTTP/2 200
```

If the daily timer is installed on the VPS, it rebuilds `/news/` from `~/news/template` at 07:00 London time. It does not touch the static homepage. Copy `news/` before the next 07:00 run, or that run writes the old news page.

Caddy reads `site/html/` from disk, so a rebuilt `index.html` is served at once. No restart is needed for that.

## Daily rebuild

The timer runs the build at 07:00 London time from the files in `~/news`. Those files are copied with `scp` (see Deploy), not cloned, so the timer does not pull from git. To update the feeds or the script, copy the new files again. Setup, as done on 2026-12-16 (unchanged by the merge):

```bash
ssh vps 'mkdir -p ~/.config/systemd/user && cp ~/news/deploy/rednews-build.* ~/.config/systemd/user/'
ssh vps 'systemctl --user daemon-reload && systemctl --user enable --now rednews-build.timer'
ssh vps 'loginctl enable-linger "$USER"'          # keep the timer running without a login
ssh vps 'systemctl --user start rednews-build.service && journalctl --user -u rednews-build.service -n 30'
```

Without a git clone on the VPS, the timer just runs the build with the files that are there.

**Current state (2026-12-18):** the merged repo is in a pull request. Until it is deployed, redas23.com still serves the page from 2026-12-16.

## Rollback

The Redleo Lab homepage and guide were backed up on the VPS at `~/site/archive/html-before-news-2026-12-16`. The news page from before the merge is still in `~/news/site/` on the VPS. To roll back, copy the folder's contents to `~/site/html`.

## Ads (Google AdSense)

Ads stay off until all of these are done. Nothing here changes the live site until the constant is set and the PR is merged and deployed.

1. Sign up for AdSense with the site added as `redas23.com`. Google gives a publisher ID that looks like `ca-pub-1234567890123456`.
2. Set `ADSENSE_CLIENT` in `scripts/build_news.py` to that ID, then rebuild. The build writes `site/html/ads.txt` (Google's seller line), which must be served at `https://redas23.com/ads.txt`.
3. Set up the UK/EU consent message in AdSense (Privacy & messaging, Google's certified CMP). This must be live before ads are shown to visitors in the UK or EU.
4. Update `site/privacy/index.html` to describe the ad cookies and the consent choice. It says no ads are shown yet.
5. Ad placement is set in the AdSense dashboard (auto ads). Check the page on a phone and with a screen reader after the first ads appear, so ads do not push the headlines out of view.

## Discord discussions

Each headline can get its own thread in a Discord forum channel. The daily build creates the thread (title = headline, first message = summary and a link to the source) and the page shows a "Discuss on Discord" link. The step is off until two settings are present.

Settings, read from the environment (on the VPS, in `~/news/.env`, which the timer loads; never commit it):

```bash
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/<id>/<token>   # secret
DISCORD_GUILD_ID=<numeric server ID>
```

- Only one of the two set is an error, so the build stops and the page is not changed.
- Each item is posted once. Thread links are kept in `state/discussions.json` next to the script (git-ignored). Keep that file on the VPS, or old headlines would be posted again.
- A failed post is logged and tried again on the next run. Feed text cannot ping anyone: mentions are switched off.
- Discord rate limits are far above the 20 items a day, and the script waits 2 seconds between posts.

Setup on Discord (done by the owner of the server):

1. Create a server, then a **Forum channel** (for example `news-discussion`).
2. Channel settings, Integrations, Webhooks, New Webhook. Pick the forum channel, copy the webhook URL.
3. Server settings, Developer Mode on (User Settings, Advanced). Right-click the server name, Copy Server ID.
4. Server settings, AutoMod: turn on the rules for spam and invite links, and block words you do not want.

To turn it off, remove the two lines from `~/news/.env`. Existing threads stay on Discord.

## Not done yet

- The feeds have not been run from the VPS yet. Check the first build log for skipped feeds.
- Topic keywords are simple substring matches. Expect a few wrong tags; adjust `TOPIC_KEYWORDS` in the script.
- About text: short and factual. Replace it with a real bio when ready.
