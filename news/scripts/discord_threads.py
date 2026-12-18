"""Post each news item to a Discord forum channel and remember the thread link.

Standard library only. Runs inside scripts/build_news.py. It is off unless two
environment variables are set:

    DISCORD_WEBHOOK_URL   webhook of the forum channel (keep it secret)
    DISCORD_GUILD_ID      numeric ID of the Discord server (used to build thread links)

For every news item that has no thread yet, it creates one forum post titled
with the headline. The first message holds the summary and the link to the
original article. The thread link is saved in STATE_FILE, keyed by the item's
canonical URL, so each story is posted once and the page can link "Discuss".

A failed post is logged and skipped; the item is tried again on the next run.
Mentions are switched off, so feed text cannot ping @everyone or roles.
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Callable, Mapping, Optional

from build_news import USER_AGENT, Item, canonical_url

ROOT = Path(__file__).resolve().parent.parent
STATE_FILE = ROOT / "state" / "discussions.json"

WEBHOOK_ENV = "DISCORD_WEBHOOK_URL"
GUILD_ENV = "DISCORD_GUILD_ID"
WEBHOOK_PREFIX = "https://discord.com/api/webhooks/"
THREAD_NAME_MAX = 100     # Discord limit for a thread title
CONTENT_MAX = 2000        # Discord limit for a message
POST_DELAY = 2.0          # seconds between posts, well under the webhook rate limit
REQUEST_TIMEOUT = 15      # seconds
MAX_RETRY_WAIT = 60   # seconds, longest wait after a 429

Poster = Callable[[str, dict], str]


def _warn(message: str) -> None:
    print(message, file=sys.stderr)


def discord_config(env: Mapping[str, str]) -> Optional[tuple[str, str]]:
    """Return (webhook URL, guild ID), or None when Discord posting is off."""
    webhook = env.get(WEBHOOK_ENV, "").strip()
    guild = env.get(GUILD_ENV, "").strip()
    if not webhook and not guild:
        return None
    if not webhook or not guild:
        raise ValueError(f"set both {WEBHOOK_ENV} and {GUILD_ENV}, or neither")
    if not webhook.startswith(WEBHOOK_PREFIX):
        raise ValueError(f"{WEBHOOK_ENV} must start with {WEBHOOK_PREFIX}")
    if not guild.isdigit():
        raise ValueError(f"{GUILD_ENV} must be the numeric server ID")
    return webhook, guild


def thread_url(guild: str, thread_id: str) -> str:
    return f"https://discord.com/channels/{guild}/{thread_id}"


def build_payload(item: Item) -> dict:
    """Webhook body for a forum post: a thread title plus the first message."""
    title = " ".join(item.title.split())[:THREAD_NAME_MAX]
    content = f"{item.summary}\n\nSource: {item.source}\n{item.url}"
    return {
        "thread_name": title,
        "content": content[:CONTENT_MAX],
        "allowed_mentions": {"parse": []},
    }


def post_thread(webhook: str, payload: dict) -> str:
    """Create a forum post and return the ID of its thread."""
    separator = "&" if "?" in webhook else "?"
    request = urllib.request.Request(
        webhook + separator + "wait=true",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": USER_AGENT},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
            message = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 429:
            # Rate limited: wait as Discord asks (capped), then try once more.
            time.sleep(min(_retry_after(exc), MAX_RETRY_WAIT))
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
                message = json.loads(response.read().decode("utf-8"))
        else:
            # Include Discord's reason (its JSON error body). The URL is not in the body.
            body = exc.read(300).decode("utf-8", errors="replace").strip()
            raise OSError(f"HTTP {exc.code} from Discord: {body}") from None
    channel = message.get("channel_id")
    if not channel:
        raise ValueError("Discord answered without a channel_id")
    return str(channel)


def _retry_after(exc: urllib.error.HTTPError) -> float:
    try:
        return max(0.0, float(exc.headers.get("Retry-After", "")))
    except ValueError:
        return POST_DELAY * 5


def load_state(path: Path) -> dict[str, str]:
    """Map canonical URL to thread link. A missing file means nothing posted yet."""
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or not all(isinstance(v, str) for v in data.values()):
        raise ValueError(f"{path} is not a mapping of URL to thread link")
    return data


def save_state(path: Path, state: Mapping[str, str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=path.parent, prefix=".discussions-", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(state, handle, indent=2, sort_keys=True)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, path)
    except BaseException:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def sync_threads(items: list[Item], state: dict[str, str], config: tuple[str, str],
                 post: Poster = post_thread, log: Callable[[str], None] = _warn,
                 sleep: Callable[[float], None] = time.sleep) -> dict[str, str]:
    """Post a thread for every item not yet in state. Updates and returns state."""
    webhook, guild = config
    for item in items:
        key = canonical_url(item.url)
        if key in state:
            continue
        try:
            thread_id = post(webhook, build_payload(item))
        except Exception as exc:  # one failed post must not stop the page build
            log(f"discord: skip {item.source}: {exc}")
            sleep(POST_DELAY)  # pause after a failure too, so a retry burst cannot hit the rate limit
            continue
        state[key] = thread_url(guild, thread_id)
        sleep(POST_DELAY)
    return state

