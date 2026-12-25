#!/usr/bin/env python3
"""Build the redas23.com news page from RSS and Atom feeds.

Standard library only. For each feed in FEEDS this script:
  1. fetches the feed (a failing feed is skipped, not fatal),
  2. keeps items from the last MAX_AGE_DAYS,
  3. drops sponsored posts, items without a usable summary and duplicates,
  4. tags each item with one or more topics,
then renders news/template/index.html into site/html/index.html (the page Caddy serves).

The output is written to a temporary file and moved into place, so Caddy never
serves a half-written page. If too few items survive, the existing page is kept.

Usage:
    python3 news/scripts/build_news.py              # rebuild site/html/index.html
    python3 news/scripts/build_news.py --dry-run    # list the items, write nothing
"""

from __future__ import annotations

import argparse
import html
import os
import re
import sys
import tempfile
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Callable, Mapping, Optional
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo

NEWS_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = NEWS_DIR.parent
TEMPLATE = NEWS_DIR / "template" / "index.html"
SITE_HTML = REPO_ROOT / "site" / "html"
OUTPUT = SITE_HTML / "news" / "index.html"  # noindex page; the homepage index.html is static
LONDON = ZoneInfo("Europe/London")

MAX_AGE_DAYS = 3          # ignore anything older than this
MAX_ITEMS = 20            # newest first, across all topics
MIN_ITEMS = 5             # refuse to publish a near-empty page
MIN_SUMMARY_CHARS = 40    # shorter descriptions are not a real summary
SUMMARY_CHARS = 220       # longer summaries are cut at a word boundary
FETCH_TIMEOUT = 15        # seconds
MAX_FEED_BYTES = 5 * 1024 * 1024
USER_AGENT = "redas23-news/1.0 (+https://redas23.com)"

# Google AdSense publisher ID, e.g. "ca-pub-1234567890123456". Keep it empty
# until the site is approved by AdSense and the consent message (UK/EU) is set
# up. While it is empty the page has no ad code and no ads.txt is written.
ADSENSE_CLIENT = "ca-pub-4901140716207995"
ADSENSE_RE = re.compile(r"^ca-pub-[0-9]{10,20}$")
ADS_TXT_LINE = "google.com, pub-{pub}, DIRECT, f08c47fec0942fa0"

# key, label shown on the page, CSS class for the tag colour
TOPICS = [
    ("security", "Security", "sec"),
    ("networking", "Networking", "net"),
    ("linux", "Linux", "linux"),
    ("backend", "Backend", "back"),
    ("devops", "DevOps", "ops"),
]

# "topic" is the default topic for every item from that feed.
# None means the feed mixes topics: an item is kept only if a keyword matches.
FEEDS = [
    {"name": "The Hacker News", "url": "https://feeds.feedburner.com/TheHackersNews", "topic": "security"},
    {"name": "BleepingComputer", "url": "https://www.bleepingcomputer.com/feed/", "topic": "security"},
    {"name": "Krebs on Security", "url": "https://krebsonsecurity.com/feed/", "topic": "security"},
    {"name": "Cloudflare Blog", "url": "https://blog.cloudflare.com/rss/", "topic": "networking"},
    {"name": "APNIC Blog", "url": "https://blog.apnic.net/feed/", "topic": "networking"},
    {"name": "Packet Pushers", "url": "https://packetpushers.net/feed/", "topic": "networking"},
    {"name": "Phoronix", "url": "https://www.phoronix.com/rss.php", "topic": "linux"},
    {"name": "LWN.net", "url": "https://lwn.net/headlines/rss", "topic": "linux"},
    {"name": "It's FOSS", "url": "https://itsfoss.com/feed/", "topic": "linux"},
    {"name": "InfoQ", "url": "https://feed.infoq.com/", "topic": None},
    {"name": "DevOps.com", "url": "https://devops.com/feed/", "topic": "devops"},
]

