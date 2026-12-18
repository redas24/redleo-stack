"""Offline tests for scripts/discord_threads.py. Run: python3 -m unittest discover -s tests

No test talks to Discord: the poster is replaced by a fake.
"""

import json
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import build_news as bn  # noqa: E402
import discord_threads as dt  # noqa: E402

NOW = datetime(2026, 12, 16, 6, 0, tzinfo=timezone.utc)
WEBHOOK = "https://discord.com/api/webhooks/111/secret-token"
GUILD = "222333444555666777"


def make_item(n, title=None, url=None, summary=None):
    return bn.Item(
        title=title or f"Story {n}",
        url=url or f"https://example.org/news/{n}",
        source="Fixture",
        published=NOW - timedelta(hours=n),
        summary=summary or f"Summary for story {n}, long enough to read as a real line.",
        topics=["security"],
    )


class FakePoster:
    def __init__(self, fail_on=()):
        self.calls = []
        self.fail_on = set(fail_on)

    def __call__(self, webhook, payload):
        self.calls.append((webhook, payload))
        if payload["thread_name"] in self.fail_on:
            raise OSError("simulated 429")
        return str(9000 + len(self.calls))


class ConfigTests(unittest.TestCase):
    def test_off_when_nothing_is_set(self):
        self.assertIsNone(dt.discord_config({}))

    def test_on_with_both_values(self):
        env = {"DISCORD_WEBHOOK_URL": WEBHOOK, "DISCORD_GUILD_ID": GUILD}
        self.assertEqual(dt.discord_config(env), (WEBHOOK, GUILD))

    def test_one_value_alone_is_an_error(self):
        with self.assertRaises(ValueError):
            dt.discord_config({"DISCORD_WEBHOOK_URL": WEBHOOK})
        with self.assertRaises(ValueError):
            dt.discord_config({"DISCORD_GUILD_ID": GUILD})

    def test_webhook_must_be_a_discord_url(self):
        env = {"DISCORD_WEBHOOK_URL": "https://example.org/hook", "DISCORD_GUILD_ID": GUILD}
        with self.assertRaises(ValueError):
            dt.discord_config(env)

    def test_guild_must_be_numeric(self):
        env = {"DISCORD_WEBHOOK_URL": WEBHOOK, "DISCORD_GUILD_ID": "my server"}
        with self.assertRaises(ValueError):
            dt.discord_config(env)

    def test_thread_link(self):
        self.assertEqual(dt.thread_url(GUILD, "123"), f"https://discord.com/channels/{GUILD}/123")


class PayloadTests(unittest.TestCase):
    def test_mentions_are_switched_off(self):
        payload = dt.build_payload(make_item(1, summary="ping @everyone and @here now, long enough"))
        self.assertEqual(payload["allowed_mentions"], {"parse": []})

    def test_title_is_single_line_and_capped(self):
        item = make_item(1, title="Line one\n" + "x" * 300)
        payload = dt.build_payload(item)
        self.assertLessEqual(len(payload["thread_name"]), dt.THREAD_NAME_MAX)
        self.assertNotIn("\n", payload["thread_name"])

    def test_first_message_has_summary_and_source_link(self):
        item = make_item(1)
        payload = dt.build_payload(item)
        self.assertIn(item.summary, payload["content"])
        self.assertIn(item.url, payload["content"])
        self.assertLessEqual(len(payload["content"]), dt.CONTENT_MAX)


