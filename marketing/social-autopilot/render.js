#!/usr/bin/env node
// Renders Solvexo social posts in the brand's "peach studio" style: soft peach background, heavy black
// headlines with orange accents, and crisp device mockups (phone, browser, POS tablet, laptop) built in CSS.
//
// Usage: node render.js <spec.json> <out.png>
//   A carousel spec (with "slides") writes <out>-1.png, <out>-2.png ... and prints their paths.
//
// Spec fields (plain text; wrap words in *asterisks* to colour them orange):
//   format:   "portrait" 1080x1350 (default) | "square" 1080x1080 | "story" 1080x1920
//   layout:   "stack" (centred: headline over a visual) | "split" (text left, visual right)
//             "statement" (2-3 big lines) | "feature" (title, 3 feature rows, button, device)
//             "question" (dark card with answer options) | "quote" (Jumu'ah) | "carousel" (uses slides)
//   pill:     short label in the orange pill, e.g. "04 DEC" or "SELLER TIP"
//   eyebrow:  uppercase line between rules, e.g. "FROM DMs TO YOUR OWN STORE"
//   title:    the headline. Keep it to 2-4 short lines; "\n" forces a line break.
//   subtitle: optional supporting line
//   urdu:     optional short Urdu line (Nastaliq)
//   scene:    the visual: "store-duo" | "order-flow" | "dm-to-store" | "pos-counter" | "insights" | "laptop-duo" | "karachi"
//   storeName: shop name shown inside mockups (default "DEMO STORE")
//   features: [{ icon, text }] up to 3                        (feature)
//   button:   pill button text                                 (feature)
//   options:  ["Long queues", "Manual billing", ...] up to 3  (question)
//   lines:    ["Sell simply.", "Manage clearly.", ...]         (statement; a final "." turns orange)
//   quote, source                                              (quote)
//   cta:      footer line, default "See how Solvexo works"; ctaSub: default "solvexo.store"
//   slides:   [{ title, scene, pill }] for a carousel (2-5 square slides, numbered automatically)
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const [specFile, outFile] = process.argv.slice(2);
if (!specFile || !outFile) {
  console.error('Usage: node render.js <spec.json> <out.png>');
  process.exit(2);
}
const SPEC = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const A = (f) => path.join(__dirname, 'assets', f);
const ICONS = JSON.parse(fs.readFileSync(A('icons.json'), 'utf8'));
const cache = {};
const data = (f, type) => (cache[f] ||= `data:${type};base64,` + fs.readFileSync(A(f)).toString('base64'));
const photo = (n) => data(`photos/${n}.jpg`, 'image/jpeg');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// *word* -> orange; "\n" -> line break
// ﷺ is drawn from the Nastaliq font, which is very tall: shrink it to sit inside the line.
const saw = (s) => s.replace(/ﷺ/g, '<span style="font-family:Nastaliq;font-size:.42em;line-height:0;display:inline-block;vertical-align:.35em;margin:0 .08em">ﷺ</span>');
const rich = (s) => saw(esc(s).replace(/\*([^*]+)\*/g, '<span class="acc">$1</span>').replace(/\n/g, '<br>'));
const icon = (name, size, color, sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.store}</svg>`;

const C = { bg: '#FDF1EA', ink: '#141210', orange: '#E2704C', coral: '#F09B7C', peach: '#F8D8C9', soft: '#FBE6DB', muted: '#5A4E48', line: '#EFB79F', green: '#3DBE78', dark: '#171412' };
const SIZES = { portrait: [1080, 1350], square: [1080, 1080], story: [1080, 1920] };

// ---------- small building blocks ----------
const arrowUp = (size, color, op = 1) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="opacity:${op}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4"/><path d="M5 11l7-7 7 7"/></svg>`;
const arrowNE = (size, color, op = 1) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="opacity:${op}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18L18 6"/><path d="M8 6h10v10"/></svg>`;
const abs = (x, y, w, h, inner, extra = '') => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}">${inner}</div>`;
const blob = (x, y, w, h, r, color, extra = '') => abs(x, y, w, h, '', `border-radius:${r}px;background:${color};${extra}`);
const tileIcon = (x, y, s, name) => abs(x, y, s, s, icon(name, s * 0.5, '#FFF7F2', 2.2), `border-radius:${s * 0.24}px;background:${C.orange};display:flex;align-items:center;justify-content:center;box-shadow:0 14px 26px rgba(176,72,40,.28)`);
const bars = (widths, h = 14, color = '#E4DCD7', gap = 12) => `<div style="display:flex;flex-direction:column;gap:${gap}px">${widths.map((w) => `<div style="width:${w}%;height:${h}px;border-radius:${h}px;background:${color}"></div>`).join('')}</div>`;
const hamburger = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
const bagIco = (s) => icon('shopping-bag', s, C.ink, 1.8);
ICONS['shopping-bag'] ||= '<path d="M6 7h12l1 14H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>';
ICONS['check-circle'] ||= '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 10"/>';
ICONS['box'] ||= '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>';
ICONS['search'] ||= '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>';
ICONS['home'] ||= '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>';

// Phone mockup with a screen (inner HTML) sized w x h.
const phone = (x, y, w, h, screen, rot = 0) => {
  const bez = Math.round(w * 0.04);
  return abs(x, y, w, h, `
  <div style="position:absolute;inset:0;border-radius:${w * 0.17}px;background:linear-gradient(145deg,#3a3532,#0f0d0c 40%,#2b2725);box-shadow:0 40px 70px rgba(70,35,20,.30),0 10px 22px rgba(70,35,20,.18)"></div>
  <div style="position:absolute;inset:${bez}px;border-radius:${w * 0.14}px;background:#FFFCFA;overflow:hidden">${screen(w - 2 * bez, h - 2 * bez)}</div>
  <div style="position:absolute;left:50%;top:${bez + w * 0.035}px;width:${w * 0.3}px;height:${w * 0.085}px;margin-left:-${w * 0.15}px;border-radius:99px;background:#0f0d0c"></div>`, rot ? `transform:rotate(${rot}deg)` : '');
};
const storeHeader = (w, name, top) => `<div style="height:${w * 0.2}px;margin-top:${top}px;padding:0 ${w * 0.07}px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EFE6E1">
  ${hamburger(w * 0.085)}<p style="font-size:${w * 0.048}px;font-weight:700;letter-spacing:.14em;text-align:center;line-height:1.25;color:${C.ink}">${esc(name)}</p>${bagIco(w * 0.08)}</div>`;