# Keywords (lower case, matched as substrings of title, summary and categories).
TOPIC_KEYWORDS = {
    "security": ["security", "vulnerab", "exploit", "breach", "malware", "ransomware",
                 "attack", "hacker", "hacking", "phishing", "backdoor", "cve", "zero-day",
                 "supply chain", "leak", "botnet", "intrusion"],
    "networking": ["network", "dns", "bgp", "routing", "vpn", "tcp", "ipv6", "ipv4", "cdn",
                   "firewall", "wi-fi", "wifi", "router", "load balanc", "latency"],
    "linux": ["linux", "kernel", "debian", "ubuntu", "fedora", "red hat", "rhel", "systemd",
              "distro", "glibc", "wayland"],
    "backend": ["api", "database", "postgres", "mysql", "backend", "microservice",
                "observability", "opentelemetry", "tracing", "kafka", "redis", "golang",
                "java", "rust", "node.js", "python"],
    "devops": ["devops", "kubernetes", "docker", "container", "terraform", "ci/cd", "pipeline",
               "github actions", "cloud", "aws", "azure", "gcp", "incident", "outage",
               "deploy", "infrastructure", "helm"],
}

# Sponsored posts: checked in the title, the link and the categories.
SPONSOR_RE = re.compile(
    r"\bsponsored\b|\bsponsor\b|\bpaid (?:post|content)\b|partner content|\badvertorial\b",
    re.IGNORECASE,
)

MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
          "September", "October", "November", "December"]
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


@dataclass
class Item:
    title: str
    url: str
    source: str
    published: datetime  # timezone-aware, UTC
    summary: str
    topics: list[str]


# ---------------------------------------------------------------- parsing

def _local(tag: str) -> str:
    """Tag name without its namespace: '{ns}item' -> 'item'."""
    return tag.rsplit("}", 1)[-1]


def _first(el: ET.Element, name: str) -> Optional[ET.Element]:
    for child in el:
        if _local(child.tag) == name:
            return child
    return None


def _text(el: Optional[ET.Element]) -> str:
    return "".join(el.itertext()).strip() if el is not None else ""


def parse_date(text: str) -> Optional[datetime]:
    text = (text or "").strip()
    if not text:
        return None
    try:
        parsed = parsedate_to_datetime(text)          # RSS: RFC 822 dates
    except (TypeError, ValueError, IndexError):
        try:
            parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))  # Atom: ISO 8601
        except ValueError:
            return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def parse_feed(data: bytes) -> list[dict]:
    """Return raw entries from an RSS 2.0, RSS 1.0 or Atom document."""
    root = ET.fromstring(data)
    entries = []
    for el in root.iter():
        if _local(el.tag) not in ("item", "entry"):
            continue
        link = ""
        for candidate in el:
            if _local(candidate.tag) != "link":
                continue
            href = candidate.get("href")
            if href and candidate.get("rel", "alternate") == "alternate":
                link = href
                break
            if not href and (candidate.text or "").strip():
                link = candidate.text.strip()
                break
        summary = ""
        for name in ("description", "summary", "encoded", "content"):
            summary = _text(_first(el, name))
            if summary:
                break
        date = None
        for name in ("pubDate", "published", "updated", "date"):
            date = parse_date(_text(_first(el, name)))
            if date:
                break
        categories = []
        for candidate in el:
            if _local(candidate.tag) == "category":
                categories.append((candidate.text or candidate.get("term") or "").strip())
        entries.append({
            "title": _text(_first(el, "title")),
            "link": link,
            "summary": summary,
            "date": date,
            "categories": [c for c in categories if c],
        })
    return entries


# ---------------------------------------------------------------- cleaning

def clean_text(raw: str) -> str:
    """Strip tags and entities, collapse whitespace.

    Two passes: some feeds escape their HTML twice (&lt;p&gt; inside a
    description, &amp;amp; for an ampersand), so decode and strip again.
    """
    text = raw or ""
    for _ in range(2):
        text = html.unescape(re.sub(r"<[^>]+>", " ", text))
    return re.sub(r"\s+", " ", text).strip()


