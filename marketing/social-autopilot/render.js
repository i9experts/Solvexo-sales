#!/usr/bin/env node
// Renders one Solvexo social post (1080x1350 PNG, Facebook/Instagram portrait) from a JSON spec.
// Usage: node render.js <spec.json> <out.png>
//
// Spec fields (plain text only, no HTML):
//   layout:   "hero" | "list" | "compare" | "offer" | "quote"
//   theme:    "ink" (dark) | "sand" (light) | "terra" (brand orange)      default: ink
//   eyebrow:  small label above the title, e.g. "Seller tip"
//   title:    the main line (keep under ~55 characters)
//   subtitle: one supporting sentence                                   (hero, list, offer)
//   urdu:     optional short Urdu line shown under the subtitle         (hero, offer, quote)
//   icon:     a name from assets/icons.json                             (hero, list, offer)
//   chip:     small pill text                                           (hero)
//   bullets:  up to 4 short lines (about 40 characters each)            (list, offer)
//   before / after: up to 3 short lines each, with optional beforeLabel / afterLabel   (compare)
//   big:      the large statement, e.g. "7 days free"                   (offer)
//   quote / source:  quotation text and its reference                   (quote)
//   cta:      footer button text, default "solvexo.store"
// Fonts and logos are embedded from assets/, so no network access is needed.
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const [specFile, outFile] = process.argv.slice(2);
if (!specFile || !outFile) {
  console.error('Usage: node render.js <spec.json> <out.png>');
  process.exit(2);
}
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
const A = (f) => path.join(__dirname, 'assets', f);
const ICONS = JSON.parse(fs.readFileSync(A('icons.json'), 'utf8'));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const b64 = (f, type) => `data:${type};base64,` + fs.readFileSync(A(f)).toString('base64');
const font = (fam, f, w) => `@font-face{font-family:'${fam}';src:url(${b64(f, 'font/woff2')}) format('woff2');font-weight:${w}}`;

const THEMES = {
  ink: { bg: '#1F1A17', ink: '#FBF7F4', soft: '#E3D3C8', accent: '#F59373', card: '#2E2622', line: '#D97757', logo: 'logo-light.png', ctaBg: '#D97757', ctaInk: '#1F1A17' },
  sand: { bg: '#FBF7F4', ink: '#1F1A17', soft: '#5E534D', accent: '#A9502F', card: '#F4E9E2', line: '#F59373', logo: 'logo-dark.png', ctaBg: '#1F1A17', ctaInk: '#FBF7F4' },
  terra: { bg: '#D97757', ink: '#1F1A17', soft: '#2B211C', accent: '#1F1A17', card: '#E89A7E', line: '#F59373', logo: 'logo-dark.png', ctaBg: '#1F1A17', ctaInk: '#FBF7F4' },
};
const t = THEMES[spec.theme] || THEMES.ink;
const layout = spec.layout || 'hero';
const icon = (name, size, color) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS['store']}</svg>`;
const check = (bg, fg) => `<svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="${bg}"/><path d="M13 22.5l6 6L31 16" fill="none" stroke="${fg}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const cross = (bg, fg) => `<svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="22" fill="${bg}"/><path d="M15 15l14 14M29 15L15 29" fill="none" stroke="${fg}" stroke-width="4" stroke-linecap="round"/></svg>`;
const urdu = spec.urdu ? `<p class="urdu" dir="rtl" lang="ur">${esc(spec.urdu)}</p>` : '';
const titleSize = (s, big, mid, small) => ((s || '').length > 44 ? small : (s || '').length > 28 ? mid : big);

