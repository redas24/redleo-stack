#!/usr/bin/env python3
"""Build the daily news page (/daily/) from the Markdown files in daily/entries/.

Standard library only. Run it from anywhere:

    python3 daily/build_daily.py

It writes site/html/daily/index.html. See daily/README.md for the steps to publish it.
"""
import datetime as dt
import html
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENTRIES_DIR = HERE / "entries"
OUT_FILE = HERE.parent / "site" / "html" / "daily" / "index.html"
HOME_FILE = HERE.parent / "site" / "html" / "index.html"
HOME_START = "<!-- daily:start -->"
HOME_END = "<!-- daily:end -->"

LINK = re.compile(r"\[([^\]]+)\]\((https://[^\s)]+)\)")
FRONT = re.compile(r"\A---\n(.*?)\n---\n(.*)\Z", re.S)

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daily news | redas23.com</title>
<meta name="robots" content="noindex, follow">
<meta name="description" content="A daily log from Redleo Lab: TikTok and YouTube Shorts, my networking studies and the server behind redas23.com.">
<link rel="canonical" href="https://redas23.com/daily/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="redas23.com">
<meta property="og:url" content="https://redas23.com/daily/">
<meta property="og:title" content="Daily news | redas23.com">
<meta property="og:description" content="A daily log from Redleo Lab: TikTok and YouTube Shorts, my networking studies and the server behind redas23.com.">
<style>
  :root{--bg:#282828;--bg1:#32302f;--bg2:#3c3836;--line:#504945;--fg:#ebdbb2;--fg2:#d5c4a1;--muted:#bdae93;--yellow:#fabd2f;--aqua:#8ec07c;}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
  a{color:var(--aqua);text-underline-offset:3px}
  a:hover{color:var(--yellow)}
  :focus-visible{outline:3px solid var(--yellow);outline-offset:3px;border-radius:2px}
  .skip{position:absolute;left:-9999px;top:8px;background:var(--yellow);color:#1d2021;padding:8px 14px;z-index:10;font-weight:700}
  .skip:focus{left:12px}
  header.site{background:var(--bg1);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:5}
  .wrap{max-width:1080px;margin:0 auto;padding:0 24px}
  .bar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:14px 0}
  .logo{font-size:22px;font-weight:700;color:var(--yellow);text-decoration:none}
  .logo span{color:var(--muted);font-weight:400}
  nav.main ul{display:flex;gap:4px;list-style:none;margin:0;padding:0;flex-wrap:wrap}
  nav.main a{display:block;padding:7px 12px;border-radius:6px;color:var(--fg2);text-decoration:none}
  nav.main a:hover{background:var(--bg2);color:var(--fg)}
  nav.main a[aria-current="true"]{background:var(--bg2);color:var(--yellow)}
  .hero{padding:44px 0 26px}
  .hero h1{font-size:clamp(30px,4.2vw,44px);line-height:1.15;margin:0 0 12px;letter-spacing:-.01em}
  .hero p{margin:0 0 10px;color:var(--fg2);max-width:62ch;font-size:18px}
  .hero .links{font-size:16px;color:var(--muted)}
  .entry{background:var(--bg1);border:1px solid var(--line);border-radius:10px;padding:20px 24px;margin:0 0 16px}
  .entry .date{margin:0;color:var(--muted);font-size:14px;letter-spacing:.02em;text-transform:uppercase}
  .entry h2{font-size:22px;line-height:1.3;margin:4px 0 10px}
  .entry p{margin:0 0 10px;color:var(--fg2)}
  .entry ul{margin:0 0 10px;padding-left:20px;color:var(--fg2)}
  .entry li{margin:0 0 6px}
  .empty{background:var(--bg1);border:1px dashed var(--line);border-radius:10px;padding:18px 20px;color:var(--fg2)}
  footer{border-top:1px solid var(--line);margin-top:48px;padding:24px 0 40px;color:var(--muted);font-size:14px}
  @media (max-width:640px){.wrap{padding:0 16px}.hero{padding-top:28px}}
</style>
<link rel="stylesheet" href="/assets/clock.css">
<script src="/assets/clock.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="site">
  <div class="wrap bar">
    <a class="logo" href="/">redas23<span>.com</span></a>
    <nav class="main" aria-label="Main">
      <ul>
        <li><a href="/">News</a></li>
        <li><a href="/shop/">Shop</a></li>
        <li><a href="/about/">About</a></li>
        <li><a href="/guide/oracle-vps/">Guide</a></li>
        <li><a href="/daily/" aria-current="true">Daily</a></li>
        <li><a href="https://tools.redas23.com">Tools</a></li>
        <li><a href="/contact/">Contact</a></li>
      </ul>
    </nav>
    <div class="clock" data-clock title="Your local time, shown three ways">
      <span class="clock-digital" data-clock-digital>--:--:--</span>
      <span class="clock-bin" title="Binary: each column is one digit. Top dot is 8, then 4, 2, 1. A lit dot is 1." aria-hidden="true"><span class="bin-col"></span><span class="bin-col"></span><span class="bin-col"></span><span class="bin-col"></span><span class="bin-col"></span><span class="bin-col"></span></span>
      <svg class="clock-face" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
        <circle class="face" cx="22" cy="22" r="20"/>
        <path class="tick" d="M22 4v3M40 22h-3M22 40v-3M4 22h3"/>
        <line class="hand hour" x1="22" y1="22" x2="22" y2="13"/>
        <line class="hand min" x1="22" y1="22" x2="22" y2="8"/>
        <line class="hand sec" x1="22" y1="26" x2="22" y2="5"/>
        <circle class="pin" cx="22" cy="22" r="1.8"/>
      </svg>
    </div>
  </div>
</header>

<main id="main">
  <div class="wrap">
    <div class="hero">
      <h1>Daily news</h1>
      <p>A short log of what I did each day: Redleo Lab, my TikTok and YouTube Shorts, my networking studies and the server behind this site.</p>
      <p class="links">TikTok <a href="https://www.tiktok.com/@reddas24">@reddas24</a> &middot; YouTube <a href="https://www.youtube.com/@LucasCh">@LucasCh</a></p>
    </div>
    {{ENTRIES}}
  </div>
</main>

<footer>
  <div class="wrap">redas23.com &middot; <a href="/shop/">Shop</a> &middot; <a href="/about/">About</a> &middot; <a href="/contact/">Contact</a> &middot; <a href="/privacy/">Privacy</a></div>
</footer>
</body>
</html>
"""


def inline(text):
    """Escape text for HTML, then turn [label](https://...) into links."""
    escaped = html.escape(text, quote=False)
    return LINK.sub(lambda m: f'<a href="{m.group(2)}" rel="noopener">{m.group(1)}</a>', escaped)


def parse(path):
    """Read one entry file: front matter (date, title), then the body."""
    match = FRONT.match(path.read_text(encoding="utf-8"))
    if not match:
        raise SystemExit(f"{path.name}: needs front matter between --- lines")
    meta = {}
    for line in match.group(1).splitlines():
        key, _, value = line.partition(":")
        meta[key.strip()] = value.strip()
    for key in ("date", "title"):
        if key not in meta:
            raise SystemExit(f"{path.name}: missing '{key}' in front matter")
    dt.date.fromisoformat(meta["date"])  # fails early on a bad date such as 2026-13-01
    return meta, match.group(2)


def body_html(body):
    """Blank lines separate paragraphs. Lines starting with '- ' become a bullet list."""
    blocks = []
    for block in re.split(r"\n\s*\n", body.strip()):
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if not lines:
            continue
        if all(line.startswith("- ") for line in lines):
            items = "".join(f"<li>{inline(line[2:])}</li>" for line in lines)
            blocks.append(f"<ul>{items}</ul>")
        else:
            blocks.append(f"<p>{inline(' '.join(lines))}</p>")
    return "\n".join(blocks)


def entry_html(meta, body):
    day = dt.date.fromisoformat(meta["date"])
    return (
        f'<article class="entry" id="{day.isoformat()}">\n'
        f'  <p class="date"><time datetime="{day.isoformat()}">{day.day} {day:%B %Y}</time></p>\n'
        f"  <h2>{inline(meta['title'])}</h2>\n"
        f"{body_html(body)}\n"
        "</article>"
    )


def home_block(entries):
    """The three newest entries, for the homepage between the daily markers."""
    rows = []
    for meta, _ in entries[:3]:
        day = dt.date.fromisoformat(meta["date"])
        rows.append(f'    <li><a href="/daily/#{day.isoformat()}">{inline(meta["title"])}</a> '
                    f'<span class="meta">{day.day} {day:%B %Y}</span></li>')
    return f'{HOME_START}\n  <ul class="plain">\n' + "\n".join(rows) + f'\n  </ul>\n  {HOME_END}'


def update_home(entries):
    if not HOME_FILE.exists():
        print(f"Skipped {HOME_FILE}: not found")
        return
    page = HOME_FILE.read_text(encoding="utf-8")
    pattern = re.compile(re.escape(HOME_START) + ".*?" + re.escape(HOME_END), re.S)
    if len(pattern.findall(page)) != 1:
        print(f"Skipped {HOME_FILE}: daily markers not found once")
        return
    HOME_FILE.write_text(pattern.sub(lambda _: home_block(entries), page), encoding="utf-8")
    print(f"Updated the homepage daily block in {HOME_FILE}")


def main():
    entries = [parse(path) for path in ENTRIES_DIR.glob("*.md")]
    entries.sort(key=lambda entry: entry[0]["date"], reverse=True)
    if entries:
        content = "\n".join(entry_html(meta, body) for meta, body in entries)
    else:
        content = '<p class="empty">No entries yet.</p>'
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(PAGE.replace("{{ENTRIES}}", content), encoding="utf-8")
    print(f"Wrote {OUT_FILE} with {len(entries)} entries")
    update_home(entries)


if __name__ == "__main__":
    main()
