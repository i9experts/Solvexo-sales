# Solvexo social autopilot — daily post playbook

Every day at about 12:45 PM Pakistan time, a scheduled Claude session follows this playbook. It designs one post and publishes it to the **Solvexo Facebook Page**. Publishing is fully automatic: there is no approval step.

Facebook only for now. Messages and comments are answered by a separate scheduled task that follows `REPLIES.md`.

## Run order

1. **Get the files.**
   - `git fetch origin claude/admiring-turing-2cnnep`
   - `git checkout FETCH_HEAD -- marketing/social-autopilot product/approved-claims.md`
   - Work in `marketing/social-autopilot/`.
2. **Don't post twice.** Run `node publish.js posted-today`.
   - Exit code 0: today's post is already live. Stop and report that.
   - Exit code 1: continue.
   - An authentication or permission error: stop. Report the exact error and that nothing was posted. The token may have expired.
3. **Choose today's post.**
   - Open `calendar/<YYYY-MM>.json` and find today's date (Pakistan time). Use its series, layout, theme and topic.
   - If the month has no calendar file, use the `rotation` from the most recent calendar for today's weekday and choose a fresh topic.
   - Run `node publish.js recent 14` and don't repeat a headline or angle used in the last two weeks.
4. **Check the facts.** Every claim on the image and in the caption must be in the **Approved** table of `product/approved-claims.md`.
   - Before any price or offer post, confirm the launch offer is still on the pricing page (`https://www.solvexo.store`) if the network allows. If you can't confirm it, don't mention the offer: say "7 days free, no card needed" only.
   - Never use anything from "Do not say yet" or "Never say".
5. **Design.** Write `out/<date>.json` (fields are listed at the top of `render.js`).

   | Series | Layout | Theme | What to put on the image |
   |---|---|---|---|
   | Feature spotlight | `hero` | ink | One feature: an icon, a title of 55 characters or less, and a one-sentence benefit |
   | Seller tip | `list` | sand | A practical tip for shop owners and social sellers, in 3–4 steps |
   | Before and after | `compare` | sand | The old way vs with Solvexo, 3 short lines each |
   | Ask Solvexo | `list` or `hero` | terra | A common question as the title, and the answer |
   | Jumu'ah | `quote` | ink | A short Qur'an verse or authentic hadith on honest trade, with its reference |
   | Start today | `offer` | terra | `big` "7 days free", title "No card needed", 3 checks |
   | How it works | `list` | ink | 3–4 steps to get started |

   - Add an `urdu` line (short and natural, not a word-for-word translation) on hero, offer and quote posts when it fits.
   - Render with `node render.js out/<date>.json out/<date>.png`.
   - If it prints `overflow: true` or exits 3, shorten the text and render again.
   - **Open the PNG and look at it** before publishing: no clipped text, the Urdu reads correctly, and nothing looks wrong.
6. **Write the caption** to `out/<date>.txt`:
   - Write in the Page's own voice: **Roman Urdu** with simple English words, friendly and conversational, like the existing posts ("Apna online store… 7 din bilkul FREE, card ki zaroorat nahi"). An emoji or two is fine.
   - A hook line, 2–4 short lines, then a call to action ("7 din free trial shuru karein: solvexo.store" or "Free 30-minute demo ke liye message karein").
   - A blank line, then 1–2 lines in plain English for Gulf and English-speaking sellers.
   - Don't quote prices in rupees or dollars unless today's pricing page confirms them.
   - The link `https://www.solvexo.store/?utm_source=facebook&utm_medium=social&utm_campaign=daily_post`. The caption must contain `solvexo.store`.
   - 5–8 hashtags, always `#Solvexo`, chosen from: `#OnlineStore #POS #SmallBusiness #SmallBusinessPakistan #PakistaniBusiness #KarachiBusiness #SellOnline #EcommercePakistan #ShopOwners #InstagramSellers #InventoryManagement #DigitalPakistan`.
   - Under 2,000 characters in total.
7. **Publish** with `node publish.js post out/<date>.png out/<date>.txt`.
   - If publishing fails, run `node publish.js posted-today` before trying again: never create a duplicate post.
8. **Report** the post link, the headline and anything that went wrong.

## Rules

- **Brand.** Terracotta #D97757, coral #F59373, ink #1F1A17, paper #FBF7F4. Font: Poppins. Tagline: "Create. Sell. Manage. Grow." Tone: friendly, clear and practical, for shop owners and online sellers in Pakistan and the Gulf.
- **Honest claims only.** No invented numbers (users, sellers, sales, growth), no "best", "No. 1" or "cheapest", no guaranteed sales, and no named comparisons with Daraz, Shopify or others. No mobile POS app, custom domain, "AI analytics" or "24 hours".
- **Religious content.** Quote only Qur'an verses with Surah:Ayah and well-known authentic hadith with the collection and number. No fatwas, no sectarian topics.
- **Occasions.** For national days, keep it respectful and non-political.
- **People.** No photos of real people, children or customers, and no customer names or results without written permission.
- **Credentials.** Never put the token in files, logs or commits. The environment's network proxy adds it to graph.facebook.com requests.
- Don't commit, push or open pull requests from a scheduled run.

## Stopping or pausing

The schedule is a scheduled task named **Solvexo daily social post**. Ask Claude to pause, resume or delete it, or to change the time.
