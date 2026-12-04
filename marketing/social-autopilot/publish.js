#!/usr/bin/env node
// Publishes Solvexo posts to the Solvexo Facebook Page and answers its messages and comments,
// through the Meta Graph API. Adapted from the Edudeen autopilot.
//
// Commands:
//   node publish.js check                        -> the Page the token reaches, and whether it can read messages
//   node publish.js recent [n]                   -> the Page's last n posts (default 30), to avoid repeats
//   node publish.js posted-today [YYYY-MM-DD]    -> exits 0 and prints the post if today's autopilot post exists, 1 if not
//   node publish.js post <image.png[,image2.png,...]> <caption.txt>   (several images = one carousel post)
//   node publish.js inbox [hours]                -> Messenger conversations whose last message is from the customer (default 24 h)
//   node publish.js reply-message <psid> <text.txt>
//   node publish.js comments [days]              -> comments on recent posts with no Page reply yet (default 7 days)
//   node publish.js reply-comment <comment_id> <text.txt>
//
// Authentication: the cloud environment's network proxy adds the saved token for graph.facebook.com,
// so this script sends a placeholder header. The saved token may be a Page token or the admin's user token;
// with a user token, the Solvexo Page's own token is read from me/accounts and used in memory only, never printed.
// Set FB_PAGE_TOKEN to use a token directly instead.
require('./net');
const fs = require('fs');

const VERSION = process.env.GRAPH_VERSION || 'v23.0';
const BASE = `https://graph.facebook.com/${VERSION}`;
const TOKEN = process.env.FB_PAGE_TOKEN || 'placeholder-injected-by-proxy';
const PAGE_NAME = process.env.FB_PAGE_NAME || 'Solvexo';
const MARK = 'solvexo.store'; // every autopilot caption contains the site link
const TZ = 'Asia/Karachi';
let pageToken = null;

async function graph(method, pathAndQuery, body, { asUser = false, json: jsonBody } = {}) {
  let url = `${BASE}/${pathAndQuery}`;
  if (pageToken && !asUser) url += `${url.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(pageToken)}`;
  const headers = { Authorization: `Bearer ${TOKEN}` };
  if (jsonBody) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(jsonBody);
  }
  const res = await fetch(url, { method, headers, body });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok || json.error) {
    let msg = json.error ? `${json.error.type || ''} ${json.error.code || ''}: ${json.error.message}` : text.slice(0, 300);
    if (pageToken) msg = msg.split(pageToken).join('<redacted>');
    throw new Error(`Graph ${method} ${pathAndQuery.split('?')[0]} failed (${res.status}): ${msg}`);
  }
  return json;
}
const todayPk = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const dayPk = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso));
const readText = (f) => {
  const s = fs.readFileSync(f, 'utf8').trim();
  if (!s) throw new Error(`${f} is empty.`);
  return s;
};

let ident = null;
async function identity() {
  if (ident) return ident;
  const me = await graph('GET', 'me?fields=id,name', undefined, { asUser: true });
  const acc = await graph('GET', 'me/accounts?fields=id,name,access_token,tasks&limit=100', undefined, { asUser: true }).catch(() => null);
  const page = acc?.data?.find((p) => p.name.toLowerCase() === PAGE_NAME.toLowerCase()) || acc?.data?.find((p) => p.name.toLowerCase().includes(PAGE_NAME.toLowerCase()));
  let pageId = me.id;
  let pageName = me.name;
  if (page) {
    pageToken = page.access_token;
    pageId = page.id;
    pageName = page.name;
  } else if (acc?.data) {
    throw new Error(`The saved token is a user token, but it has no access to a Page named "${PAGE_NAME}". Pages it reaches: ${acc.data.map((p) => p.name).join(', ') || 'none'}.`);
  }
  ident = { pageId, pageName, tokenType: page ? 'user (Page token derived)' : 'page', tasks: page?.tasks || null };
  return ident;
}

async function recent(n = 30) {
  const { pageId } = await identity();
  const r = await graph('GET', `${pageId}/published_posts?fields=id,created_time,message,permalink_url&limit=${n}`);
  return r.data || [];
}

async function postedOn(day) {
  const posts = await recent(25);
  return posts.find((p) => dayPk(p.created_time) === day && (p.message || '').includes(MARK)) || null;
}

