"""Redleo Lab content agent v1: writes this week's video plan to output/YYYY-MM-DD.md.
It only drafts. The person films, edits and posts."""
import datetime
import os
import pathlib
import sys

import anthropic

HERE = pathlib.Path(__file__).parent
OUT = pathlib.Path(os.environ.get("OUTPUT_DIR", HERE / "output"))
MODEL = os.environ.get("MODEL", "claude-sonnet-5-5")

brand = (HERE / "brand.md").read_text()
# Last 4 plans, so ideas don't repeat
OUT.mkdir(parents=True, exist_ok=True)
past = sorted(OUT.glob("*.md"))[-4:]
history = "\n\n".join(p.read_text() for p in past) or "(none yet)"
notes_file = OUT / "notes.txt"  # optional: write what happened this week here
notes = notes_file.read_text() if notes_file.exists() else "(no notes)"

prompt = f"""{brand}

## Plans from previous weeks (do not repeat these ideas)
{history}

## Notes from the person about this week
{notes}

Write this week's plan in Markdown:
1. Three short video ideas, one from a different pillar each. For each: title, hook (first 2 seconds, on-screen text), shot list (numbered, what to film), voiceover script, caption, 5 hashtags, call to action (follow @reddas24, find the guide on redas23.com/guides, or visit redas23.com).
2. One "comment reply" template for common questions.
3. A one-line tip for growing the account this week.
Keep it practical for a beginner filming on a phone."""

client = anthropic.Anthropic()
# Thinking is on by default for this model and shares max_tokens with the plan, so the limit is high.
msg = client.messages.create(
    model=MODEL,
    max_tokens=8000,
    messages=[{"role": "user", "content": prompt}],
)
text = "".join(b.text for b in msg.content if b.type == "text").strip()
# A cut-off or empty reply is a failure: say why and save nothing.
if msg.stop_reason != "end_turn" or not text:
    kinds = [b.type for b in msg.content]
    print(f"Content plan NOT saved: stop_reason={msg.stop_reason}, reply blocks={kinds}, "
          f"text length={len(text)}.", file=sys.stderr)
    sys.exit(1)
today = datetime.date.today().isoformat()
out = OUT / f"{today}.md"
out.write_text(f"# Content plan {today}\n\n{text}\n")
print(f"Saved {out}")
