# edit-notes — draft-v1

Source: `raw/30175.mp4` (4K, 25 fps, 32.4 s). Output: `done/draft-v1.mp4`, 1080x1920, 30 fps, 12.0 s, H.264 High, AAC 192k stereo.

## The big deviation: your recording has no voice
- Audio in the raw file is a noise floor (peaks about -50 dBFS, speech is normally -20 to -30). Whisper (auto, English, Polish) found no words, only hallucinations ("You", "Dzień dobry!").
- So there were no pauses, slips or bad takes to cut, and no subtitles to transcribe from your voice.
- You chose a voiceover. Script approved by you:
  "Does your contact form actually work? Test it. Add your name, your email, and a message. Cloudflare checks you're human. Hit send. And there it is: message sent. Simple as that."
- Voice: Piper "ryan" from your reel-template, speed 0.88 (not sped up afterwards). It is NOT your own voice.

## 1. Transcript (Whisper, word timestamps, run on the voiceover)
- Pace 3.62 words/s (style: 3.2–3.8). Speech 0.00–8.56 s.
- Doubtful words: Whisper heard "Clawflair" (conf. 0.51) for Cloudflare, "your human" for "you're human", and "send" at conf. 0.16. Subtitles use your approved script spelling, with Whisper's timing. I could not listen, so I can't confirm how Piper actually pronounces "Cloudflare". Please check that one by ear.

## 2. Cuts
- Voice: no cuts made. Gaps between phrases are 0.16–0.24 s, inside the 0.25 s limit. No silence over 0.18 s inside the speech (silencedetect at -38 dBFS only finds the tail after 8.75 s).
- Picture: 8 shots cut to the voice. Cut times: 0, 2.0, 3.0, 4.0, 4.5, 5.83, 7.0, 9.0 s. Not all on a 0.5 s beat; the one at 5.83 s sits on the word "Hit" rather than on the beat at 6.0 s.
- The raw clip (32 s) was reduced to the moments that match each line; dead time (typing the email, waiting) is cut. The last 3 s is a held frame of the success message.
- Handheld shake was stabilised (ffmpeg vidstab, smoothing 45) before cropping, so each crop stays on the form.

## 3. Subtitles (style.md section 5)
- Word by word, 2–4 words, active word #FFD23F and uppercase, white others, 76 px, stroke, shadow, centered at y 1330, 3-frame pop-in, exit 2 frames after the word (clamped so it never overlaps the next phrase).
- Font deviation: Inter ExtraBold is not installed. I used Inter SemiBold (found in Android Studio's fonts). Send Inter-ExtraBold.ttf and I will switch.

## 4. Music
- Skipped. `references/music.mp3` does not exist (your folder is `reference`, singular, and it is empty). Voice is the only audio, so there is silence 8.75–12.0 s. style.md says "never silent"; drop a track in and I will add it with the 12 dB duck.

## 5. Graphics (only where they help)
- Label "TEST YOUR CONTACT FORM" top, from frame 0 (style 5b), outlined because the paper background would hide the fill.
- Blue (#2D6BFF) hand-drawn style circle: around the Cloudflare "Success!" badge (4.75–5.8 s) and around "Send message" (6.1–7.0 s). Drawn on over 8 frames, as a wipe, not a true pen stroke.
- Footage sits in a card (3 px border, 10 px hard shadow) on paper #F3EFE6 so the wide screen fits 9:16. Footage graded per style (contrast +8, saturation +6, blacks lifted, highlights down).
- Progress bar at y 1860. Two 1-frame white flashes at 2.0 and 3.0 s (hook).
- No chips (nothing to type), no transitions other than hard cuts, no talking-head scale alternation (no talking head).

## 6. Export checks
- 1080x1920, 30 fps, 12.000 s, BT.709, yuv420p.
- Loudness -13.9 LUFS, true peak about -2.5 dBFS, LRA 4.9 LU.
- Not in style.md range: length is 12.0 s (range 12–18; target 15 s). The reel is short because the voiceover is 8.6 s.

## Privacy note
The footage shows a real-looking email address typed into the form (outlook.com). Blur or replace it before posting on YouTube, if it is private.

## Not done yet
- "Technical info" for the reel: see `youtube-guide.md` (description text for YouTube). I did not add it to the voiceover or screen, because that changes the script you approved.
