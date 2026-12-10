# Store showcase posts

Store showcase posts show a niche store as it looks on Solvexo, so sellers can picture their own shop. There are two kinds.

## 1. Demo niche stores (from photo packs)

Presets are in `assets/niches.json`: clothing and abayas, beauty and cosmetics, grocery and bakery, and mobile accessories. Each preset uses a fictional store (for example "Noor Studio") with demo products and demo prices.

**Photos.** Each niche needs photos in `assets/photos/niches/<niche>/`:

- `hero.jpg`: a wide banner photo (landscape, at least 1200 px wide).
- `1.jpg` to `4.jpg` (up to `8.jpg`): single products on a clean background, square or portrait, at least 600 px.
- No brand logos, no faces of real people unless you have their consent, and no children.

A niche is **ready** when `hero.jpg` and at least four product photos exist. The renderer stops with an error if a photo is missing.

## 2. Real seller stores (with permission)

Only sellers listed in `assets/sellers.json` may appear, and only after they agree in writing (a WhatsApp reply is enough; keep the screenshot).

Message to send the seller:

> Assalam o alaikum [name]! Aap ka store [store link] bohat khoobsurat hai. Kya hum Solvexo ke Facebook page par aap ke store ko feature kar sakte hain? Hum aap ke store ka naam, link aur 4–5 product photos use karenge. Aap jab chahein, hum post hata denge. Shukriya! — Team Solvexo
>
> (English: May we feature your store on Solvexo's Facebook page, with your store name, link and 4–5 product photos? We'll remove it whenever you ask.)

For each seller, record in `assets/sellers.json`: store name, niche, store link, the products to show (photo, name, price as shown in their store), who gave permission, and the date. Put their photos in `assets/photos/sellers/<store>/`.

**Rules for seller posts.** Show only their real store name, link, products and prices. Never claim their sales, orders or results. Tag or name them only as they agreed. Remove the post the same day if they ask.
