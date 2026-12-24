"""Redleo social agent: drafts one set of posts for redas23.com on X, Instagram, LinkedIn and TikTok.
Saves the JSON to output/social/YYYY-MM-DD.json. With BUFFER_API_KEY set, X, Instagram and LinkedIn
drafts are also created in Buffer as drafts (never scheduled). TikTok stays manual.
Rules and voice are in social-brief.md."""
import datetime
import html
import json
import os
import pathlib
import re
import sys
import urllib.request

import anthropic

import buffer_drafts

HERE = pathlib.Path(__file__).parent
OUT = pathlib.Path(os.environ.get("OUTPUT_DIR", HERE / "output")) / "social"
MODEL = os.environ.get("MODEL", "claude-sonnet-5-5")
SITE = os.environ.get("SITE_URL", "https://redas23.com")


def site_text() -> str:
    """The live site as plain text, so the posts match what visitors will see."""
    try:
        req = urllib.request.Request(SITE, headers={"User-Agent": "redleo-social-agent"})
        raw = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "replace")
    except Exception as e:  # site down: still draft, but say so in the prompt
        return f"(could not read {SITE}: {e})"
    raw = re.sub(r"<style.*?</style>", " ", raw, flags=re.S | re.I)
    text = html.unescape(re.sub(r"<[^>]+>", " ", raw))
    return re.sub(r"\s+", " ", text)[:12000]


# The shape of one set of posts. Structured outputs make the API return JSON that follows this
# schema (output_config.format), so the agent does not parse free-text JSON. A forced tool call
# (tool_choice) was tried first and this model rejects it with a 400.
POST_SCHEMA = {
    "type": "object",
    "properties": {
        "topic": {"type": "string"},
        "x_post": {
            "type": "object",
            "properties": {"text": {"type": "string"}, "reply_with_link": {"type": "string"}},
            "required": ["text", "reply_with_link"],
            "additionalProperties": False,
        },
        "instagram": {
            "type": "object",
            "properties": {"image_prompt": {"type": "string"}, "caption": {"type": "string"}},
            "required": ["image_prompt", "caption"],
            "additionalProperties": False,
        },
        "tiktok": {
            "type": "object",
            "properties": {"video_script": {"type": "string"}, "caption": {"type": "string"}},
            "required": ["video_script", "caption"],
            "additionalProperties": False,
        },
        "linkedin": {
            "type": "object",
            "properties": {"image_prompt": {"type": "string"}, "post": {"type": "string"}},
            "required": ["image_prompt", "post"],
            "additionalProperties": False,
        },
    },
    "required": ["topic", "x_post", "instagram", "tiktok", "linkedin"],
    "additionalProperties": False,
}


def draft_from(msg) -> dict:
    """The posts from the reply's text. Refuses a reply that was cut short or has no text."""
    if msg.stop_reason != "end_turn":
        raise ValueError(f"the reply stopped early (stop_reason={msg.stop_reason})")
    text = "".join(b.text for b in msg.content if b.type == "text").strip()
    if not text:
        raise ValueError("the reply had no text")
    return json.loads(text)  # a JSON error is a ValueError, so it goes to the retry


# The angle for each weekday (Monday = 0). The brief explains each one.
ANGLES = {
    0: "Monday: promote the site (the daily news page or a calculator on tools.redas23.com). The main post is for the site.",
    2: "Wednesday: the career goal. The LinkedIn post is the main post: one honest piece on something built or learned this month, with one practical networking or Linux point.",
    4: "Friday: both goals. One useful tip, a link to the site, and one line on learning in public.",
}
DEFAULT_ANGLE = "Choose the angle that fits best, following the brief's two goals."

# Dates in the posts go wrong once they are published later, so weekday and month names are
# refused outside "topic". March and May are left out, because they are ordinary words.
DATE_WORD = re.compile(
    r"\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|April|June|July|"
    r"August|September|October|November|December)\b"
)


