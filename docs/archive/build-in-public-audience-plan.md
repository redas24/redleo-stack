> **Archived 2026-12-12.** Superseded by the TikTok Shop plan in [../business-model.md](../business-model.md). Kept for history.

# Redleo Lab: pre-launch audience plan (Dec 2026 to Apr 2027)

Goal: grow homelab/IT followers on TikTok and Instagram and collect a waitlist of future customers before the shop opens.

## 1. Content: "build in public"
- Story: "I'm building a homelab and a one-person AI-run company, from zero." You are learning anyway, so film it.
- 3 short videos a week (15-45 s, phone is fine): cable tidy before/after, rack/shelf setups, "what is Tailscale/Docker in 30 s", VPS setup, agent progress, mistakes you made.
- Same video goes to TikTok, Instagram Reels (and YouTube Shorts for free).
- Every bio links to the waitlist: "Kits launching spring 2027, join the list for 10% off".

## 2. Waitlist (the database)
- Easiest and free: the Shopify password page already has an email signup. Signups land in Shopify Customers with marketing consent recorded (UK GDPR friendly). No server needed.
- Add a clear consent line: "Get launch news and 10% off. Unsubscribe any time."
- Later (learning project): copy signups nightly from Shopify to a small database on the VPS for the agent to use.
- Email them monthly with Shopify Email (free tier) so the list stays warm.

## 3. What the agent does vs what you do
| Agent (on VPS, Claude API) | You (human step, required) |
|---|---|
| Weekly content ideas + scripts + captions + hashtags | Film the video, approve the post |
| Reads trending homelab topics (Reddit r/homelab etc.) | Press "post" (or approve a scheduled post) |
| Drafts replies to comments/DMs | Approve replies |
| Weekly report: followers, signups, best video | Decide what to do more of |
| Drafts the monthly waitlist email | Approve and send |

Why a human step: TikTok's posting API only allows public posts after an app audit, and both platforms ban spammy automation (auto-follow, auto-DM). Instagram allows API posting for Business/Creator accounts. So: agent drafts, you approve.

## 4. Costs (fits the £300 budget)
- TikTok, Instagram, Shopify signup form, Shopify Email starter: £0
- VPS: £0 (Oracle free tier)
- Claude API for the agent: about £2-5 a month at this size
- Optional: CapCut (free) for editing

## 5. Steps, one at a time
1. Create TikTok + Instagram accounts "@redleolab" (Instagram as Creator/Business).
2. Turn on the email signup on the Shopify password page + consent line.
3. Post the first 3 videos (I'll give scripts).
4. Build agent v1 on the VPS: weekly ideas + scripts emailed to you.
5. Agent v2: weekly stats report; v3: reply drafts and Instagram scheduled posting.