const thumbs = (w, h) => `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:${w * 0.03}px;padding:${w * 0.05}px">${['thumb-bag', 'thumb-shirt', 'thumb-shoes'].map((t) => `<div style="height:${h}px;border-radius:${w * 0.04}px;background:#F4EEEA;overflow:hidden"><img src="${photo(t)}" style="width:100%;height:100%;object-fit:cover"></div>`).join('')}</div>`;
const S = {
  store: (name) => (w, h) => `${storeHeader(w, name, w * 0.15)}<div style="height:${h * 0.56}px;overflow:hidden"><img src="${photo('lifestyle')}" style="width:100%;height:100%;object-fit:cover"></div>${thumbs(w, w * 0.22)}`,
  order: (name) => (w, h) => `${storeHeader(w, name, w * 0.15)}
    <div style="display:flex;flex-direction:column;align-items:center;gap:${w * 0.04}px;padding-top:${w * 0.08}px">
      <div style="width:${w * 0.26}px;height:${w * 0.26}px;border-radius:50%;background:${C.green};display:flex;align-items:center;justify-content:center">${icon('check', w * 0.15, '#fff', 3)}</div>
      <p style="font-size:${w * 0.075}px;font-weight:800;color:${C.ink};letter-spacing:-.02em">Order confirmed</p>
      <div style="width:82%;height:${h * 0.32}px;border-radius:${w * 0.06}px;background:#F2EFEC;overflow:hidden;margin-top:${w * 0.02}px"><img src="${photo('tote')}" style="width:100%;height:100%;object-fit:cover"></div>
      <div style="width:82%;margin-top:${w * 0.03}px">${bars([100, 70], w * 0.035, '#E4DEDA', w * 0.03)}</div></div>`,
  product: () => (w, h) => `<div style="height:${w * 0.2}px;margin-top:${w * 0.13}px;padding:0 ${w * 0.07}px;display:flex;align-items:center;justify-content:space-between">${hamburger(w * 0.08)}${icon('shopping-cart', w * 0.08, C.ink, 1.8)}</div>
    <div style="margin:0 ${w * 0.06}px;height:${h * 0.5}px;border-radius:${w * 0.06}px;overflow:hidden;background:#F2ECE7"><img src="${photo('tote')}" style="width:100%;height:100%;object-fit:cover"></div>
    <div style="padding:${w * 0.07}px ${w * 0.08}px">${bars([62, 40], w * 0.04, '#D9D2CD', w * 0.035)}<div style="margin-top:${w * 0.08}px;height:${w * 0.13}px;border-radius:99px;background:${C.orange}"></div></div>`,
};
const browser = (x, y, w, h, name) => abs(x, y, w, h, `
  <div style="height:${w * 0.09}px;background:#F6F1EE;display:flex;align-items:center;gap:${w * 0.018}px;padding:0 ${w * 0.04}px">
    <span style="width:${w * 0.026}px;height:${w * 0.026}px;border-radius:50%;background:#F2665A"></span><span style="width:${w * 0.026}px;height:${w * 0.026}px;border-radius:50%;background:#F5BE4F"></span><span style="width:${w * 0.026}px;height:${w * 0.026}px;border-radius:50%;background:#5CC461"></span>
    <span style="flex:1;margin-left:${w * 0.03}px;height:${w * 0.035}px;border-radius:99px;background:#E7E0DB"></span></div>
  ${storeHeader(w, name, 0)}
  <div style="height:${h * 0.5}px;overflow:hidden"><img src="${photo('lifestyle')}" style="width:100%;height:100%;object-fit:cover;object-position:50% 40%"></div>
  ${thumbs(w, w * 0.17)}`, `border-radius:${w * 0.05}px;background:#FFFCFA;overflow:hidden;box-shadow:0 30px 60px rgba(70,35,20,.22)`);
const tablet = (x, y, w, h, inner) => abs(x, y, w, h + h * 0.18, `
  <div style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;border-radius:${w * 0.05}px;background:linear-gradient(145deg,#38322f,#121010);box-shadow:0 36px 60px rgba(70,35,20,.30);padding:${w * 0.028}px"><div style="width:100%;height:100%;border-radius:${w * 0.03}px;background:#FFFCFA;overflow:hidden;display:flex">${inner(w - w * 0.056, h - w * 0.056)}</div></div>
  <div style="position:absolute;left:${w * 0.42}px;top:${h - 4}px;width:${w * 0.16}px;height:${h * 0.13}px;background:linear-gradient(#2a2523,#151211)"></div>
  <div style="position:absolute;left:${w * 0.28}px;top:${h + h * 0.11}px;width:${w * 0.44}px;height:${h * 0.07}px;border-radius:${w * 0.02}px;background:linear-gradient(#2e2826,#121010);box-shadow:0 18px 30px rgba(70,35,20,.25)"></div>`);
const sidebar = (w, h) => `<div style="width:${w * 0.1}px;background:#221E1C;display:flex;flex-direction:column;align-items:center;gap:${h * 0.07}px;padding-top:${h * 0.06}px">
  <div style="width:${w * 0.055}px;height:${w * 0.055}px;border-radius:${w * 0.012}px;background:${C.orange}"></div>${['home', 'box', 'chart-column', 'users'].map((i) => icon(i, w * 0.04, '#CDBFB7', 2)).join('')}</div>`;