def check(d: dict) -> None:
    """Refuse a draft that breaks the brief's hard limits, so the person never sees it by mistake."""
    for key in ("topic", "x_post", "instagram", "tiktok", "linkedin"):
        if key not in d:
            raise ValueError(f"missing key: {key}")
    published = [
        d["x_post"]["text"], d["x_post"].get("reply_with_link", ""),
        d["instagram"]["caption"], d["tiktok"]["video_script"], d["tiktok"]["caption"],
        d["linkedin"]["post"],
    ]
    for text in published:
        m = DATE_WORD.search(text)
        if m:
            raise ValueError(f"'{m.group(0)}' is a weekday or month; put the day only in topic")
    x_text = d["x_post"]["text"]
    if len(x_text) > 280:
        raise ValueError(f"X text is {len(x_text)} characters (limit 280)")
    if len(re.findall(r"#\w+", x_text)) > 2:
        raise ValueError("X text has more than 2 hashtags")
    if "redas23.com" in x_text:
        raise ValueError("keep the link out of the main X post; use reply_with_link")
    tags = len(re.findall(r"#\w+", d["instagram"]["caption"]))
    if not 5 <= tags <= 10:
        raise ValueError(f"Instagram caption has {tags} hashtags (need 5 to 10)")
    li_post = d["linkedin"]["post"]
    if len(li_post) > 1300:
        raise ValueError(f"LinkedIn post is {len(li_post)} characters (keep it under 1,300 so it shows in full)")
    li_tags = len(re.findall(r"#\w+", li_post))
    if not 3 <= li_tags <= 5:
        raise ValueError(f"LinkedIn post has {li_tags} hashtags (need 3 to 5)")


def main() -> int:
    today = datetime.date.today()
    # Always say whether the Buffer step is on, so a silent run is never a mystery.
    print("Buffer step: " + ("enabled" if os.environ.get("BUFFER_API_KEY") else
                             "DISABLED (BUFFER_API_KEY is empty or not passed into this container)"))
    brief = (HERE / "social-brief.md").read_text()
    OUT.mkdir(parents=True, exist_ok=True)
    past = sorted(OUT.glob("*.json"))[-4:]
    history = "\n\n".join(p.read_text() for p in past) or "(none yet)"
    notes_file = OUT / "notes.txt"  # optional: news for this week, e.g. "new video on TikTok"
    notes = notes_file.read_text() if notes_file.exists() else "(no notes)"

    base_prompt = f"""{brief}

## Today's date (UK)
{today.strftime('%A %d %B %Y')}

## Today's angle
{ANGLES.get(today.weekday(), DEFAULT_ANGLE)}

## The live website today (text only)
{site_text()}

## Posts from previous runs (do not repeat these angles)
{history}

## Notes from the person
{notes}

Write one set of posts now, following the shape in the brief, and submit it with the submit_posts tool."""

    client = anthropic.Anthropic()
    prompt = base_prompt
    for attempt in (1, 2):
        try:
            msg = client.messages.create(
                model=MODEL,
                # Thinking is on by default for this model and uses this same limit as the posts.
                max_tokens=8000,
                extra_body={"output_config": {"format": {"type": "json_schema", "schema": POST_SCHEMA}}},
                messages=[{"role": "user", "content": prompt}],
            )
        except anthropic.APIError as e:
            print(f"The Claude API refused the request, nothing saved: {e}", file=sys.stderr)
            return 1
        # The whole reply, kept in the rejected-reply file if the posts are refused.
        reply = json.dumps(
            [b.model_dump() if hasattr(b, "model_dump") else str(b) for b in msg.content],
            indent=2, ensure_ascii=False, default=str,
        )
        try:
            draft = draft_from(msg)
            check(draft)
        except (ValueError, KeyError, TypeError) as e:
            # Send the problem back once, then give up rather than save a broken draft.
            prompt = f"{base_prompt}\n\nYour last reply broke a rule: {e}. Fix it and output only the corrected JSON."
            if attempt == 2:
                raw = OUT / f"{today.isoformat()}.rejected.txt"
                raw.write_text(reply)
                print(f"Rejected after 2 tries: {e}. Raw reply saved to {raw}", file=sys.stderr)
                return 1
            continue
        out = OUT / f"{today.isoformat()}.json"
        out.write_text(json.dumps(draft, indent=2, ensure_ascii=False) + "\n")
        print(f"Saved {out}")
        if os.environ.get("BUFFER_API_KEY"):
            # Drafts only: the person approves and publishes each post inside Buffer.
            # If Buffer fails, the JSON above is already saved, so nothing is lost.
            try:
                results = buffer_drafts.send_drafts(draft, today.isoformat(), OUT)
                print(f"Buffer: {json.dumps(results)}")
            except Exception as e:
                print(f"Buffer step failed, JSON drafts are saved: {e}")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