let body = '';
if (layout === 'hero') {
  body = `
  <div class="iconwrap">${icon(spec.icon, 150, t.accent)}</div>
  ${spec.eyebrow ? `<p class="eyebrow">${esc(spec.eyebrow)}</p>` : ''}
  <h1 style="font-size:${titleSize(spec.title, 92, 80, 66)}px">${esc(spec.title)}</h1>
  ${spec.subtitle ? `<p class="sub">${esc(spec.subtitle)}</p>` : ''}
  ${urdu}
  ${spec.chip ? `<p class="chip">${esc(spec.chip)}</p>` : ''}`;
} else if (layout === 'list') {
  body = `
  <div class="row">${spec.icon ? `<div class="iconsm">${icon(spec.icon, 66, t.accent)}</div>` : ''}${spec.eyebrow ? `<p class="eyebrow">${esc(spec.eyebrow)}</p>` : ''}</div>
  <h1 class="left" style="font-size:${titleSize(spec.title, 80, 70, 60)}px">${esc(spec.title)}</h1>
  ${spec.subtitle ? `<p class="sub left">${esc(spec.subtitle)}</p>` : ''}
  <div class="list">${(spec.bullets || []).slice(0, 4).map((b, i) => `<div class="li"><span class="n">${i + 1}</span><p>${esc(b)}</p></div>`).join('')}</div>`;
} else if (layout === 'compare') {
  const col = (label, lines, good) => `<div class="col ${good ? 'good' : ''}"><p class="clabel">${esc(label)}</p>${(lines || []).slice(0, 3).map((l) => `<div class="cl">${good ? check(t.accent, t.bg) : cross(t.card === '#F4E9E2' ? '#E6D5CB' : '#4A3E37', t.soft)}<p>${esc(l)}</p></div>`).join('')}</div>`;
  body = `
  ${spec.eyebrow ? `<p class="eyebrow">${esc(spec.eyebrow)}</p>` : ''}
  <h1 style="font-size:${titleSize(spec.title, 80, 70, 60)}px">${esc(spec.title)}</h1>
  <div class="cmp">${col(spec.beforeLabel || 'The old way', spec.before, false)}${col(spec.afterLabel || 'With Solvexo', spec.after, true)}</div>`;
} else if (layout === 'offer') {
  body = `
  ${spec.eyebrow ? `<p class="eyebrow">${esc(spec.eyebrow)}</p>` : ''}
  <p class="big">${esc(spec.big || spec.title)}</p>
  ${spec.big && spec.title ? `<h1 style="font-size:${titleSize(spec.title, 64, 58, 52)}px">${esc(spec.title)}</h1>` : ''}
  ${spec.subtitle ? `<p class="sub">${esc(spec.subtitle)}</p>` : ''}
  ${urdu}
  ${(spec.bullets || []).length ? `<div class="checks">${spec.bullets.slice(0, 4).map((b) => `<div class="ck">${check(t.accent, t.bg)}<p>${esc(b)}</p></div>`).join('')}</div>` : ''}`;
} else if (layout === 'quote') {
  const star = `<svg width="130" height="130" viewBox="0 0 120 120"><g fill="none" stroke="${t.accent}" stroke-width="5"><rect x="30" y="30" width="60" height="60"/><rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)"/><circle cx="60" cy="60" r="12"/></g></svg>`;
  body = `
  <div>${star}</div>
  ${spec.eyebrow ? `<p class="eyebrow">${esc(spec.eyebrow)}</p>` : ''}
  <p class="quote" style="font-size:${(spec.quote || '').length > 110 ? 54 : (spec.quote || '').length > 70 ? 64 : 76}px">“${esc(spec.quote)}”</p>
  ${spec.source ? `<p class="source">${esc(spec.source)}</p>` : ''}
  ${urdu}`;
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${font('Poppins', 'poppins-latin-400-normal.woff2', 400)}${font('Poppins', 'poppins-latin-600-normal.woff2', 600)}
${font('Poppins', 'poppins-latin-700-normal.woff2', 700)}${font('Poppins', 'poppins-latin-800-normal.woff2', 800)}
${font('Nastaliq', 'noto-nastaliq-urdu-arabic-700-normal.woff2', 700)}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;background:${t.bg};color:${t.ink};font-family:'Poppins',Arial,sans-serif;overflow:hidden}
.page{position:relative;width:1080px;height:1350px;padding:96px 88px 230px;display:flex;flex-direction:column;justify-content:center;align-items:${layout === 'list' ? 'stretch' : 'center'};text-align:${layout === 'list' ? 'left' : 'center'};gap:36px}
.deco{position:absolute;right:-170px;top:-170px;width:480px;height:480px;border-radius:120px;background:${t.line};opacity:${spec.theme === 'terra' ? 0.5 : 0.9};transform:rotate(18deg)}
.deco2{position:absolute;left:-70px;bottom:200px;width:170px;height:170px;border-radius:44px;background:${t.line};opacity:.35;transform:rotate(-12deg)}
.iconwrap{width:230px;height:230px;border-radius:60px;background:${t.card};display:flex;align-items:center;justify-content:center}
.iconsm{width:108px;height:108px;border-radius:28px;background:${t.card};display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.row{display:flex;align-items:center;gap:28px}
.eyebrow{font-size:30px;font-weight:700;letter-spacing:5px;text-transform:uppercase;color:${t.accent}}
h1{line-height:1.08;font-weight:800;letter-spacing:-1px;max-width:920px}
h1.left,.sub.left{max-width:none}
.sub{font-size:38px;line-height:1.4;font-weight:400;color:${t.soft};max-width:880px}
.urdu{font-family:'Nastaliq',serif;font-size:40px;line-height:1.9;color:${t.soft};max-width:880px}
.chip{font-size:30px;font-weight:600;padding:14px 34px;border-radius:999px;background:${t.card};color:${t.ink}}
.list{display:flex;flex-direction:column;gap:22px;margin-top:6px}
.li{display:flex;gap:28px;align-items:center;background:${t.card};border-radius:26px;padding:24px 32px}
.li .n{width:62px;height:62px;border-radius:50%;background:${t.accent};color:${t.bg};font-size:32px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.li p{font-size:35px;line-height:1.3;font-weight:600}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:24px;width:100%;text-align:left}
.col{background:${t.card};border-radius:30px;padding:34px 30px;display:flex;flex-direction:column;gap:24px}
.col.good{border:4px solid ${t.accent}}
.clabel{font-size:30px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:${t.soft}}
.col.good .clabel{color:${t.accent}}
.cl{display:flex;gap:18px;align-items:flex-start}
.cl svg{flex:0 0 auto;margin-top:2px}
.cl p{font-size:31px;line-height:1.3;font-weight:600}
.big{font-size:${String(spec.big || '').length > 14 ? 104 : 136}px;line-height:1;font-weight:800;color:${t.accent};letter-spacing:-2px}
.checks{display:flex;flex-direction:column;gap:18px;align-items:flex-start;text-align:left;margin-top:6px}
.ck{display:flex;gap:20px;align-items:center}
.ck p{font-size:34px;font-weight:600}
.quote{line-height:1.25;font-weight:700;max-width:920px}
.source{font-size:34px;font-weight:600;color:${t.accent}}
.foot{position:absolute;left:88px;right:88px;bottom:76px;display:flex;align-items:center;justify-content:space-between}
.foot img{height:82px${spec.theme === 'terra' ? ';background:#FBF7F4;border-radius:22px;padding:12px 22px;height:106px' : ''}}
.cta{font-size:34px;font-weight:700;padding:20px 44px;border-radius:999px;background:${t.ctaBg};color:${t.ctaInk}}
</style></head><body><div class="page">
<div class="deco"></div><div class="deco2"></div>
${body}
<div class="foot"><img src="${b64(t.logo, 'image/png')}" alt="Solvexo"><p class="cta">${esc(spec.cta || 'solvexo.store')}</p></div>
</div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  // Nothing may spill into the footer band or off the top.
  const overflow = await page.evaluate(() => {
    const foot = document.querySelector('.foot').getBoundingClientRect().top;
    return [...document.querySelectorAll('.page > *:not(.foot):not(.deco):not(.deco2)')].some((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > foot - 16 || r.top < 40;
    });
  });
  await page.screenshot({ path: outFile, type: 'png' });
  await browser.close();
  console.log(JSON.stringify({ ok: true, out: outFile, overflow }));
  if (overflow) process.exitCode = 3;
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