const posScreen = (w, h) => `${sidebar(w, h)}<div style="flex:1;padding:${h * 0.06}px ${w * 0.035}px;display:flex;flex-direction:column;gap:${h * 0.05}px">
  <div style="display:flex;gap:${w * 0.02}px;align-items:center"><div style="flex:1;height:${h * 0.09}px;border-radius:99px;background:#F1EBE7;display:flex;align-items:center;padding-left:${w * 0.02}px">${icon('search', h * 0.05, '#9C8F88')}</div>${bars([100], h * 0.03, '#E6DED9').replace('100%', w * 0.12 + 'px')}</div>
  <div style="flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:${w * 0.02}px">${['thumb-shirt', 'thumb-bag', 'thumb-shoes', 'thumb-bag', 'thumb-shirt', 'thumb-shoes'].map((t) => `<div style="border-radius:${w * 0.015}px;background:#F5F0EC;overflow:hidden;display:flex;flex-direction:column"><img src="${photo(t)}" style="width:100%;flex:1;min-height:0;object-fit:cover"><div style="padding:${h * 0.02}px">${bars([70], h * 0.02, '#DDD4CF')}</div></div>`).join('')}</div>
  <div style="align-self:flex-end;width:${w * 0.16}px;height:${h * 0.11}px;border-radius:${w * 0.015}px;background:${C.orange};display:flex;align-items:center;justify-content:center">${icon('shopping-cart', h * 0.06, '#fff', 2.2)}</div></div>`;
const insightsScreen = (w, h) => `${sidebar(w, h)}<div style="flex:1;padding:${h * 0.07}px ${w * 0.04}px;display:flex;flex-direction:column;gap:${h * 0.06}px">
  ${bars([40, 25], h * 0.035, '#E6DED9', h * 0.03)}
  <div style="flex:1;display:flex;gap:${w * 0.04}px;align-items:flex-end">
    <div style="flex:1.6;height:100%;display:flex;align-items:flex-end;gap:${w * 0.018}px;border-bottom:2px solid #EDE5E0">${[28, 38, 34, 50, 46, 62, 74, 88].map((v, i) => `<div style="flex:1;height:${v}%;border-radius:${w * 0.008}px ${w * 0.008}px 0 0;background:${i > 5 ? C.orange : C.coral}"></div>`).join('')}</div>
    <div style="flex:1;display:flex;align-items:center;justify-content:center;height:100%"><svg viewBox="0 0 42 42" width="${w * 0.22}" height="${w * 0.22}"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#F3E3DA" stroke-width="6"/><circle cx="21" cy="21" r="15.9" fill="none" stroke="${C.orange}" stroke-width="6" stroke-dasharray="68 32" stroke-dashoffset="25"/></svg></div></div></div>`;
const laptop = (x, y, w, h, name) => abs(x, y, w, h + h * 0.08, `
  <div style="position:absolute;left:${w * 0.08}px;top:0;width:${w * 0.84}px;height:${h}px;border-radius:${w * 0.025}px ${w * 0.025}px 0 0;background:#1d1a19;padding:${w * 0.018}px;box-shadow:0 30px 60px rgba(70,35,20,.28)">
    <div style="width:100%;height:100%;background:#FFFCFA;overflow:hidden;border-radius:${w * 0.008}px">
      <div style="height:${h * 0.11}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${w * 0.03}px"><div style="display:flex;gap:${w * 0.02}px;align-items:center"><div style="width:${h * 0.065}px;height:${h * 0.065}px;border-radius:${w * 0.006}px;background:${C.orange}"></div>${bars([100], h * 0.018, '#E6DED9').replace('100%', w * 0.18 + 'px')}</div><p style="font-size:${h * 0.04}px;font-weight:700;letter-spacing:.12em">${esc(name)}</p>${icon('shopping-cart', h * 0.05, C.ink, 1.8)}</div>
      <img src="${photo('shelf')}" style="width:100%;height:${h * 0.86}px;object-fit:cover"></div></div>
  <div style="position:absolute;left:0;top:${h}px;width:${w}px;height:${h * 0.05}px;border-radius:0 0 ${w * 0.03}px ${w * 0.03}px;background:linear-gradient(#e9e2de,#bdb3ad);box-shadow:0 20px 30px rgba(70,35,20,.22)"></div>`);
const bubble = (x, y, w, dark) => abs(x, y, w, w * 0.42, `<div style="position:absolute;inset:0;border-radius:${w * 0.16}px;background:${dark ? '#3A3431' : C.orange};box-shadow:0 16px 30px rgba(120,60,30,.22);padding:${w * 0.1}px ${w * 0.12}px;display:flex;flex-direction:column;justify-content:center;gap:${w * 0.06}px">${bars([92, 60], w * 0.06, dark ? '#B8AEA8' : '#FBD3C2', w * 0.06)}</div><div style="position:absolute;${dark ? 'left' : 'right'}:${w * 0.12}px;bottom:-${w * 0.06}px;width:${w * 0.14}px;height:${w * 0.14}px;background:${dark ? '#3A3431' : C.orange};transform:rotate(45deg)"></div>`);
const softSquare = (x, y, s, ic = 'ne') => abs(x, y, s, s, ic === 'ne' ? arrowNE(s * 0.5, '#FFFFFF', 0.85) : arrowUp(s * 0.5, '#FFFFFF', 0.85), `border-radius:${s * 0.24}px;background:linear-gradient(145deg,#F7C3AE,#F9D8CA);display:flex;align-items:center;justify-content:center`);
const podium = (x, y, w) => abs(x, y, w, w * 0.2, `<div style="position:absolute;left:0;top:${w * 0.05}px;width:100%;height:${w * 0.13}px;border-radius:0 0 50% 50% / 0 0 60% 60%;background:linear-gradient(90deg,#D4603E,#E07450 50%,#C9583A)"></div><div style="position:absolute;left:0;top:0;width:100%;height:${w * 0.11}px;border-radius:50%;background:linear-gradient(180deg,#F0906F,#E57A56)"></div>`, `filter:drop-shadow(0 26px 30px rgba(150,70,40,.25))`);

