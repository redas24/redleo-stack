# Contact form reel (draft-v1, 12 s, 1080x1920)

Short test video of the redas23.com contact form (Cloudflare Turnstile + Worker).

- `youtube-guide.md`: title ideas, description and tags for YouTube.
- `edit-notes.md`: what was done, deviations from style.md, open questions.
- `build/`: `build.py` renders the reel (ffmpeg + Pillow), `prev.py` previews crops, `vo_words.json` has the voiceover word timings, `script.txt` is the approved script.

The video file is not in git. Source clip: `raw/30175.mp4`, stabilised first with ffmpeg `vidstabdetect` then `vidstabtransform` (smoothing 45) into `stab.mp4`. Voice: Piper "ryan" (from AI/reel-template/tools) at length-scale 0.88. Scripts expect those files in the current folder.

The raw clip shows a real email address in the form. Blur it before a public post.