def clean_summary(raw: str, limit: int = SUMMARY_CHARS) -> str:
    text = clean_text(raw)
    text = re.sub(r"\[(?:…|\.\.\.)\]", "", text)
    text = re.sub(r"The post .+? appeared first on .+$", "", text)
    text = re.sub(r"Continue reading\b.*$", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return cut + "…"


def is_sponsored(title: str, url: str, categories: list[str], summary: str) -> bool:
    if SPONSOR_RE.search(" ".join([title, url, *categories])):
        return True
    return summary.lower().startswith("sponsored")


def tag_topics(default: Optional[str], text: str) -> list[str]:
    lowered = text.lower()
    wanted = {default} if default else set()
    for key, words in TOPIC_KEYWORDS.items():
        if any(word in lowered for word in words):
            wanted.add(key)
    return [key for key, _, _ in TOPICS if key in wanted]


def canonical_url(url: str) -> str:
    base = url.split("#", 1)[0].split("?", 1)[0]
    return base.rstrip("/").lower()


# ---------------------------------------------------------------- collecting

Fetcher = Callable[[str], bytes]


def fetch_url(url: str) -> bytes:
    request = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.5",
    })
    with urllib.request.urlopen(request, timeout=FETCH_TIMEOUT) as response:
        data = response.read(MAX_FEED_BYTES + 1)
    if len(data) > MAX_FEED_BYTES:
        raise ValueError("feed is larger than the size limit")
    return data


def _warn(message: str) -> None:
    print(message, file=sys.stderr)


def collect(feeds: list[dict], fetch: Fetcher = fetch_url,
            now: Optional[datetime] = None, log: Callable[[str], None] = _warn) -> list[Item]:
    now = now or datetime.now(timezone.utc)
    cutoff = now - timedelta(days=MAX_AGE_DAYS)
    items: list[Item] = []
    seen_urls: set[str] = set()
    seen_titles: set[str] = set()

    for feed in feeds:
        try:
            entries = parse_feed(fetch(feed["url"]))
        except Exception as exc:  # one broken feed must not stop the build
            log(f"skip {feed['name']}: {exc}")
            continue

        kept = 0
        for entry in entries:
            title = html.unescape(entry["title"]).strip()
            url = entry["link"].strip()
            date = entry["date"]
            if not title or not url.startswith("https://"):
                continue
            if date is None or not (cutoff <= date <= now + timedelta(days=1)):
                continue
            if is_sponsored(title, url, entry["categories"], entry["summary"]):
                continue
            summary = clean_summary(entry["summary"])
            if len(summary) < MIN_SUMMARY_CHARS:
                continue
            topics = tag_topics(feed["topic"], " ".join([title, summary, *entry["categories"]]))
            if not topics:
                continue
            key_url, key_title = canonical_url(url), title.lower()
            if key_url in seen_urls or key_title in seen_titles:
                continue
            seen_urls.add(key_url)
            seen_titles.add(key_title)
            items.append(Item(title=title, url=url, source=feed["name"], published=date,
                              summary=summary, topics=topics))
            kept += 1
        log(f"{feed['name']}: {kept} item(s) kept of {len(entries)}")

    items.sort(key=lambda item: item.published, reverse=True)
    return items[:MAX_ITEMS]


# ---------------------------------------------------------------- rendering

def esc(value: str) -> str:
    return html.escape(value, quote=True)


def adsense_head(client: str) -> str:
    """Return the AdSense loader tag, or "" when no publisher ID is set."""
    if not client:
        return ""
    if not ADSENSE_RE.match(client):
        raise ValueError(f"AdSense ID must look like ca-pub-<digits>, got {client!r}")
    return ('<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'
            f'?client={client}" crossorigin="anonymous"></script>')


def ads_txt(client: str) -> str:
    """Return the ads.txt line that authorises Google to sell this publisher's ads."""
    return ADS_TXT_LINE.format(pub=client[len("ca-pub-"):]) + "\n"


