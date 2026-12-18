"""Offline tests for scripts/build_news.py. Run: python3 -m unittest discover -s tests"""

import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import build_news as bn  # noqa: E402

NOW = datetime(2026, 12, 16, 6, 0, tzinfo=timezone.utc)

RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
  <title>Fixture</title>
  <item>
    <title>Critical kernel vulnerability patched in Linux 6.19</title>
    <link>https://example.org/news/kernel-vuln?utm_source=rss</link>
    <description>&lt;p&gt;A &lt;b&gt;kernel&lt;/b&gt; flaw lets local users gain root. Patches are in the stable tree.&lt;/p&gt;</description>
    <pubDate>Tue, 15 Dec 2026 09:00:00 GMT</pubDate>
    <category>Security</category>
  </item>
  <item>
    <title>Sponsored: a great new scanner</title>
    <link>https://example.org/sponsored/scanner</link>
    <description>This is a long enough description of a paid product from a vendor partner.</description>
    <pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Old story about DNS</title>
    <link>https://example.org/news/old-dns</link>
    <description>This description is long enough but the story is more than three days old.</description>
    <pubDate>Mon, 01 Dec 2026 10:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Plain http link</title>
    <link>http://example.org/news/insecure</link>
    <description>This description is long enough but the link is not https, so it is skipped.</description>
    <pubDate>Tue, 15 Dec 2026 11:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Short</title>
    <link>https://example.org/news/short</link>
    <description>Too short.</description>
    <pubDate>Tue, 15 Dec 2026 12:00:00 GMT</pubDate>
  </item>
  <item>
    <title>Duplicate of kernel story</title>
    <link>https://example.org/news/kernel-vuln</link>
    <description>Same article again under another title, long enough to pass the summary check.</description>
    <pubDate>Tue, 15 Dec 2026 13:00:00 GMT</pubDate>
  </item>
</channel>
</rss>
"""

ATOM = """<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Fixture</title>
  <entry>
    <title>Kubernetes cluster outage traced to a bad deploy pipeline</title>
    <link rel="alternate" href="https://example.org/news/k8s-outage"/>
    <summary>An outage hit several regions after a deployment pipeline rolled out a faulty config.</summary>
    <updated>2026-12-16T05:30:00Z</updated>
  </entry>
  <entry>
    <title>Rust team ships a new release</title>
    <link href="https://example.org/news/rust-release"/>
    <summary>The Rust project published a new stable release with language and tooling changes.</summary>
    <published>2026-12-15T18:00:00+00:00</published>
  </entry>
  <entry>
    <title>Weather report</title>
    <link href="https://example.org/news/weather"/>
    <summary>Sunny skies are expected across the region for most of the coming week ahead.</summary>
    <published>2026-12-15T18:00:00+00:00</published>
  </entry>