// ---------- niche storefronts (assets/niches.json) ----------
const NICHES = JSON.parse(fs.readFileSync(A('niches.json'), 'utf8'));
const img = (ph, pos, extra = '') => `<img src="${photo(ph)}" style="width:100%;height:100%;object-fit:cover;object-position:${pos || '50% 50%'};${extra}">`;
const storeLogo = (n, s) => `<div style="width:${s}px;height:${s}px;border-radius:50%;background:${C.ink};color:#FBF4EF;display:flex;align-items:center;justify-content:center;font-size:${s * 0.48}px;font-weight:800">${esc(n.store[0])}</div>`;
// Desktop store page inside a browser window.
const storeDesktop = (x, y, w, h, n) => abs(x, y, w, h, `
  <div style="height:${w * 0.05}px;background:#F3EEEA;display:flex;align-items:center;gap:${w * 0.012}px;padding:0 ${w * 0.025}px">
    ${['#F2665A', '#F5BE4F', '#5CC461'].map((c) => `<span style="width:${w * 0.016}px;height:${w * 0.016}px;border-radius:50%;background:${c}"></span>`).join('')}
    <span style="margin-left:${w * 0.03}px;flex:1;height:${w * 0.026}px;border-radius:99px;background:#fff;font-size:${w * 0.017}px;color:#8A7F79;display:flex;align-items:center;padding-left:${w * 0.015}px">${esc(n.store.toLowerCase().replace(/[^a-z]/g, ''))}.solvexo.store</span></div>
  <div style="height:${w * 0.075}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${w * 0.035}px;border-bottom:1px solid #EFE7E2">
    <div style="display:flex;align-items:center;gap:${w * 0.014}px">${storeLogo(n, w * 0.042)}<p style="font-size:${w * 0.024}px;font-weight:800;letter-spacing:.12em">${esc(n.store)}</p></div>
    <div style="display:flex;gap:${w * 0.03}px">${n.nav.map((t) => `<p style="font-size:${w * 0.019}px;font-weight:600;color:#3B322D">${esc(t)}</p>`).join('')}</div>
    <div style="display:flex;gap:${w * 0.02}px;align-items:center">${icon('search', w * 0.026, C.ink, 1.8)}${icon('shopping-cart', w * 0.028, C.ink, 1.8)}</div></div>
  <div style="position:relative;height:${h * 0.38}px;overflow:hidden">${img(n.hero.photo, n.hero.pos)}
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,14,10,.62),rgba(20,14,10,0) 65%)"></div>
    <div style="position:absolute;left:${w * 0.05}px;top:50%;transform:translateY(-50%);color:#fff">
      <p style="font-size:${w * 0.018}px;font-weight:700;letter-spacing:.18em;opacity:.85">NEW SEASON</p>
      <p style="font-size:${w * 0.052}px;font-weight:800;letter-spacing:-.03em;line-height:1.05;margin:${w * 0.01}px 0 ${w * 0.02}px">${esc(n.hero.title)}</p>
      <span style="display:inline-block;background:#fff;color:${C.ink};font-size:${w * 0.018}px;font-weight:700;padding:${w * 0.011}px ${w * 0.026}px;border-radius:99px">${esc(n.hero.cta)}</span></div></div>
  <div style="display:flex;gap:${w * 0.012}px;padding:${w * 0.022}px ${w * 0.035}px ${w * 0.012}px">${n.chips.map((c, i) => `<span style="font-size:${w * 0.016}px;font-weight:600;padding:${w * 0.007}px ${w * 0.018}px;border-radius:99px;${i ? 'background:#F4EFEB;color:#4A403B' : `background:${C.ink};color:#fff`}">${esc(c)}</span>`).join('')}</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:${w * 0.018}px;padding:${w * 0.012}px ${w * 0.035}px">${n.products.slice(0, 4).map((pr) => `<div>
    <div style="height:${h * 0.24}px;border-radius:${w * 0.012}px;overflow:hidden;background:#F4EFEB">${img(pr.photo, pr.pos)}</div>
    <p style="font-size:${w * 0.017}px;font-weight:700;margin-top:${w * 0.01}px;white-space:nowrap;overflow:hidden">${esc(pr.name)}</p>
    <p style="font-size:${w * 0.017}px;font-weight:600;color:${C.orange}">${esc(pr.price)}</p></div>`).join('')}</div>`,
  `border-radius:${w * 0.022}px;background:#FFFDFB;overflow:hidden;box-shadow:0 34px 70px rgba(70,35,20,.24),0 8px 20px rgba(70,35,20,.10)`);
// Mobile store screen for the phone mockup.
const storeMobile = (n) => (w, h) => `
  <div style="height:${w * 0.2}px;margin-top:${w * 0.14}px;padding:0 ${w * 0.06}px;display:flex;align-items:center;justify-content:space-between">${hamburger(w * 0.08)}<div style="display:flex;align-items:center;gap:${w * 0.03}px">${storeLogo(n, w * 0.1)}<p style="font-size:${w * 0.05}px;font-weight:800;letter-spacing:.1em">${esc(n.store)}</p></div>${icon('shopping-cart', w * 0.08, C.ink, 1.8)}</div>
  <div style="position:relative;margin:0 ${w * 0.05}px;height:${h * 0.3}px;border-radius:${w * 0.05}px;overflow:hidden">${img(n.hero.photo, n.hero.pos)}<div style="position:absolute;inset:0;background:linear-gradient(0deg,rgba(20,14,10,.6),rgba(20,14,10,0) 60%)"></div><p style="position:absolute;left:${w * 0.06}px;bottom:${w * 0.05}px;color:#fff;font-size:${w * 0.075}px;font-weight:800;letter-spacing:-.02em;line-height:1.05">${esc(n.hero.title)}</p></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:${w * 0.04}px;padding:${w * 0.05}px">${n.products.slice(0, 4).map((pr) => `<div><div style="height:${h * 0.17}px;border-radius:${w * 0.04}px;overflow:hidden;background:#F4EFEB">${img(pr.photo, pr.pos)}</div><p style="font-size:${w * 0.045}px;font-weight:700;margin-top:${w * 0.02}px;white-space:nowrap;overflow:hidden">${esc(pr.name)}</p><p style="font-size:${w * 0.045}px;font-weight:700;color:${C.orange}">${esc(pr.price)}</p></div>`).join('')}</div>`;