def render(items: list[Item], template: str, now: Optional[datetime] = None,
           adsense_client: str = ADSENSE_CLIENT,
           discussions: Optional[Mapping[str, str]] = None) -> str:
    """Render the page. discussions maps canonical item URL to its Discord thread link."""
    discussions = discussions or {}
    now = (now or datetime.now(timezone.utc)).astimezone(LONDON)
    counts = {key: 0 for key, _, _ in TOPICS}
    for item in items:
        for topic in item.topics:
            counts[topic] += 1

    chips = [f'<button class="chip" type="button" data-f="all" aria-pressed="true">'
             f'All <span class="n">{len(items)}</span></button>']
    for key, label, _ in TOPICS:
        chips.append(f'<button class="chip" type="button" data-f="{key}" aria-pressed="false">'
                     f'{label} <span class="n">{counts[key]}</span></button>')

    stories = []
    for item in items:
        tags = "".join(f'<span class="tag {css}">{label}</span>'
                       for key, label, css in TOPICS if key in item.topics)
        local = item.published.astimezone(LONDON)
        date = f"{MONTH_ABBR[local.month - 1]} {local.day}, {local.year}"
        thread = discussions.get(canonical_url(item.url))
        discuss = (f'\n          <a class="discuss" href="{esc(thread)}">Discuss on Discord'
                   f'<span class="sr-only"> about {esc(item.title)}</span></a>'
                   if thread else "")
        stories.append(
            f'        <li class="story" data-topics="{" ".join(item.topics)}">\n'
            f'          <div class="tags">{tags}</div>\n'
            f'          <h3><a href="{esc(item.url)}">{esc(item.title)}</a></h3>\n'
            f'          <p class="summary">{esc(item.summary)}</p>\n'
            f'          <div class="meta">{esc(item.source)} &middot; {date}</div>{discuss}\n'
            f'        </li>')

    replacements = {
        "{{DATE}}": f"{WEEKDAYS[now.weekday()]}, {now.day} {MONTHS[now.month - 1]} {now.year}",
        "{{UPDATED}}": f"{now:%H:%M}",
        "{{CHIPS}}": "\n        ".join(chips),
        "{{STORIES}}": "\n".join(stories),
        "{{ADSENSE}}": adsense_head(adsense_client),
    }
    for marker, value in replacements.items():
        if template.count(marker) != 1:
            raise ValueError(f"template must contain {marker} exactly once")
        template = template.replace(marker, value)
    return template


def write_atomic(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=path.parent, prefix=".index-", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.chmod(tmp_name, 0o644)
        os.replace(tmp_name, path)
    except BaseException:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def main(argv: Optional[list[str]] = None) -> int:
    # Imported here: discord_threads imports this module for its helpers.
    import discord_threads

    parser = argparse.ArgumentParser(description="Build the redas23.com news page.")
    parser.add_argument("--out", type=Path, default=OUTPUT, help="file to write")
    parser.add_argument("--template", type=Path, default=TEMPLATE, help="page template")
    parser.add_argument("--dry-run", action="store_true", help="print items, write nothing")
    parser.add_argument("--state", type=Path, default=discord_threads.STATE_FILE,
                        help="file with the Discord thread link of each item")
    args = parser.parse_args(argv)

    items = collect(FEEDS)
    if len(items) < MIN_ITEMS:
        _warn(f"only {len(items)} usable item(s), need {MIN_ITEMS}; "
              f"leaving {args.out} unchanged")
        return 2

    if args.dry_run:
        for item in items:
            print(f"{item.published:%Y-%m-%d} [{','.join(item.topics)}] {item.source}: {item.title}")
        print(f"{len(items)} item(s), nothing written")
        return 0

    # Discord is optional: without its settings the page just has no "Discuss" links.
    discussions = discord_threads.load_state(args.state)
    config = discord_threads.discord_config(os.environ)
    if config:
        discussions = discord_threads.sync_threads(items, discussions, config)
        discord_threads.save_state(args.state, discussions)
        print(f"discord: {len(discussions)} thread(s) known")

    # No ads on /news/ (noindex while AdSense reviews the site). Ads live on the static homepage.
    page = render(items, args.template.read_text(encoding="utf-8"), discussions=discussions, adsense_client="")
    write_atomic(args.out, page)
    print(f"wrote {len(items)} item(s) to {args.out}")
    if ADSENSE_CLIENT:
        write_atomic(SITE_HTML / "ads.txt", ads_txt(ADSENSE_CLIENT))
        print("wrote ads.txt")
    return 0


if __name__ == "__main__":
    sys.exit(main())
