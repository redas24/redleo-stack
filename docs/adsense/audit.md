# AdSense review: "Low-value content" audit (2026-12-28)

AdSense rejected redas23.com for low-value content. This file lists what was checked in the repo, what changed on branch `adsense-low-value-fixes`, and what still needs a person. It covers the repo only. The live VPS copy can differ until it is rebuilt and copied.

## Likely causes

1. **Automatic headlines were the main navigation.** Static pages linked "News" and "Topics" (the RSS aggregator at `/news/`) first, and the privacy page called the site "a personal news site". Summaries are cut from other sites' feeds, which reviewers read as aggregated, low-value content.
2. **Privacy policy did not match the site.** It said there was no advertising, but the homepage loads the Google AdSense script. AdSense needs a policy that names Google's ad cookies and links to the ad settings.
3. **Thin or diary-style pages.** The `/daily/` log is short entries that mostly link to social posts. `/about/` (about 356 words) and `/contact/` (about 226 words) are short.
4. **Live copy may still be the old news homepage.** `news/scripts/build_news.py` now writes `site/html/news/index.html` (noindex). A VPS still running an older build could still write the RSS list to `/`.

## Changed on this branch

- Removed "News" and "Topics" links from the header and footers of every static page.
- Replaced "Back to the news" with "Home" (it pointed to `/`, which is the guides homepage).
- Rewrote `/privacy/`: describes the guides, daily log and shop; discloses Google AdSense and its cookies; links to the ad settings; updated the date.

## Not changed (needs cheps)

- `/about/`: expand to 500+ words with real facts (background, HND Computing Networking, what the site is for). One line still says "Launched the news site and the shop, with AI agents that draft and I check." Rewrite it to match the site.
- `/daily/`: decide whether to keep it indexed, add more substance to each entry, or add `noindex`.
- Guides: add an author line, the date and what hardware/version each was tested on (`first-30-minutes-linux-server` and `secure-ssh-linux` already have this; the other five do not).
- Sitemap `lastmod` dates are old; refresh them after the content changes.
- Confirm the shop and any payment provider are named in `/privacy/` before ads go live.

## Before requesting review

1. Merge the branch, then on redlab: `git pull` and `scp -r site/html vps:~/site/`.
2. Check the VPS news timer uses the current `build_news.py` (`/news/` only).
3. In incognito, `https://redas23.com/` shows the guides homepage, not headlines. `https://redas23.com/news/` has `noindex`. `https://redas23.com/ads.txt` shows the publisher line.
4. Check `/privacy/` text, the header links and the guides pages.
5. Only then request review in AdSense.