</feed>
"""


def fixture_fetch(mapping):
    def fetch(url):
        if url not in mapping:
            raise OSError("no such fixture")
        return mapping[url]
    return fetch


class ParseTests(unittest.TestCase):
    def test_rss_items_are_parsed(self):
        entries = bn.parse_feed(RSS.encode())
        self.assertEqual(len(entries), 6)
        first = entries[0]
        self.assertEqual(first["title"], "Critical kernel vulnerability patched in Linux 6.19")
        self.assertEqual(first["link"], "https://example.org/news/kernel-vuln?utm_source=rss")
        self.assertEqual(first["categories"], ["Security"])
        self.assertEqual(first["date"], datetime(2026, 12, 15, 9, 0, tzinfo=timezone.utc))

    def test_atom_items_are_parsed(self):
        entries = bn.parse_feed(ATOM.encode())
        self.assertEqual(len(entries), 3)
        self.assertEqual(entries[0]["link"], "https://example.org/news/k8s-outage")
        self.assertEqual(entries[0]["date"], datetime(2026, 12, 16, 5, 30, tzinfo=timezone.utc))
        self.assertEqual(entries[1]["date"], datetime(2026, 12, 15, 18, 0, tzinfo=timezone.utc))


class CleaningTests(unittest.TestCase):
    def test_summary_strips_tags_and_entities(self):
        raw = "&lt;p&gt;A &lt;b&gt;kernel&lt;/b&gt; flaw &amp;amp; more&lt;/p&gt;"
        self.assertEqual(bn.clean_summary(raw), "A kernel flaw & more")

    def test_summary_removes_feed_boilerplate(self):
        raw = ("Real content about the bug here. "
               "The post Some Title appeared first on Example Blog.")
        self.assertEqual(bn.clean_summary(raw), "Real content about the bug here.")

    def test_long_summary_is_cut_at_word_boundary(self):
        raw = " ".join(["word"] * 100)
        summary = bn.clean_summary(raw)
        self.assertTrue(summary.endswith("…"))
        self.assertLessEqual(len(summary), bn.SUMMARY_CHARS + 1)
        self.assertNotIn("wor…", summary)

    def test_sponsored_detection(self):
        self.assertTrue(bn.is_sponsored("Sponsored: tool", "https://x.example/a", [], "text"))
        self.assertTrue(bn.is_sponsored("Title", "https://x.example/sponsored-post", [], "text"))
        self.assertTrue(bn.is_sponsored("Title", "https://x.example/a", ["Partner Content"], "text"))
        self.assertFalse(bn.is_sponsored("Google fixes advertising fraud", "https://x.example/a", [], ""))


class TopicTests(unittest.TestCase):
    def test_default_topic_is_always_present(self):
        self.assertEqual(bn.tag_topics("networking", "anything"), ["networking"])

    def test_keywords_add_topics_in_fixed_order(self):
        topics = bn.tag_topics("devops", "Kernel exploit hits Kubernetes clusters")
        self.assertEqual(topics, ["security", "linux", "devops"])

    def test_mixed_feed_needs_a_keyword(self):
        self.assertEqual(bn.tag_topics(None, "Weather report for the week"), [])
        self.assertEqual(bn.tag_topics(None, "New Kafka release"), ["backend"])


class CollectTests(unittest.TestCase):
    def setUp(self):
        self.feeds = [
            {"name": "Security Fixture", "url": "https://feeds.example/sec.xml", "topic": "security"},
            {"name": "Mixed Fixture", "url": "https://feeds.example/mixed.xml", "topic": None},
            {"name": "Broken Fixture", "url": "https://feeds.example/broken.xml", "topic": "linux"},
        ]
        self.fetch = fixture_fetch({
            "https://feeds.example/sec.xml": RSS.encode(),
            "https://feeds.example/mixed.xml": ATOM.encode(),
        })
        self.logs = []

    def run_collect(self):
        return bn.collect(self.feeds, fetch=self.fetch, now=NOW, log=self.logs.append)

    def test_filters_and_survivors(self):
        items = self.run_collect()
        titles = [item.title for item in items]
        self.assertEqual(titles, [
            "Kubernetes cluster outage traced to a bad deploy pipeline",
            "Rust team ships a new release",
            "Critical kernel vulnerability patched in Linux 6.19",
        ])
        for item in items:
            self.assertTrue(item.url.startswith("https://"))
            self.assertGreaterEqual(len(item.summary), bn.MIN_SUMMARY_CHARS)

    def test_broken_feed_is_logged_not_fatal(self):
        self.run_collect()
        self.assertTrue(any("Broken Fixture" in line for line in self.logs))

    def test_old_items_are_dropped(self):
        titles = [item.title for item in self.run_collect()]
        self.assertNotIn("Old story about DNS", titles)

    def test_duplicate_url_ignores_query_string(self):
        titles = [item.title for item in self.run_collect()]
        self.assertNotIn("Duplicate of kernel story", titles)

    def test_newest_first(self):
        items = self.run_collect()
        dates = [item.published for item in items]
        self.assertEqual(dates, sorted(dates, reverse=True))


class RenderTests(unittest.TestCase):
    def setUp(self):
        self.template = (Path(__file__).resolve().parents[1] / "template" / "index.html").read_text(encoding="utf-8")
        self.items = [
            bn.Item(
                title='Escape <script>alert(1)</script> & "quotes"',
                url="https://example.org/a?x=1&y=2",
                source="Fixture",
                published=NOW - timedelta(hours=2),
                summary="Summary with <b>tags</b> removed before rendering.",
                topics=["security", "devops"],
            ),
            bn.Item(
                title="Networking piece",
                url="https://example.org/net",
                source="Fixture",
                published=NOW - timedelta(days=1),
                summary="Another summary that is long enough to read as a real line of text.",
                topics=["networking"],
            ),
        ]

    def test_markers_are_replaced(self):
        page = bn.render(self.items, self.template, now=NOW)
        for marker in ("{{DATE}}", "{{UPDATED}}", "{{CHIPS}}", "{{STORIES}}"):
            self.assertNotIn(marker, page)

    def test_counts_and_filters(self):
        page = bn.render(self.items, self.template, now=NOW)
        self.assertIn('All <span class="n">2</span>', page)
        self.assertIn('Security <span class="n">1</span>', page)
        self.assertIn('Networking <span class="n">1</span>', page)
        self.assertIn('Linux <span class="n">0</span>', page)
        self.assertIn('data-topics="security devops"', page)

    def test_html_is_escaped_and_urls_kept(self):
        page = bn.render(self.items, self.template, now=NOW)
        self.assertIn("&lt;script&gt;alert(1)&lt;/script&gt;", page)
        self.assertNotIn("<script>alert(1)", page)
        self.assertIn('href="https://example.org/a?x=1&amp;y=2"', page)

    def test_london_time_in_header(self):
        page = bn.render(self.items, self.template, now=NOW)
        # 06:00 UTC on 16 Dec is 06:00 GMT in London
        self.assertIn("Updated 06:00 London time", page)
        self.assertIn("Today: Wednesday, 16 December 2026", page)

    def test_missing_marker_is_an_error(self):
        with self.assertRaises(ValueError):
            bn.render(self.items, self.template.replace("{{STORIES}}", ""), now=NOW)

    def test_no_ad_code_without_publisher_id(self):
        page = bn.render(self.items, self.template, now=NOW, adsense_client="")
        self.assertNotIn("adsbygoogle", page)
        self.assertNotIn("{{ADSENSE}}", page)

    def test_ad_loader_with_publisher_id(self):
        page = bn.render(self.items, self.template, now=NOW, adsense_client="ca-pub-1234567890123456")
        self.assertIn("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456", page)

    def test_bad_publisher_id_is_rejected(self):
        for bad in ("ca-pub-123", "ca-pub-1234567890123456\"><script>", "pub-1234567890123456"):
            with self.assertRaises(ValueError):
                bn.render(self.items, self.template, now=NOW, adsense_client=bad)

    def test_ads_txt_line(self):
        self.assertEqual(bn.ads_txt("ca-pub-1234567890123456"),
                         "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n")


if __name__ == "__main__":
    unittest.main()
