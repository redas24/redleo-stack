# Content agent v1

It writes a plan of 3 TikTok video ideas about homelab and networking, with hook, shot list, voiceover script, caption, hashtags and a call to action (follow @reddas24 or visit redas23.com). The ideas point to the digital guides, the free tools and the daily news on the site. It only drafts. I film, edit and post (TikTok limits automated posting, so a human approves everything).

**Updated 2026-12-25 to focus on digital products and homelab learning (the TikTok Shop plan is dropped).** After merging, copy the new `brand.md` and `agent.py` to the VPS and rebuild (see "Update the agent" below).

- Runs on the VPS (`redleo-vps`, user `opc`) in Docker, uses the Claude API.
- `brand.md` tells the agent who Redleo Lab is. Edit it when the business changes.
- Plans are saved to `~/content-agent/output/YYYY-MM-DD.md`. It reads the last 4 so ideas don't repeat.
- Optional: write what happened this week into `output/notes.txt` before Monday.
- Cost: a few pence per run.

## First setup (on the VPS)
From redlab, copy the folder and log in:
```
scp -i ~/.ssh/oracle_vps -r ~/redleo-vps-server/agents/content-agent opc@redleo-vnic:~/
ssh -i ~/.ssh/oracle_vps opc@redleo-vnic
```
On the VPS:
```
cd ~/content-agent
cp .env.example .env
nano .env                       # paste the full API key, Ctrl+O, Enter, Ctrl+X
docker build -t content-agent .
```
`.env` holds the key. It is in `.gitignore` and must never be committed.

## Run it by hand
```
docker run --rm --env-file ~/content-agent/.env -v ~/content-agent/output:/app/output:Z content-agent
```
`:Z` is needed on Oracle Linux (SELinux) so the container can write to the folder.

## Update the agent (after changing brand.md or agent.py)
```
scp -r ~/redleo-vps-server/agents/content-agent/{brand.md,agent.py,promo.md,promo.py,Dockerfile} vps:~/content-agent/
ssh vps 'cd ~/content-agent && docker build -t content-agent .'
```

## Run on a schedule (Monday 08:00, or 2-3 times a week)
For Monday, Wednesday and Friday use `0 8 * * 1,3,5` instead of `0 8 * * 1`.

### Monday 08:00
`crontab -e`, add this line, save:
```
0 8 * * 1 docker run --rm --env-file /home/opc/content-agent/.env -v /home/opc/content-agent/output:/app/output:Z content-agent >> /home/opc/content-agent/cron.log 2>&1
```
The VPS clock is UTC, so 08:00 UTC is 08:00 UK time in winter and 09:00 in summer.

## Check it worked
```
ls -l ~/content-agent/output/          # a new YYYY-MM-DD.md each Monday
cat ~/content-agent/output/$(ls ~/content-agent/output | grep md | tail -1)
crontab -l                             # the Monday line is there
tail ~/content-agent/cron.log          # errors from the last scheduled run
```
Spending: console.anthropic.com, then Usage (and Billing for credit left).

## Troubleshooting (learned 2026-12-11)
| Error | Cause | Fix |
|---|---|---|
| `401 authentication_error` | `.env` still has the placeholder `sk-ant-...`, or the masked preview of the key was copied | The full key is shown only once, when it is created. Create a new key in the console, copy it right away, paste into `.env` |
| `400` "credit balance is too low" | No API credit on the account | Add credit in console Billing |
| `Permission denied` writing `output/` | SELinux | Keep `:Z` on the `-v` mount |
| Cron did nothing | Wrong path or Docker not running | `tail cron.log`, `systemctl status docker` |

Safety: set a **monthly spend limit** in the console (Limits) so a bug can never run up a bill. Rotate the key if it is ever shown on screen or in a video.

## Promo agent (added 2026-12-13): promote redas23.com before the shop opens
`promo.py` drafts **3 posts a week** (Mon, Wed, Fri) for TikTok and Instagram that send
people to redas23.com. It reads `brand.md`, `promo.md` (the promo brief) and the live
website, so posts match what visitors see. It never says the shop is open and never
gives prices or dates. Saved to `~/content-agent/output/promo/YYYY-MM-DD.md`.
I check each post, film it and post it myself.

Same image and `.env` as the content agent. Run by hand:
```
docker run --rm --env-file ~/content-agent/.env -v ~/content-agent/output:/app/output:Z content-agent python promo.py
```
Every Sunday 18:00 UTC (posts ready for the week), add with `crontab -e`:
```
0 18 * * 0 docker run --rm --env-file /home/opc/content-agent/.env -v /home/opc/content-agent/output:/app/output:Z content-agent python promo.py >> /home/opc/content-agent/cron.log 2>&1
```
Optional: write news for the week into `output/promo/notes.txt`.
Change the mix or rules in `promo.md`, then copy it to the VPS and rebuild.
Cost: a few pence per run.

## Next versions
- v2: weekly stats report (followers, views, best video, shop clicks)
- v3: draft replies to comments and customer messages, after approval
