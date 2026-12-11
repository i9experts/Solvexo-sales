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
5. **Design** in the house style: soft peach background, heavy black headline with one word or the final full stop in orange, an orange pill, and a device mockup visual. Write `out/<date>.json`; every field is listed at the top of `render.js`.

   | Series | Layout | Format | Scene |
   |---|---|---|---|
   | Feature spotlight | `feature` (title, 3 feature rows, button) or `split` | square | `pos-counter`, `store-duo`, `laptop-duo` or `insights` |
   | Seller tip | `split` or `statement` | square | `dm-to-store` or `store-duo` |
   | Before and after | `stack` | portrait | `dm-to-store` (DMs to a store) or `order-flow` (link to order) |
   | Ask Solvexo | `question` (dark, 2–3 answer options) or `split` | portrait | — |
   | Jumu'ah | `quote` | portrait | — |
   | Start today | `stack` | portrait | `store-duo` or `order-flow` |
   | How it works | `carousel`: 3 slides via `slides` | square | `store-duo`, `pos-counter`, `insights` |
   | Karachi or local | `split` | square | `karachi` |

   - **Pill:** today's date as `DD MON` (e.g. "05 DEC"), or the series name for questions and quotes.
   - **Eyebrow:** a short theme line in capitals, e.g. "FROM DMs TO YOUR OWN STORE".
   - **Headline:** 2–4 short lines, at most about 14 characters per line. Use `\n` for line breaks and `*word*` to colour one word orange. Style it like "Your brand.\nYour own store." or "From store\nlink to *order*."
   - Use the same scene no more than twice a week; rotate through them.
   - Footer is "See how Solvexo works →" and "solvexo.store" unless the post needs another call to action.
   - Render with `node render.js out/<date>.json out/<date>.png`. A carousel writes `out/<date>-1.png`, `-2.png`, `-3.png`.
   - If it exits 3 (text off the canvas or the visual squeezed), shorten the headline and render again.
   - **Open every PNG and look at it** before publishing: nothing clipped or overlapping, the visual reads clearly, and the post looks as polished as the reference posts.

6. **Write the caption** to `out/<date>.txt`:
   - Write in the Page's own voice: **Roman Urdu** with simple English words, friendly and conversational, like the existing posts ("Apna online store… 7 din bilkul FREE, card ki zaroorat nahi"). An emoji or two is fine.
   - A hook line, 2–4 short lines, then a call to action ("7 din free trial shuru karein: solvexo.store" or "Free 30-minute demo ke liye message karein" or "Free demo ke liye WhatsApp karein: 0321-1167555" or "Call karein: 0321-1167666").
   - A blank line, then 1–2 lines in plain English for Gulf and English-speaking sellers.
   - Don't quote prices in rupees or dollars unless today's pricing page confirms them.
   - The link `https://www.solvexo.store/?utm_source=facebook&utm_medium=social&utm_campaign=daily_post`. The caption must contain `solvexo.store`.
   - 5–8 hashtags, always `#Solvexo`, chosen from: `#OnlineStore #POS #SmallBusiness #SmallBusinessPakistan #PakistaniBusiness #KarachiBusiness #SellOnline #EcommercePakistan #ShopOwners #InstagramSellers #InventoryManagement #DigitalPakistan`.
   - Under 2,000 characters in total.
7. **Publish** with `node publish.js post out/<date>.png out/<date>.txt`. For a carousel, list the slides with commas: `node publish.js post out/<date>-1.png,out/<date>-2.png,out/<date>-3.png out/<date>.txt`.
   - If publishing fails, run `node publish.js posted-today` before trying again: never create a duplicate post.
8. **Report** the post link, the headline and anything that went wrong.


## Store showcase posts (when ready)

Read `SELLER-SHOWCASE.md`. When a niche in `assets/niches.json` is ready (its hero photo and at least 4 product photos exist), use it on **Monday and Wednesday** in place of that day's series:

- Layout `stack`, format `portrait`, scene `storefront`, `niche` = the preset key, `pill` = the preset's `label`, eyebrow "STORES ON SOLVEXO", title = the preset's `headline`, cta "Build yours on Solvexo".
- Rotate niches so the same one isn't used twice in a row.
- Caption: speak to that niche's sellers ("Boutique chalate hain?"), say what their store gets (store link, COD, POS, one stock count), and add one line making clear it's an example store.
- A real seller from `assets/sellers.json` may replace a demo store only when the entry records their permission.

**Real store spotlight, every Thursday** (from now on, in place of "Ask Solvexo"): scene `realstore`, `seller` = a key from `assets/sellers.json` (take turns between sellers; run `node publish.js recent 14` to see who went last), `page` = one of that seller's `pages` (alternate them), pill "REAL STORE", eyebrow = the seller's niche or "MEET <STORE>", cta "Build yours on Solvexo". Alternate `page` week to week.
- Caption: introduce the store (from its `about`), name 2–3 of its real products with their real prices from `products` (read the seller's `notes` too), give its link, and invite sellers in the same niche to build theirs. Never claim the store's sales, orders or results.
- If the screenshots in `assets/photos/sellers/<key>/` are older than 60 days, say so in the report so they can be refreshed.

## Rules

- **Brand.** Peach background #FDF1EA, orange #E2704C, coral #F09B7C, near-black #141210. Font: Plus Jakarta Sans (embedded). Tagline: "Create. Sell. Manage. Grow." Tone: friendly, clear and practical, for shop owners and online sellers in Pakistan and the Gulf.
- **Honest claims only.** No invented numbers (users, sellers, sales, growth), no "best", "No. 1" or "cheapest", no guaranteed sales, and no named comparisons with Daraz, Shopify or others. No mobile POS app, custom domain, "AI analytics" or "24 hours".
- **Religious content.** Quote only Qur'an verses with Surah:Ayah and well-known authentic hadith with the collection and number. No fatwas, no sectarian topics.
- **Occasions.** For national days, keep it respectful and non-political.
- **People.** No photos of real people, children or customers, and no customer names or results without written permission.
- **Credentials.** Never put the token in files, logs or commits. The environment's network proxy adds it to graph.facebook.com requests.
- Don't commit, push or open pull requests from a scheduled run.

## Stopping or pausing

The schedule is a scheduled task named **Solvexo daily social post**. Ask Claude to pause, resume or delete it, or to change the time.