const badge = (x, y, ic, text, sub) => abs(x, y, 'auto', 'auto', `<div style="width:max-content;display:flex;align-items:center;gap:16px;background:#FFFDFB;border-radius:22px;padding:16px 24px 16px 16px;box-shadow:0 20px 40px rgba(90,45,25,.20);white-space:nowrap">
  <div style="flex:0 0 auto;width:56px;height:56px;border-radius:16px;background:${ic === 'check' ? C.green : C.orange};display:flex;align-items:center;justify-content:center">${icon(ic, 30, '#fff', 2.4)}</div>
  <div><p style="font-size:24px;font-weight:800;letter-spacing:-.01em">${esc(text)}</p>${sub ? `<p style="font-size:19px;font-weight:600;color:${C.muted}">${esc(sub)}</p>` : ''}</div></div>`);

// Scenes are drawn on a 900 x 760 board and scaled to fit the space the layout gives them.
const SCENES = {
  'store-duo': (n) => [
    blob(470, 20, 400, 420, 110, `linear-gradient(160deg,${C.coral},${C.orange})`) + abs(720, 60, 120, 120, arrowUp(110, '#FFFFFF', 0.45)),
    blob(30, 260, 300, 380, 130, `linear-gradient(160deg,${C.coral},${C.orange})`),
    abs(60, 600, 90, 90, arrowUp(80, C.coral, 0.6)),
    phone(140, 30, 360, 720, S.store(n)),
    browser(470, 230, 380, 470, n),
  ].join(''),
  'order-flow': (n) => [
    blob(40, 170, 380, 540, 190, `linear-gradient(160deg,${C.coral},${C.orange})`) + abs(90, 260, 110, 110, arrowNE(100, '#FFFFFF', 0.4)),
    blob(330, 560, 540, 170, 85, `linear-gradient(90deg,#F6B9A1,#FAD9CB)`) + abs(760, 590, 100, 100, arrowNE(90, '#FFFFFF', 0.7)),
    phone(260, 10, 370, 730, S.order(n)),
    tileIcon(690, 70, 140, 'link'), abs(742, 222, 36, 36, `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="${C.orange}" stroke-width="2.6" stroke-linecap="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg>`),
    tileIcon(690, 270, 140, 'shopping-bag'), abs(742, 422, 36, 36, `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="${C.orange}" stroke-width="2.6" stroke-linecap="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg>`),
    tileIcon(690, 470, 140, 'check-circle'),
  ].join(''),
  'dm-to-store': () => [
    softSquare(740, 20, 140), softSquare(20, 520, 120),
    bubble(40, 130, 230, false), bubble(10, 250, 210, true), bubble(50, 370, 190, false),
    abs(250, 40, 330, 130, `<svg width="330" height="130" viewBox="0 0 330 130" fill="none"><path d="M10 120 C 90 20, 220 10, 300 60" stroke="${C.orange}" stroke-width="9" stroke-linecap="round"/><path d="M262 30 L305 62 L258 88" stroke="${C.orange}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
    podium(150, 600, 700),
    abs(250, 300, 260, 340, `<img src="${photo('tote')}" style="width:100%;height:100%;object-fit:cover;border-radius:28px">`, 'box-shadow:0 30px 50px rgba(90,45,25,.22);border-radius:28px;transform:rotate(-3deg)'),
    phone(560, 150, 260, 500, S.product()),
  ].join(''),
  'pos-counter': (n) => [
    blob(560, 360, 330, 380, 120, `linear-gradient(160deg,${C.coral},${C.orange})`) + abs(780, 400, 90, 90, arrowUp(80, '#FFFFFF', 0.5)),
    tablet(150, 60, 640, 470, posScreen),
    abs(30, 420, 280, 250, `<div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:30px 24px"><div style="width:70px;height:70px;border-radius:50%;background:${C.green};display:flex;align-items:center;justify-content:center">${icon('check', 40, '#fff', 3)}</div><p style="font-size:28px;font-weight:800;letter-spacing:-.02em;white-space:nowrap">Sale complete</p><div style="width:100%">${bars([100, 80, 60], 12, '#E7DFDA', 12)}</div></div>`, 'border-radius:30px;background:#FFFCFA;box-shadow:0 30px 50px rgba(90,45,25,.20);transform:rotate(-4deg)'),
  ].join(''),
  insights: () => [
    blob(30, 380, 330, 360, 120, `linear-gradient(160deg,${C.coral},${C.orange})`) + abs(70, 420, 90, 90, arrowUp(80, '#FFFFFF', 0.5)),
    tablet(170, 50, 640, 470, insightsScreen),
    abs(610, 470, 260, 230, `<div style="padding:26px 24px;display:flex;flex-direction:column;gap:16px"><p style="font-size:26px;font-weight:800">Best sellers</p>${['thumb-bag', 'thumb-shoes', 'thumb-shirt'].map((t, i) => `<div style="display:flex;gap:14px;align-items:center"><img src="${photo(t)}" style="width:44px;height:38px;border-radius:8px;object-fit:cover"><div style="flex:1">${bars([90 - i * 18], 11, i ? '#E7DFDA' : C.coral)}</div></div>`).join('')}</div>`, 'border-radius:28px;background:#FFFCFA;box-shadow:0 30px 50px rgba(90,45,25,.20)'),
  ].join(''),
  'laptop-duo': (n) => [
    blob(80, 520, 760, 200, 100, `linear-gradient(90deg,#F6B9A1,#FAD9CB)`),
    laptop(30, 120, 720, 440, n),
    phone(660, 230, 200, 400, S.store(n)),
  ].join(''),
  storefront: (nm, spec) => {
    const n = NICHES[spec.niche] || Object.values(NICHES)[0];
    return [
      blob(560, 470, 340, 270, 110, `linear-gradient(160deg,${C.coral},${C.orange})`),
      storeDesktop(0, 70, 700, 520, n),
      phone(640, 170, 250, 520, storeMobile(n)),
      badge(20, 620, 'check', 'New order', 'Cash on Delivery'),
      badge(420, 10, 'link', `${n.store.toLowerCase().replace(/[^a-z]/g, '')}.solvexo.store`, ''),
    ].join('');
  },
  realstore: (nm, spec) => {
    const sel = (JSON.parse(fs.readFileSync(A('sellers.json'), 'utf8')).sellers || []).find((x) => x.key === spec.seller);
    if (!sel) throw new Error(`Seller "${spec.seller}" is not in assets/sellers.json (permission is required).`);
    const page = spec.page || Object.keys(sel.pages || { books: 1 })[0];
    const pg = (sel.pages && sel.pages[page]) || { desktop: `${page}-desktop`, mobile: `${page}-mobile` };
    const shot = (f) => `<img src="${photo(`sellers/${sel.key}/${f}`)}" style="width:100%;height:100%;object-fit:cover;object-position:50% 0">`;
    return [
      blob(560, 430, 340, 300, 110, `linear-gradient(160deg,${C.coral},${C.orange})`),
      abs(0, 60, 720, 486, `<div style="height:36px;background:#F3EEEA;display:flex;align-items:center;gap:9px;padding:0 16px">${['#F2665A', '#F5BE4F', '#5CC461'].map((c) => `<span style="width:11px;height:11px;border-radius:50%;background:${c}"></span>`).join('')}<span style="margin-left:18px;flex:1;height:20px;border-radius:99px;background:#fff;font-size:13px;color:#8A7F79;display:flex;align-items:center;padding-left:12px">${esc(sel.domain)}</span></div><div style="height:450px">${shot(pg.desktop)}</div>`, 'border-radius:16px;background:#FFFDFB;overflow:hidden;box-shadow:0 34px 70px rgba(70,35,20,.24),0 8px 20px rgba(70,35,20,.10)'),
      phone(640, 170, 250, 530, () => `<div style="width:100%;height:100%;padding-top:26px">${shot(pg.mobile)}</div>`),
      badge(30, 600, 'check', 'Live store', 'Powered by Solvexo'),
      badge(360, 0, 'link', sel.domain, ''),
    ].join('');
  },
  karachi: () => abs(0, 0, 900, 760, `<img src="${photo('karachi-shops')}" style="width:100%;height:100%;object-fit:cover;-webkit-mask-image:radial-gradient(ellipse 72% 70% at 55% 52%,#000 62%,transparent 100%)">`),
};

// ---------- page layouts ----------
function page(spec, w, h, slideNo, slideCount) {
  const fmt = spec.format || 'portrait';
  const layout = spec.layout || 'stack';
  const name = spec.storeName || 'DEMO STORE';
  const scene = SCENES[spec.scene] ? SCENES[spec.scene](name, spec) : '';
  const logo = (hgt, light) => `<img class="logo" src="${data(light ? 'logo-light.png' : 'logo-dark.png', 'image/png')}" style="height:${hgt}px" alt="Solvexo">`;
  const pill = spec.pill ? `<p class="pill">${esc(spec.pill)}</p>` : '';
  const eyebrow = spec.eyebrow ? `<div class="eyebrow"><span></span><p>${esc(spec.eyebrow)}</p><span></span></div>` : '';
  const footer = (align) => `<div class="cta ${align}"><p class="c1">${esc(spec.cta || 'See how Solvexo works')} <svg width="54" height="34" viewBox="0 0 54 34" fill="none" stroke="${C.orange}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h44M34 4l14 13-14 13"/></svg></p><p class="c2">${esc(spec.ctaSub || 'solvexo.store')}</p></div>`;
  const urdu = spec.urdu ? `<p class="urdu" dir="rtl" lang="ur">${esc(spec.urdu)}</p>` : '';
  const sub = spec.subtitle ? `<p class="sub">${rich(spec.subtitle)}</p>` : '';
  const sceneBox = (cls = '') => (scene ? `<div class="scenebox ${cls}"><div class="scene">${scene}</div></div>` : '<div class="scenebox"></div>');
  const T = (spec.title || '').replace(/\*/g, '');
  const longest = Math.max(...T.split('\n').map((l) => l.length), 1);
  let body = '';
  if (layout === 'stack') {
    const size = Math.min(['storefront', 'realstore'].includes(spec.scene) ? 100 : fmt === 'story' ? 132 : 124, Math.floor(1700 / Math.max(longest, 9)));
    body = `<div class="col center" style="padding:${fmt === 'square' ? 60 : 72}px 70px 64px">
      ${logo(fmt === 'square' ? 96 : 118)}
      <div class="gap16"></div>${pill}${eyebrow}
      <h1 style="font-size:${size}px;text-align:center">${rich(spec.title)}</h1>${sub}${urdu}
      ${sceneBox()}${footer('center')}</div>`;
  } else if (layout === 'split') {
    const size = Math.min(124, Math.floor(500 / (Math.max(longest, 6) * 0.56)));
    body = `<div class="col" style="position:absolute;left:66px;top:0;bottom:0;width:500px;padding:${fmt === 'story' ? 140 : 100}px 0 90px;z-index:2">
      ${logo(112)}<div class="gap24"></div>${pill ? `<div class="row">${pill}<span class="rule"></span></div>` : ''}${spec.eyebrow ? `<div class="eyebrow left"><span></span><p>${esc(spec.eyebrow)}</p><span></span></div>` : ''}
      <h1 style="font-size:${size}px">${rich(spec.title)}</h1>${sub}${urdu}<div class="flex1"></div>${footer('left')}</div>
      <div style="position:absolute;right:6px;top:${fmt === 'story' ? 520 : h * 0.13}px;width:${w - 540}px;height:${fmt === 'story' ? 900 : h * 0.8}px">${sceneBox('fill')}</div>`;
  } else if (layout === 'statement') {
    const lines = spec.lines || [spec.title];
    const L = Math.max(...lines.map((l) => l.length));
    const size = Math.min(150, Math.floor(1500 / Math.max(L, 8)));
    body = `${blob(w - 300, -60, 380, 380, 110, `linear-gradient(160deg,${C.peach},${C.soft})`)}${abs(w - 190, 60, 120, 120, arrowUp(110, '#FFFFFF', 0.9))}
      ${blob(w - 260, h - 330, 330, 260, 90, `linear-gradient(160deg,${C.coral},${C.orange})`)}${blob(w - 430, h - 170, 280, 230, 80, C.peach)}
      <div class="col" style="position:absolute;left:84px;right:240px;top:0;bottom:0;padding:110px 0 100px;justify-content:center;gap:10px">${pill}${eyebrow ? `<div class="eyebrow left"><span></span><p>${esc(spec.eyebrow)}</p><span></span></div>` : ''}
      ${lines.map((l) => `<h1 style="font-size:${size}px">${rich(l.replace(/\.$/, ''))}${/\.$/.test(l) ? '<span class="acc">.</span>' : ''}</h1>`).join('')}${sub}${urdu}
      <div class="gap24"></div>${logo(104)}</div>`;
  } else if (layout === 'feature') {
    const size = Math.min(100, Math.floor(500 / (Math.max(longest, 6) * 0.56)));
    body = `<div class="col" style="position:absolute;left:70px;top:0;bottom:0;width:500px;padding:90px 0 90px;z-index:2">
      ${logo(104)}<div class="gap40"></div>${pill}<h1 style="font-size:${size}px">${rich(spec.title)}</h1>${sub}<div class="gap24"></div>
      <div class="feats">${(spec.features || []).slice(0, 3).map((f) => `<div class="feat"><span>${icon(f.icon || 'check', 38, C.orange, 2)}</span><p>${esc(f.text)}</p></div>`).join('')}</div>
      ${spec.button ? `<p class="btn">${esc(spec.button)} <svg width="40" height="26" viewBox="0 0 54 34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h44M34 4l14 13-14 13"/></svg></p>` : ''}
      <div class="flex1"></div><p class="c2">${esc(spec.ctaSub || 'solvexo.store')}</p></div>
      <div style="position:absolute;right:0;top:${h * 0.15}px;width:${w - 545}px;height:${h * 0.72}px">${sceneBox('fill')}</div>`;
  } else if (layout === 'question') {
    const size = T.length > 40 ? 92 : 108;
    body = `${blob(w - 420, h - 360, 520, 460, 140, `linear-gradient(160deg,${C.coral},${C.orange})`)}${abs(w - 230, h - 300, 140, 140, arrowUp(130, '#FFFFFF', 0.55))}
      <div class="col" style="position:absolute;inset:0;padding:96px 84px;gap:30px">${logo(108, true)}<div class="gap24"></div>${pill}
      <h1 style="font-size:${size}px;color:#FBF4EF;max-width:880px">${rich(spec.title)}</h1>${sub}
      <div class="opts">${(spec.options || []).slice(0, 3).map((o) => `<div class="opt"><span></span><p>${esc(o)}</p></div>`).join('')}</div>
      <div class="flex1"></div><p class="c2" style="color:#F3C7B5">${esc(spec.ctaSub || 'solvexo.store')}</p></div>`;
  } else if (layout === 'quote') {
    const q = spec.quote || '';
    const size = q.length > 130 ? 54 : q.length > 90 ? 62 : 74;
    body = `${blob(-120, -120, 420, 420, 140, C.peach)}${blob(w - 260, h - 300, 380, 380, 140, `linear-gradient(160deg,${C.coral},${C.orange})`)}
      <div class="col center" style="position:absolute;inset:0;padding:110px 100px;justify-content:center;gap:34px">
      <svg width="120" height="120" viewBox="0 0 120 120"><g fill="none" stroke="${C.orange}" stroke-width="5"><rect x="30" y="30" width="60" height="60" rx="6"/><rect x="30" y="30" width="60" height="60" rx="6" transform="rotate(45 60 60)"/><circle cx="60" cy="60" r="11"/></g></svg>
      ${pill}<p class="quote" style="font-size:${size}px">“${saw(esc(q))}”</p><p class="source">${esc(spec.source || '')}</p>${urdu}<div class="gap24"></div>${logo(92)}</div>`;
  } else if (layout === 'slide') {
    body = `<div class="col" style="position:absolute;inset:0;padding:84px 80px 70px">
      <div class="row" style="gap:28px;align-items:flex-start"><p class="num">${String(slideNo).padStart(2, '0')}</p><h1 style="font-size:${Math.min(96, Math.floor(1000 / Math.max(longest, 8)))}px">${rich(spec.title)}</h1></div>
      ${sceneBox()}<div class="row" style="justify-content:space-between;align-items:center">${logo(78)}<p class="c2">${slideNo < slideCount ? 'Swipe →' : esc(spec.ctaSub || 'solvexo.store')}</p></div></div>`;
  }
  const dark = layout === 'question';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${[500, 600, 700, 800].map((wt) => `@font-face{font-family:'Jakarta';src:url(${data(`plus-jakarta-sans-latin-${wt}-normal.woff2`, 'font/woff2')}) format('woff2');font-weight:${wt}}`).join('')}
@font-face{font-family:'Nastaliq';src:url(${data('noto-nastaliq-urdu-arabic-700-normal.woff2', 'font/woff2')}) format('woff2');font-weight:700}
*{box-sizing:border-box;margin:0}
body{width:${w}px;height:${h}px;overflow:hidden;font-family:'Jakarta','Nastaliq',Arial,sans-serif;color:${C.ink};background:${dark ? C.dark : C.bg}}
.page{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${dark ? `radial-gradient(ellipse at 20% 0%,#2a2320,${C.dark} 60%)` : `radial-gradient(ellipse at 70% 20%,#FFF7F2,${C.bg} 55%,#FBE9DF)`}}
.col{display:flex;flex-direction:column;height:100%}
.col.center{align-items:center;text-align:center}
.row{display:flex;align-items:center;gap:22px}
.flex1{flex:1}.gap16{height:16px}.gap24{height:24px;flex:0 0 auto}.gap40{height:40px;flex:0 0 auto}
.logo{display:block;flex:0 0 auto;width:auto;align-self:${layout === 'stack' || layout === 'quote' ? 'center' : 'flex-start'}}
.pill{display:inline-block;line-height:1.25;align-self:${layout === 'stack' || layout === 'quote' ? 'center' : 'flex-start'};background:linear-gradient(180deg,#E8805C,${C.orange});color:#FFF4EE;font-size:40px;font-weight:800;letter-spacing:.02em;padding:10px 40px;border-radius:999px;margin-bottom:22px;flex:0 0 auto}
.rule{width:220px;height:3px;background:${C.line};margin-bottom:22px}
.eyebrow{display:flex;align-items:center;gap:22px;margin-bottom:22px;flex:0 0 auto}
.eyebrow span{width:70px;height:3px;background:${C.orange}}
.eyebrow.left span:first-child{display:none}
.eyebrow p{font-size:30px;font-weight:700;letter-spacing:.09em;color:#2A221E}
h1{font-weight:800;line-height:1.0;letter-spacing:-.045em;color:${C.ink};flex:0 0 auto}
.acc{color:${C.orange}}
.sub{font-size:34px;line-height:1.35;font-weight:500;color:${dark ? '#D9CBC3' : C.muted};margin-top:20px;flex:0 0 auto}
.urdu{font-family:'Nastaliq',serif;font-size:38px;line-height:1.9;color:${dark ? '#D9CBC3' : C.muted};margin-top:8px;flex:0 0 auto}
.scenebox{flex:1;min-height:0;width:100%;position:relative;margin:18px 0}
.scenebox.fill{height:100%;margin:0}
.scene{position:absolute;left:50%;top:50%;width:900px;height:760px}
.cta{flex:0 0 auto}
.cta.left{text-align:left}
.c1{white-space:nowrap;font-size:${layout === 'stack' ? 46 : 40}px;font-weight:800;letter-spacing:-.03em;display:flex;align-items:center;gap:16px;justify-content:${layout === 'stack' ? 'center' : 'flex-start'}}
.c2{font-size:38px;font-weight:500;letter-spacing:.01em;color:#231C19}
.feats{display:flex;flex-direction:column;gap:22px}
.feat{display:flex;align-items:center;gap:22px}
.feat span{width:76px;height:76px;border-radius:20px;background:${C.soft};display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.feat p{font-size:36px;font-weight:600}
.btn{margin-top:36px;align-self:flex-start;display:flex;align-items:center;gap:16px;background:linear-gradient(180deg,#E8805C,${C.orange});color:#fff;font-size:34px;font-weight:700;padding:20px 40px;border-radius:999px;box-shadow:0 14px 28px rgba(200,90,55,.3)}
.opts{display:flex;flex-direction:column;gap:22px;margin-top:20px}
.opt{display:flex;align-items:center;gap:26px;background:#FBF4EF;border-radius:28px;padding:26px 34px;width:640px}
.opt span{width:44px;height:44px;border-radius:50%;border:4px solid ${C.ink};flex:0 0 auto}
.opt p{font-size:40px;font-weight:700}
.quote{font-weight:800;line-height:1.18;letter-spacing:-.03em}
.source{font-size:36px;font-weight:700;color:${C.orange}}
.num{width:110px;height:110px;border-radius:50%;background:${C.orange};color:#FFF4EE;font-size:46px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
</style></head><body><div class="page">${body}</div>
<script>
document.querySelectorAll('.scenebox').forEach(b=>{const s=b.querySelector('.scene');if(!s)return;const k=Math.min(b.clientWidth/900,b.clientHeight/760);s.style.transform='translate(-50%,-50%) scale('+k+')';b.dataset.k=k;});
</script></body></html>`;
}

async function shoot(browser, spec, out, slideNo, slideCount) {
  const [w, h] = SIZES[spec.format] || SIZES.portrait;
  const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await pg.setContent(page(spec, w, h, slideNo, slideCount), { waitUntil: 'load', timeout: 60000 });
  await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate(() => document.querySelectorAll('.scenebox').forEach((b) => { const s = b.querySelector('.scene'); if (!s) return; const k = Math.min(b.clientWidth / 900, b.clientHeight / 760); s.style.transform = `translate(-50%,-50%) scale(${k})`; b.dataset.k = k; }));
  // Problems: text running off the canvas, or the visual squeezed too small to read.
  const issues = await pg.evaluate(([W, H]) => {
    const out = [];
    document.querySelectorAll('h1,.sub,.urdu,.cta,.c2,.pill,.eyebrow,.opt,.feat,.quote').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > H - 20 || r.right > W - 10 || r.top < 10) out.push(`${el.className || el.tagName} is off the canvas`);
    });
    document.querySelectorAll('.scenebox').forEach((b) => { if (b.querySelector('.scene') && Number(b.dataset.k) < 0.42) out.push('the visual is squeezed: shorten the headline'); });
    return out;
  }, [w, h]);
  await pg.screenshot({ path: out, type: 'png' });
  await pg.close();
  return issues;
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  if (SPEC.slides) {
    const n = SPEC.slides.length;
    for (let i = 0; i < n; i++) {
      const s = { format: 'square', layout: 'slide', ...SPEC, ...SPEC.slides[i] };
      delete s.slides;
      const out = outFile.replace(/\.png$/, `-${i + 1}.png`);
      results.push({ out, issues: await shoot(browser, s, out, i + 1, n) });
    }
  } else results.push({ out: outFile, issues: await shoot(browser, SPEC, outFile, 1, 1) });
  await browser.close();
  const overflow = results.some((r) => r.issues.length);
  console.log(JSON.stringify({ ok: true, files: results.map((r) => r.out), overflow, issues: results.flatMap((r) => r.issues) }));
  if (overflow) process.exitCode = 3;
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
