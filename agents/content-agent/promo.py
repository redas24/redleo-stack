"""Redleo Lab promo agent: drafts this week's 3 posts that promote redas23.com before the shop opens.
Saves to output/promo/YYYY-MM-DD.md. It only drafts. The person approves and posts."""
import datetime
import html
import os
import pathlib
import re
import sys
import urllib.request

import anthropic

HERE = pathlib.Path(__file__).parent
OUT = pathlib.Path(os.environ.get("OUTPUT_DIR", HERE / "output")) / "promo"
MODEL = os.environ.get("MODEL", "claude-sonnet-5-5")
SITE = os.environ.get("SITE_URL", "https://redas23.com")


def site_text() -> str:
    """The live site as plain text, so posts match what visitors will see."""
    try:
        req = urllib.request.Request(SITE, headers={"User-Agent": "redleo-promo-agent"})
        raw = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "replace")
    except Exception as e:  # site down: still write posts, but say so in the plan
        return f"(could not read {SITE}: {e})"
    raw = re.sub(r"<style.*?</style>", " ", raw, flags=re.S | re.I)
    text = html.unescape(re.sub(r"<[^>]+>", " ", raw))
    return re.sub(r"\s+", " ", text)[:12000]


OUT.mkdir(parents=True, exist_ok=True)
brand = (HERE / "brand.md").read_text()
promo = (HERE / "promo.md").read_text()
past = sorted(OUT.glob("*.md"))[-4:]
history = "\n\n".join(p.read_text() for p in past) or "(none yet)"
notes_file = OUT / "notes.txt"  # optional: news for this week, e.g. "added a new product photo"
notes = notes_file.read_text() if notes_file.exists() else "(no notes)"

prompt = f"""{brand}

{promo}

## The live website today (text only)
{site_text()}

## Promo posts from previous weeks (do not repeat these ideas)
{history}

## Notes from the person about this week
{notes}

Write this week's 3 promo posts in Markdown, one each for Monday, Wednesday and Friday.
For each post:
- Day, site section it pushes, format (Reel or photo carousel)
- Hook: on-screen text for the first 2 seconds
- What to film or photograph (numbered, max 5 steps)
- Voiceover or slide text (short)
- TikTok caption (under 150 characters, ends with "link in bio: redas23.com")
- Instagram caption (can be a little longer)
- 5 hashtags (mix of big and small UK ones)
- Best time to post (UK time)
Then add:
- One reply template for "when does the shop open?" (no dates).
- A checklist: what the person should check before posting.
If the website text could not be read, say so at the top."""

client = anthropic.Anthropic()
# Thinking is on by default for this model and shares max_tokens with the posts. At 3000 the
# thinking used the whole limit on 24 December, so the posts were cut off.
msg = client.messages.create(model=MODEL, max_tokens=8000, messages=[{"role": "user", "content": prompt}])
text = "".join(b.text for b in msg.content if b.type == "text").strip()
# An empty or cut-off reply is a failure, not a plan: say why and save nothing, so the
# file never holds only a heading that looks like success (this happened on 20 December).
if msg.stop_reason != "end_turn" or not text:
    kinds = [b.type for b in msg.content]
    print(f"Promo posts NOT saved: stop_reason={msg.stop_reason}, reply blocks={kinds}, "
          f"text length={len(text)}. Re-run, or check the model and API key.", file=sys.stderr)
    sys.exit(1)
today = datetime.date.today().isoformat()
out = OUT / f"{today}.md"
out.write_text(f"# Promo posts, week of {today}\n\n{text}\n")
print(f"Saved {out}")
