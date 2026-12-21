# Daily news page (/daily/)

A short log of what I did each day. It is separate from the `/` news page, which
shows automatic headlines, so the `/news/` path stays free.

## Add an entry

1. Create `daily/entries/YYYY-MM-DD.md` (one file per day). Copy this shape:

   ```markdown
   ---
   date: 2026-12-22
   title: Short headline for the day
   ---
   One or two sentences about the day.

   - A bullet point
   - Another bullet, with a [link](https://example.com)
   ```

   Rules: the front matter needs `date` (YYYY-MM-DD) and `title`. Blank lines separate
   paragraphs. Only `https://` links work.

2. Build the page from the repo root:

   ```bash
   python3 daily/build_daily.py
   ```

   It writes `site/html/daily/index.html` with the newest entry first.

3. Commit the entry and the generated page, then copy the page to the VPS:

   ```bash
   scp -r site/html/daily vps:~/site/html/
   ```

   `vps` is the SSH alias on redlab. No restart is needed: Caddy serves the files
   from disk.

Check it at https://redas23.com/daily/.
