# Social agent: drafts posts for redas23.com (X, Instagram, TikTok)

It writes one set of posts a run, as JSON that follows a schema (structured outputs, so the API enforces the fields), for the site redas23.com:
one X post with a follow-up link, one Instagram caption with an image prompt, and one TikTok script with a caption.
UK English. It reads `social-brief.md` (voice, rules, the JSON shape) and the live site, so the posts match what visitors see.

**It only drafts.** Nothing is posted anywhere. The person reads each draft, then posts it by hand.
TikTok posting stays manual (TikTok's API only allows private posts for unaudited apps).
X and Instagram posting is not built: it needs API access for those accounts first. The account handles (X @lucanos30, Instagram @lucas34ch, TikTok @reddas24) are in `social-brief.md`.

## What the checks stop
Before a draft is saved, `social.py` checks the hard limits in the brief:
- X main post: 280 characters or fewer, at most 2 hashtags, no link in the main post (the link goes in `reply_with_link`).
- Instagram caption: 5 to 10 hashtags.
- LinkedIn post: under 1,300 characters, 3 to 5 hashtags.
- All five keys present (topic, x_post, instagram, tiktok, linkedin).

If a draft breaks a rule, the agent sends the error back to the model once. If it still fails, the raw reply is saved as `*.rejected.txt` and nothing else is written.

## Send the drafts to Buffer (optional)
When `BUFFER_API_KEY` is set in `.env`, the agent also creates a **draft** in Buffer for each of Instagram and LinkedIn (connected channels only). X is off since 2026-12-25: the X campaign owns it. Nothing is scheduled or published by the agent:
- every post is created with `schedulingType: "draft"`, and the code has no path for scheduled or immediate posts;
- you open Buffer, check each draft, add an image on Instagram (the agent does not make one), and publish from there;
- TikTok is never sent to Buffer. You film and post it by hand.

Each day's Buffer result is saved as `output/social/YYYY-MM-DD.buffer.json`. If that file exists, a second run the same day does not create the drafts again.
Without `BUFFER_API_KEY`, the agent only writes the JSON, as before.

## Files
- `social.py`: the agent (reads the site, calls the Claude API, checks the JSON, saves it).
- `buffer_drafts.py`: creates the Buffer drafts for Instagram and LinkedIn (only with `BUFFER_API_KEY`). X is off since 2026-12-25.
- `social-brief.md`: the brief. Edit this to change voice or rules; no code change needed.
- `Dockerfile`, `.env.example`, `.gitignore`: same pattern as `agents/content-agent`.

## Run it on the VPS
Copy the folder and build (first time):
```
scp -i ~/.ssh/oracle_vps -r ~/redleo-stack/agents/social-agent opc@redleo-vnic:~/
ssh -i ~/.ssh/oracle_vps opc@redleo-vnic
cd ~/social-agent
cp .env.example .env          # paste the full API key into .env (same key as content-agent is fine)
docker build -t social-agent .
```
Run by hand (costs a few pence):
```
docker run --rm --env-file ~/social-agent/.env -v ~/social-agent/output:/app/output:Z social-agent
```
Drafts are saved to `~/social-agent/output/social/YYYY-MM-DD.json`. `:Z` is needed on Oracle Linux (SELinux).

Scheduled run, Monday, Wednesday and Friday at 08:00 UTC (08:00 UK time in winter, 09:00 in summer). Add with `crontab -e`:
```
0 8 * * 1,3,5 docker run --rm --env-file /home/opc/social-agent/.env -v /home/opc/social-agent/output:/app/output:Z social-agent >> /home/opc/social-agent/cron.log 2>&1
```
The cron line is `minute hour day-of-month month day-of-week`, so `1,3,5` means Monday, Wednesday and Friday.

Each day has its own angle, set in `social.py` (`ANGLES`) and described in `social-brief.md`:
- **Monday:** promote the site (the daily news page or a calculator on tools.redas23.com).
- **Wednesday:** the career goal. The LinkedIn post is the main post.
- **Friday:** both goals: a useful tip, a link to the site, and one line on learning in public.

The agent never puts a weekday, a month or a date in a post. The day appears only in the `topic` field, so a later publish does not read wrong. Buffer gets drafts only; the person approves each one.

## Check it worked
```
ls -l ~/social-agent/output/social/            # a new YYYY-MM-DD.json
cat $(ls ~/social-agent/output/social/*.json | tail -1)
tail ~/social-agent/cron.log                   # errors from scheduled runs
```

## Troubleshooting
| What you see | Why | Fix |
|---|---|---|
| `401 authentication_error` | Key in `.env` is wrong or still the placeholder | Make a new key in the console and paste it into `.env` |
| `Rejected after 2 tries: ...` | The model broke a hard limit twice (for example a 300 character X post) | Read `*.rejected.txt`, then tighten the rule in `social-brief.md` |
| `(could not read https://redas23.com: ...)` at the top of the prompt | Site down during the run | Check the site, then run again by hand |
