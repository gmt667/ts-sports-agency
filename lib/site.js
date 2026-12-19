import { cache } from 'react';
import { q } from './db';

export const POSITIONS = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
export const KINDS = { player: 'Player', coach: 'Coach', club: 'Club' };
export const POSITION_PLURALS = { Goalkeeper: 'Goalkeepers', Defender: 'Defenders', Midfielder: 'Midfielders', Forward: 'Forwards', Coach: 'Coaches', Club: 'Clubs' };
export const PHONE_KEYS = ['phone_1', 'phone_2', 'phone_3'];
export const ICON_KEYS = ['pen', 'scale', 'brief', 'plane', 'shake', 'cone', 'chat', 'meet', 'link', 'users', 'ball', 'star', 'shield', 'globe'];

/** All settings for this request, as an object. The private social posting keys are left out; lib/social.js reads those. */
export const getSettings = cache(async () => {
  const rows = await q(`SELECT key, value FROM settings WHERE key NOT LIKE 'social\\_%'`);
  return Object.fromEntries(rows.map((r) => [r.key, r.value ?? '']));
});

export const src = (p) => (!p ? '' : /^(https?:|data:)/.test(p) ? p : '/' + p.replace(/^\//, ''));
export const tel = (p) => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
export const wa = (p) => 'https://wa.me/' + String(p || '').replace(/\D/g, '');
export const initials = (n) => String(n || '').replace(/\bJnr\b/i, '').trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase();
export const lc = (s) => String(s || '').toLowerCase();

export function people(S, plural = true, lower = false) {
  let w = (S.people_word || '').trim() || 'Clients';
  if (!plural) w = w.replace(/(?<=[a-z])s$/i, '');
  return lower ? w.toLowerCase() : w;
}
export function pairs(text) {
  return String(text || '').split(/\r?\n/).filter((l) => l.trim()).map((l) => {
    const i = l.indexOf('|');
    return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  });
}
export function youtubeEmbed(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? 'https://www.youtube-nocookie.com/embed/' + m[1] : null;
}
export const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
export async function uniqueSlug(name, ignoreId = 0) {
  const base = slugify(name); let slug = base, n = 2;
  for (;;) {
    const r = await q('SELECT id FROM players WHERE slug=$1 AND id<>$2', [slug, ignoreId || 0]);
    if (!r.length) return slug;
    slug = base + '-' + n++;
  }
}
const TZ = 'Africa/Blantyre';
export const fmtDate = (d, full = false) => {
  const x = new Date(d);
  return x.toLocaleString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', ...(full ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit', hour12: false });
};
export const thisYear = () => Number(new Date().toLocaleString('en-GB', { timeZone: TZ, year: 'numeric' }));

/** A date as a datetime-local input value, in Malawi time. */
export const localInput = (d) => new Date(d).toLocaleString('sv-SE', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(' ', 'T');

export const MATCH_SQL = 'SELECT m.*, h.name home, h.logo home_logo, a.name away, a.logo away_logo FROM matches m JOIN football_teams h ON h.id=m.home_id JOIN football_teams a ON a.id=m.away_id';
/** Public matches. A game leaves "upcoming" three hours after kick-off, even if the score has not been entered yet. */
export async function getMatches(nUpcoming, nResults) {
  const [upcoming, results] = await Promise.all([
    q(MATCH_SQL + ` WHERE m.visible=1 AND (m.status='postponed' OR (m.status='upcoming' AND m.kickoff > now() - interval '3 hours')) ORDER BY (m.status='postponed'), m.kickoff LIMIT $1`, [nUpcoming]),
    q(MATCH_SQL + ` WHERE m.visible=1 AND m.status='result' ORDER BY m.kickoff DESC LIMIT $1`, [nResults]),
  ]);
  return { upcoming, results };
}