class SyncTests(unittest.TestCase):
    def setUp(self):
        self.config = (WEBHOOK, GUILD)
        self.logs = []

    def sync(self, items, state, poster):
        return dt.sync_threads(items, state, self.config, post=poster,
                               log=self.logs.append, sleep=lambda _: None)

    def test_each_new_item_gets_one_thread(self):
        poster = FakePoster()
        items = [make_item(1), make_item(2)]
        state = self.sync(items, {}, poster)
        self.assertEqual(len(poster.calls), 2)
        self.assertEqual(state[bn.canonical_url(items[0].url)], dt.thread_url(GUILD, "9001"))
        self.assertEqual(state[bn.canonical_url(items[1].url)], dt.thread_url(GUILD, "9002"))

    def test_known_items_are_not_posted_again(self):
        item = make_item(1)
        known = {bn.canonical_url(item.url): dt.thread_url(GUILD, "5")}
        poster = FakePoster()
        state = self.sync([item], dict(known), poster)
        self.assertEqual(poster.calls, [])
        self.assertEqual(state, known)

    def test_failed_post_is_skipped_and_retried_later(self):
        poster = FakePoster(fail_on={"Story 1"})
        items = [make_item(1), make_item(2)]
        state = self.sync(items, {}, poster)
        self.assertNotIn(bn.canonical_url(items[0].url), state)
        self.assertIn(bn.canonical_url(items[1].url), state)
        self.assertTrue(any("Story 1" not in line and "Fixture" in line for line in self.logs))

    def test_state_round_trip_and_atomic_save(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "state" / "discussions.json"
            self.assertEqual(dt.load_state(path), {})
            dt.save_state(path, {"https://example.org/a": dt.thread_url(GUILD, "1")})
            self.assertEqual(dt.load_state(path), {"https://example.org/a": dt.thread_url(GUILD, "1")})
            self.assertEqual(json.loads(path.read_text(encoding="utf-8")),
                             {"https://example.org/a": dt.thread_url(GUILD, "1")})

    def test_corrupt_state_is_an_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "discussions.json"
            path.write_text('["not", "a", "mapping"]', encoding="utf-8")
            with self.assertRaises(ValueError):
                dt.load_state(path)


class RenderLinkTests(unittest.TestCase):
    def setUp(self):
        self.template = (Path(__file__).resolve().parents[1] / "template" / "index.html").read_text(encoding="utf-8")
        self.item = make_item(1, title="Kernel bug", url="https://example.org/kernel")

    def test_discuss_link_when_thread_is_known(self):
        links = {bn.canonical_url(self.item.url): dt.thread_url(GUILD, "77")}
        page = bn.render([self.item], self.template, now=NOW, discussions=links)
        self.assertIn(f'href="https://discord.com/channels/{GUILD}/77"', page)
        self.assertIn("Discuss on Discord", page)
        self.assertIn("about Kernel bug", page)

    def test_no_discuss_link_without_thread(self):
        page = bn.render([self.item], self.template, now=NOW, discussions={})
        self.assertNotIn("Discuss on Discord", page)
        self.assertNotIn('class="discuss"', page)


if __name__ == "__main__":
    unittest.main()


class FailureHandlingTests(unittest.TestCase):
    def test_sleep_runs_after_a_failed_post_too(self):
        pauses = []
        poster = FakePoster(fail_on={"Story 1"})
        items = [make_item(1), make_item(2)]
        dt.sync_threads(items, {}, ("https://discord.com/api/webhooks/1/x", "123456789012345678"),
                        post=poster, log=lambda _: None, sleep=pauses.append)
        self.assertEqual(len(pauses), 2)  # one after the failure, one after the success

    def test_http_error_body_is_in_the_message_without_the_url(self):
        import io
        import urllib.error
        webhook = "https://discord.com/api/webhooks/1/secret-token"
        err = urllib.error.HTTPError(webhook, 400, "Bad Request", {}, io.BytesIO(b'{"code": 50035}'))
        original = dt.urllib.request.urlopen
        dt.urllib.request.urlopen = lambda *a, **k: (_ for _ in ()).throw(err)
        try:
            with self.assertRaises(OSError) as ctx:
                dt.post_thread(webhook, {"thread_name": "t", "content": "c"})
        finally:
            dt.urllib.request.urlopen = original
        message = str(ctx.exception)
        self.assertIn("HTTP 400 from Discord", message)
        self.assertIn('"code": 50035', message)
        self.assertNotIn("secret-token", message)