async function post(imagePath, captionPath) {
  const caption = readText(captionPath);
  if (!caption.includes(MARK)) throw new Error(`Caption must include "${MARK}" (used to detect duplicates).`);
  if (caption.length > 2200) throw new Error('Caption is over 2,200 characters.');
  const id = await identity();
  const images = imagePath.split(',').map((x) => x.trim()).filter(Boolean);
  const upload = async (file, published) => {
    const form = new FormData();
    if (published) form.append('message', caption);
    form.append('source', new Blob([fs.readFileSync(file)], { type: 'image/png' }), 'post.png');
    form.append('published', published ? 'true' : 'false');
    return graph('POST', `${id.pageId}/photos`, form);
  };
  let postId;
  if (images.length === 1) {
    const photo = await upload(images[0], true);
    postId = photo.post_id || null;
  } else {
    // Carousel: upload each slide unpublished, then publish one feed post with all of them attached.
    const ids = [];
    for (const f of images) ids.push((await upload(f, false)).id);
    const params = new URLSearchParams({ message: caption });
    ids.forEach((m, i) => params.append(`attached_media[${i}]`, JSON.stringify({ media_fbid: m })));
    postId = (await graph('POST', `${id.pageId}/feed`, params)).id;
  }
  let permalink = null;
  if (postId) permalink = (await graph('GET', `${postId}?fields=permalink_url`).catch(() => ({}))).permalink_url || null;
  return { page: id.pageName, images: images.length, facebookPostId: postId, permalink };
}

// Messenger: conversations whose newest message came from the customer, within the last `hours`.
async function inbox(hours = 24) {
  const { pageId } = await identity();
  const since = Date.now() - hours * 3600 * 1000;
  const r = await graph('GET', `${pageId}/conversations?platform=messenger&fields=id,updated_time,participants,messages.limit(6){message,from,created_time}&limit=50`);
  const out = [];
  for (const c of r.data || []) {
    if (new Date(c.updated_time).getTime() < since) continue;
    const msgs = (c.messages?.data || []).slice().reverse(); // oldest first
    const last = msgs[msgs.length - 1];
    if (!last || last.from?.id === pageId) continue; // already answered
    const customer = (c.participants?.data || []).find((p) => p.id !== pageId) || last.from;
    out.push({
      conversation: c.id,
      psid: customer?.id,
      name: customer?.name,
      lastAt: last.created_time,
      thread: msgs.map((m) => ({ from: m.from?.id === pageId ? 'Solvexo' : 'customer', at: m.created_time, text: m.message || '(attachment or sticker)' })),
    });
  }
  return out;
}

async function replyMessage(psid, textPath) {
  const { pageId } = await identity();
  const text = readText(textPath);
  if (text.length > 2000) throw new Error('Messenger replies must be under 2,000 characters.');
  const r = await graph('POST', `${pageId}/messages`, undefined, { json: { recipient: { id: psid }, messaging_type: 'RESPONSE', message: { text } } });
  return { sent: true, messageId: r.message_id };
}

// Comments on the Page's recent posts that have no reply from the Page yet.
async function comments(days = 7) {
  const { pageId } = await identity();
  const since = Date.now() - days * 86400 * 1000;
  const posts = (await recent(15)).filter((p) => new Date(p.created_time).getTime() >= since);
  const out = [];
  for (const p of posts) {
    const r = await graph('GET', `${p.id}/comments?filter=toplevel&order=reverse_chronological&fields=id,message,from,created_time,comments.limit(25){from}&limit=50`).catch((e) => ({ error: e.message }));
    if (r.error) { out.push({ post: p.permalink_url, error: r.error }); continue; }
    for (const c of r.data || []) {
      if (c.from?.id === pageId) continue;
      const answered = (c.comments?.data || []).some((x) => x.from?.id === pageId);
      if (!answered) out.push({ comment: c.id, from: c.from?.name || 'someone', at: c.created_time, text: c.message || '', post: p.permalink_url, postText: (p.message || '').slice(0, 120) });
    }
  }
  return out;
}

async function replyComment(commentId, textPath) {
  await identity();
  const message = readText(textPath);
  const r = await graph('POST', `${commentId}/comments`, undefined, { json: { message } });
  return { sent: true, replyId: r.id };
}

(async () => {
  const [cmd, a, b] = process.argv.slice(2);
  const print = (x) => console.log(JSON.stringify(x, null, 2));
  if (cmd === 'check') {
    const id = await identity();
    const msg = await graph('GET', `${id.pageId}/conversations?platform=messenger&limit=1`).then(() => 'ok').catch((e) => e.message);
    print({ ...id, canReadMessages: msg });
  } else if (cmd === 'recent') print((await recent(Number(a) || 30)).map((p) => ({ created: p.created_time, message: (p.message || '').slice(0, 160), url: p.permalink_url })));
  else if (cmd === 'posted-today') {
    const p = await postedOn(a || todayPk());
    print(p);
    process.exitCode = p ? 0 : 1;
  } else if (cmd === 'post') print(await post(a, b));
  else if (cmd === 'inbox') print(await inbox(Number(a) || 24));
  else if (cmd === 'reply-message') print(await replyMessage(a, b));
  else if (cmd === 'comments') print(await comments(Number(a) || 7));
  else if (cmd === 'reply-comment') print(await replyComment(a, b));
  else {
    console.error('Commands: check | recent [n] | posted-today [YYYY-MM-DD] | post <image> <caption> | inbox [hours] | reply-message <psid> <text> | comments [days] | reply-comment <id> <text>');
    process.exitCode = 2;
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
