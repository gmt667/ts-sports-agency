import { headers } from 'next/headers';
import { q } from './db';
import { src } from './site';

const TIMEOUT = 10000;
const NAMES = { facebook: 'Facebook', instagram: 'Instagram', webhook: 'Webhook' };
// GRAPH_API_BASE is only for testing against a stand-in server
const graph = (path) => `${(process.env.GRAPH_API_BASE || 'https://graph.facebook.com').replace(/\/$/, '')}/v21.0/${path}`;

/** The social posting keys. They are kept out of getSettings() so the token never reaches a public page. */
export async function getSocial() {
  const rows = await q(`SELECT key, value FROM settings WHERE key LIKE 'social\\_%'`);
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value || '']));
  return {
    pageId: s.social_fb_page_id || process.env.FACEBOOK_PAGE_ID || '',
    token: s.social_fb_token || process.env.FACEBOOK_PAGE_TOKEN || '',
    igId: s.social_ig_id || process.env.INSTAGRAM_ACCOUNT_ID || '',
    webhook: s.social_webhook_url || process.env.SOCIAL_WEBHOOK_URL || '',
  };
}
/** Enough of the token to recognise it, never the whole thing. */
export const tokenHint = (t) => (!t ? '' : t.length > 12 ? '••••' + t.slice(-4) : '••••');

export function siteUrl(path = '/') {
  const h = headers(), host = process.env.VERCEL_PROJECT_PRODUCTION_URL || h.get('x-forwarded-host') || h.get('host') || 'localhost';
  const base = process.env.SITE_URL || `${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`;
  return base.replace(/\/$/, '') + path;
}
/** A public https address for an image, or null (pictures kept in the database as data: URLs can't be shared). */
export function publicImage(p) {
  if (!p || p.startsWith('data:')) return null;
  const url = /^https?:/.test(p) ? p : siteUrl(src(p));
  try { return new URL(url).protocol === 'https:' ? url : null; } catch { return null; }
}

async function send(url, body, json = false) {
  let res, text;
  try {
    res = await fetch(url, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
      headers: json ? { 'Content-Type': 'application/json' } : undefined,
      body: json ? JSON.stringify(body) : new URLSearchParams(body), // the token goes in the body, so it stays out of URLs and their logs
    });
    text = await res.text();
  } catch (e) {
    if (e.name === 'TimeoutError') throw new Error('No reply within 10 seconds.');
    throw new Error(`Could not connect (${e.cause?.code || 'network error'}).`);
  }
  let data = null;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok || data?.error) {
    const err = new Error(data?.error?.message || `The server answered with error ${res.status}.`);
    err.code = data?.error?.code;
    throw err;
  }
  return data || {};
}

async function postFacebook(c, p) {
  const r = p.image_url
    ? await send(graph(`${c.pageId}/photos`), { url: p.image_url, caption: p.text, access_token: c.token })
    : await send(graph(`${c.pageId}/feed`), { message: p.text, link: p.url, access_token: c.token });
  return `Post ${r.post_id || r.id || 'sent'}`;
}
async function postInstagram(c, p) {
  if (!p.image_url) throw new Error('Skipped: Instagram needs a photo with a public https address.');
  const { id } = await send(graph(`${c.igId}/media`), { image_url: p.image_url, caption: p.text, access_token: c.token });
  if (!id) throw new Error('Instagram did not accept the photo.');
  for (let n = 1; ; n++) {
    try {
      const r = await send(graph(`${c.igId}/media_publish`), { creation_id: id, access_token: c.token });
      return `Post ${r.id || 'sent'}`;
    } catch (e) {
      if (e.code !== 9007 || n === 3) throw e; // 9007: Instagram is still processing the photo
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}
async function postWebhook(c, p) {
  await send(c.webhook, p, true);
  return 'Delivered';
}

/**
 * Sends one post to every platform that is set up. post = { title, text, url, image_url, type }.
 * Each platform runs on its own and nothing here throws, so a social error can't undo what was saved.
 * Returns { ok, message } for the admin.
 */
export async function share(post) {
  try {
    const c = await getSocial();
    const p = { title: post.title, text: post.text, url: post.url, image_url: publicImage(post.image_url), type: post.type };
    const jobs = [];
    if (c.pageId && c.token) jobs.push(['facebook', postFacebook]);
    if (c.igId && c.token) jobs.push(['instagram', postInstagram]);
    if (c.webhook) jobs.push(['webhook', postWebhook]);
    if (!jobs.length) return { ok: false, message: 'Not posted to social media: fill in Social posting under Site settings first.' };
    const clean = (s) => [c.token, c.webhook].filter(Boolean).reduce((t, k) => t.split(k).join('[hidden]'), String(s)).slice(0, 500);
    const results = await Promise.all(jobs.map(async ([platform, run]) => {
      let ok = 1, detail;
      try { detail = clean(await run(c, p)); } catch (e) { ok = 0; detail = clean(e.message); }
      try { await q('INSERT INTO social_log(platform,ok,detail,target) VALUES($1,$2,$3,$4)', [platform, ok, detail, p.url]); } catch {}
      return { name: NAMES[platform], ok, detail };
    }));
    const good = results.filter((r) => r.ok).map((r) => r.name), bad = results.filter((r) => !r.ok);
    return {
      ok: !bad.length,
      message: [good.length ? `Posted to ${good.join(' and ')}.` : '', ...bad.map((r) => `${r.name} failed: ${r.detail.slice(0, 110)}`)].filter(Boolean).join(' '),
    };
  } catch { return { ok: false, message: 'Social posting failed. What you saved on the website is safe.' }; }
}
