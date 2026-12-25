# AI agents: what they do and how they run

Two small agents run on the Oracle VPS. They only **write drafts**. I read them,
film, and post myself. Nothing is posted automatically.

| Agent | What it writes | When | Where the drafts go (on the VPS) |
|---|---|---|---|
| **Content agent** (`agent.py`) | 3 TikTok video ideas on homelab and networking, pointing to the digital guides and redas23.com: hook, shot list, voiceover, caption, hashtags | Monday 08:00 UTC | `~/content-agent/output/YYYY-MM-DD.md` |
| **Promo agent** (`promo.py`) | 3 posts (Mon/Wed/Fri) for TikTok + Instagram that send people to redas23.com before the shop opens | Sunday 18:00 UTC | `~/content-agent/output/promo/YYYY-MM-DD.md` |

UTC is UK time in winter (one hour behind UK time in summer).

## How it works

```
cron on the VPS ──► docker run content-agent ──► Claude API ──► draft .md file in output/
                        │
                        ├─ reads brand.md   (who Redleo Lab is: products, voice, rules)
                        ├─ reads promo.md   (promo agent only: what to push, weekly mix)
                        ├─ reads redas23.com (promo agent only: the live site text)
                        └─ reads the last 4 drafts, so ideas don't repeat
```

- **One Docker image for both agents**, called `content-agent`. It is built from
  [agents/content-agent/](../agents/content-agent/). By default it runs `agent.py`;
  adding `python promo.py` at the end of `docker run` runs the promo agent instead.
- **`.env`** (in `~/content-agent/` on the VPS) holds the Anthropic API key. It is
  never committed. Both agents use it.
- **`output/`** is a folder on the VPS that is mounted into the container, so the
  drafts stay after the container stops. `:Z` on the mount is needed because Oracle
  Linux uses SELinux.
- **cron** starts the runs. Errors from scheduled runs go to `~/content-agent/cron.log`.
- **Cost:** a few pence per run. A monthly spend limit is set in the Anthropic console.

## The two cron lines

See them with `crontab -l` on the VPS. Change them with `crontab -e`.

```
0 8 * * 1 docker run --rm --env-file /home/opc/content-agent/.env -v /home/opc/content-agent/output:/app/output:Z content-agent >> /home/opc/content-agent/cron.log 2>&1
0 18 * * 0 docker run --rm --env-file /home/opc/content-agent/.env -v /home/opc/content-agent/output:/app/output:Z content-agent python promo.py >> /home/opc/content-agent/cron.log 2>&1
```

Reading a cron line: `minute hour day-of-month month day-of-week`. `0 8 * * 1` means
08:00 every Monday; `0 18 * * 0` means 18:00 every Sunday.

## Change what the agents write

- **Products, voice or rules changed?** Edit `agents/content-agent/brand.md`.
- **Want a different promo mix?** Edit `agents/content-agent/promo.md`.
- **Have news for this week?** On the VPS, write it into `~/content-agent/output/notes.txt`
  (content agent) or `~/content-agent/output/promo/notes.txt` (promo agent). The agent
  reads it on its next run. No rebuild needed.

## Update the agents on the VPS (after a change is merged on GitHub)

1. **Get the new files on redlab.** `git pull` downloads what was merged on GitHub
   into your local copy:
   ```
   cd ~/redleo-vps-server && git pull
   ```
2. **Copy them to the VPS.** `scp` copies files over SSH:
   ```
   scp ~/redleo-vps-server/agents/content-agent/{agent.py,brand.md,promo.py,promo.md,Dockerfile} vps:~/content-agent/
   ```
3. **Rebuild the image.** Docker bakes the files into the image, so it must be rebuilt
   or the old files keep running:
   ```
   ssh vps 'cd ~/content-agent && docker build -t content-agent .'
   ```
   The cron lines do not change; the next scheduled run uses the new image.

(`vps` is the SSH alias. Without it: `ssh -i ~/.ssh/oracle_vps opc@redleo-vnic`.)

## Check it's working

Run these on the VPS (`ssh vps` first):

```
crontab -l                              # 1. both cron lines are there
docker images content-agent             # 2. the image exists (CREATED shows when it was last built)
ls -l ~/content-agent/output/           # 3. content plans, newest date last
ls -l ~/content-agent/output/promo/     # 4. promo drafts, newest date last
tail -20 ~/content-agent/cron.log       # 5. last scheduled runs: "Saved ..." is good, anything else is an error
```

Read the newest promo drafts:
```
cat $(ls ~/content-agent/output/promo/*.md | tail -1)
```

Run an agent now, without waiting for cron (each run costs a few pence):
```
docker run --rm --env-file ~/content-agent/.env -v ~/content-agent/output:/app/output:Z content-agent                  # content agent
docker run --rm --env-file ~/content-agent/.env -v ~/content-agent/output:/app/output:Z content-agent python promo.py  # promo agent
```

## Problems and fixes

| What you see | Why | Fix |
|---|---|---|
| `401 authentication_error` | API key in `.env` is wrong or still the placeholder | Make a new key in the Anthropic console, paste it into `~/content-agent/.env` |
| `400` "credit balance is too low" | No API credit left | Add credit in the console under Billing |
| `Permission denied` writing `output/` | SELinux | Keep `:Z` at the end of the `-v` mount |
| `can't open file '/app/promo.py'` | Image was built before the promo agent was added | Copy the files and rebuild (update steps above) |
| Promo draft starts with "could not read redas23.com" | Website was down during the run | Check the site (see [website.md](website.md)), then run the promo agent by hand |
| No new file after Monday/Sunday | Cron line missing or Docker stopped | `crontab -l`, `systemctl status docker`, `tail ~/content-agent/cron.log` |

More detail and the first-time setup: [agents/content-agent/README.md](../agents/content-agent/README.md).
