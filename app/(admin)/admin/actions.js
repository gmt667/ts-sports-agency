'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one } from '@/lib/db';
import { requireUser, startSession, endSession, clientIp } from '@/lib/auth';
import { saveImage, removeImage } from '@/lib/upload';
import { getSettings, POSITIONS, KINDS, ICON_KEYS, uniqueSlug, thisYear } from '@/lib/site';
import { share, siteUrl } from '@/lib/social';
import { SETTING_FIELDS, SETTING_IMAGES, SOCIAL_FIELDS } from '@/lib/settingsMeta';

const go = (path, msg, type = 'ok') => {
  revalidatePath('/', 'layout');
  redirect(msg ? `${path}${path.includes('?') ? '&' : '?'}msg=${encodeURIComponent(msg)}&t=${type}` : path);
};
const S = (fd, k) => String(fd.get(k) ?? '').trim();
const I = (fd, k) => parseInt(S(fd, k), 10) || 0;
const B = (fd, k) => (fd.get(k) ? 1 : 0);
const A = '/admin';

/* ---------- Sign in / out ---------- */
const MAX_TRIES = 5, LOCK = 15 * 60;
export async function login(prev, fd) {
  const ip = clientIp(), now = Math.floor(Date.now() / 1000);
  let att = await one('SELECT attempts, last_at FROM login_attempts WHERE ip=$1', [ip]) || { attempts: 0, last_at: 0 };
  if (now - Number(att.last_at) > LOCK) att.attempts = 0;
  if (att.attempts >= MAX_TRIES) return { error: 'Too many failed attempts. Try again in 15 minutes.' };
  const user = await one('SELECT * FROM users WHERE username=$1', [S(fd, 'username')]);
  if (user && bcrypt.compareSync(String(fd.get('password') || ''), user.password_hash)) {
    await q('DELETE FROM login_attempts WHERE ip=$1', [ip]);
    await q('UPDATE users SET last_login=now() WHERE id=$1', [user.id]);
    await startSession(user.id, user.password_hash);
    redirect(A);
  }
  const n = att.attempts + 1;
  await q('INSERT INTO login_attempts(ip,attempts,last_at) VALUES($1,$2,$3) ON CONFLICT (ip) DO UPDATE SET attempts=EXCLUDED.attempts, last_at=EXCLUDED.last_at', [ip, n, now]);
  return { error: n >= MAX_TRIES ? 'Too many failed attempts. Try again in 15 minutes.' : `Wrong username or password. ${MAX_TRIES - n} tries left.` };
}
export async function logout() { endSession(); redirect(A + '/login'); }

/* ---------- Clients (players, coaches and clubs) ---------- */
export async function savePlayer(fd) {
  await requireUser();
  const id = I(fd, 'id'), name = S(fd, 'name'), kind = Object.hasOwn(KINDS, S(fd, 'kind')) ? S(fd, 'kind') : 'player', club = kind === 'club';
  const back = id ? `${A}/players?edit=${id}` : `${A}/players?new=${kind}`;
  if (!name) go(back, `Enter the ${kind}’s name.`, 'err');
  let site = club ? S(fd, 'website') : '';
  if (site && !/^https?:\/\//i.test(site)) site = 'https://' + site.replace(/^\/+/, '');
  if (site) { try { new URL(site); } catch { go(back, 'The club website isn’t a valid web address.', 'err'); } }
  const old = id ? (await one('SELECT photo FROM players WHERE id=$1', [id]))?.photo : null;
  const [photo, err] = await saveImage(fd.get('photo'), 'players', 1200, club); // club logos keep their transparent background
  if (err) go(back, err, 'err');
  let by = I(fd, 'birth_year'); by = by > 1950 && by <= thisYear() && !club ? by : null;
  let url = S(fd, 'video_url'); if (url && !/^https?:\/\//i.test(url)) url = null;
  const pos = kind === 'coach' ? 'Coach' : kind === 'player' && POSITIONS.includes(S(fd, 'position')) ? S(fd, 'position') : null;
  const foot = kind === 'player' && ['Left', 'Right', 'Both'].includes(S(fd, 'foot')) ? S(fd, 'foot') : null;
  let img = old;
  if (photo) { img = photo; await removeImage(old); } else if (fd.get('remove_photo')) { img = null; await removeImage(old); }
  const slug = await uniqueSlug(name, id);
  const v = [name, slug, pos, club ? null : S(fd, 'club') || null, S(fd, 'nationality') || 'Malawi', by, foot, S(fd, 'bio') || null, img, url, B(fd, 'featured'), B(fd, 'visible'), I(fd, 'sort'),
    kind, club ? S(fd, 'league') || null : null, club ? S(fd, 'location') || null : null, site || null];
  if (id) await q('UPDATE players SET name=$1,slug=$2,position=$3,club=$4,nationality=$5,birth_year=$6,foot=$7,bio=$8,photo=$9,video_url=$10,featured=$11,visible=$12,sort=$13,kind=$14,league=$15,location=$16,website=$17 WHERE id=$18', [...v, id]);
  else await q('INSERT INTO players(name,slug,position,club,nationality,birth_year,foot,bio,photo,video_url,featured,visible,sort,kind,league,location,website) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)', v);
  let done = `${name} ${id ? 'saved' : 'added'}.`, type = 'ok';
  if (fd.get('social')) {
    if (!B(fd, 'visible')) { done += ' Not posted to social media, because this client is hidden on the website.'; type = 'warn'; } else {
      const { site_name } = await getSettings();
      const about = (club ? [S(fd, 'league'), S(fd, 'location')] : [pos, S(fd, 'club')]).filter(Boolean).join(', ');
      const r = await share({ type: 'player', title: name, text: `${name}${about ? ' – ' + about : ''}\nRepresented by ${site_name}.`, url: siteUrl(`/players/${slug}`), image_url: img });
      done += ' ' + r.message; if (!r.ok) type = 'warn';
    }
  }
  go(`${A}/players`, done, type);
}
export async function deletePlayer(fd) {
  await requireUser(); const id = I(fd, 'id');
  await removeImage((await one('SELECT photo FROM players WHERE id=$1', [id]))?.photo);
  for (const r of await q('SELECT url FROM client_videos WHERE client_id=$1', [id])) await removeImage(r.url);
  await q('DELETE FROM players WHERE id=$1', [id]);
  go(`${A}/players`, 'Client deleted.');
}
export async function togglePlayer(fd) { await requireUser(); await q('UPDATE players SET visible=1-visible WHERE id=$1', [I(fd, 'id')]); go(`${A}/players`); }

/* ---------- Client videos ---------- */
export async function addVideo(fd) {
  await requireUser();
  const id = I(fd, 'client_id'), back = `${A}/players?edit=${id}`; let url = '';
  try { const u = new URL(S(fd, 'url')); if (/^https?:$/.test(u.protocol)) url = u.href; } catch {}
  if (!url) go(back, 'That video link isn’t a valid web address.', 'err');
  if (!(await one('SELECT id FROM players WHERE id=$1', [id]))) go(`${A}/players`, 'That client no longer exists.', 'err');
  await q('INSERT INTO client_videos(client_id,title,url) VALUES($1,$2,$3)', [id, S(fd, 'title').slice(0, 150) || null, url]);
  go(back, 'Video added.');
}
export async function deleteVideo(fd) {
  await requireUser();
  const v = await one('DELETE FROM client_videos WHERE id=$1 RETURNING client_id, url', [I(fd, 'id')]);
  if (!v) go(`${A}/players`);
  await removeImage(v.url);
  go(`${A}/players?edit=${v.client_id}`, 'Video removed.');
}

/* ---------- Football teams ---------- */
export async function saveFootballTeam(fd) {
  await requireUser();
  const id = I(fd, 'id'), name = S(fd, 'name'), back = `${A}/clubs`;
  if (!name) go(back, 'Enter the team’s name.', 'err');
  if (await one('SELECT id FROM football_teams WHERE lower(name)=lower($1) AND id<>$2', [name, id])) go(back, `${name} is already in the list.`, 'err');
  const old = id ? (await one('SELECT logo FROM football_teams WHERE id=$1', [id]))?.logo : null;
  const [logo, err] = await saveImage(fd.get('logo'), 'clubs', 400, true);
  if (err) go(back, err, 'err');
  if (logo) await removeImage(old);
  const v = [name, logo || old || null, S(fd, 'league') || null];
  if (id) await q('UPDATE football_teams SET name=$1,logo=$2,league=$3 WHERE id=$4', [...v, id]);
  else await q('INSERT INTO football_teams(name,logo,league) VALUES($1,$2,$3)', v);
  go(back, `${name} saved.`);
}
export async function deleteFootballTeam(fd) {
  await requireUser(); const id = I(fd, 'id');
  if (await one('SELECT id FROM matches WHERE home_id=$1 OR away_id=$1 LIMIT 1', [id])) go(`${A}/clubs`, 'This team has matches. Delete those matches first.', 'err');
  await removeImage((await one('DELETE FROM football_teams WHERE id=$1 RETURNING logo', [id]))?.logo);
  go(`${A}/clubs`, 'Team removed.');
}

/* ---------- Matches ---------- */
const score = (fd, k) => (/^\d{1,2}$/.test(S(fd, k)) ? Number(S(fd, k)) : null);
export async function saveMatch(fd) {
  await requireUser();
  const id = I(fd, 'id'), home = I(fd, 'home_id'), away = I(fd, 'away_id');
  const status = ['upcoming', 'result', 'postponed'].includes(S(fd, 'status')) ? S(fd, 'status') : 'upcoming';
  const back = id ? `${A}/matches?edit=${id}` : `${A}/matches?new=${status}`;
  if (!home || !away || home === away) go(back, 'Select two different teams.', 'err');
  const kickoff = new Date(S(fd, 'kickoff').slice(0, 16) + ':00+02:00'); // Malawi is always UTC+2
  if (isNaN(kickoff)) go(back, 'Enter the date and kick-off time.', 'err');
  const played = status === 'result', hs = played ? score(fd, 'home_score') : null, as = played ? score(fd, 'away_score') : null;
  if (played && (hs === null || as === null)) go(back, 'Enter both scores for a result.', 'err');
  if ((await q('SELECT id FROM football_teams WHERE id IN ($1,$2)', [home, away])).length < 2) go(back, 'One of those teams no longer exists.', 'err');
  const v = [home, away, kickoff.toISOString(), S(fd, 'competition') || null, S(fd, 'venue') || null, status, hs, as, B(fd, 'visible')];
  if (id) await q('UPDATE matches SET home_id=$1,away_id=$2,kickoff=$3,competition=$4,venue=$5,status=$6,home_score=$7,away_score=$8,visible=$9 WHERE id=$10', [...v, id]);
  else await q('INSERT INTO matches(home_id,away_id,kickoff,competition,venue,status,home_score,away_score,visible) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)', v);
  go(`${A}/matches`, 'Match saved.');
}
export async function saveResult(fd) {
  await requireUser(); const hs = score(fd, 'home_score'), as = score(fd, 'away_score');
  if (hs === null || as === null) go(`${A}/matches`, 'Enter both scores.', 'err');
  await q("UPDATE matches SET status='result',home_score=$1,away_score=$2 WHERE id=$3", [hs, as, I(fd, 'id')]);
  go(`${A}/matches`, 'Result saved.');
}
export async function deleteMatch(fd) { await requireUser(); await q('DELETE FROM matches WHERE id=$1', [I(fd, 'id')]); go(`${A}/matches`, 'Match deleted.'); }

/* ---------- Team ---------- */
export async function saveTeam(fd) {
  await requireUser();
  const id = I(fd, 'id'), name = S(fd, 'name');
  if (!name) go(`${A}/team`, 'Enter a name.', 'err');
  const old = id ? (await one('SELECT photo FROM team WHERE id=$1', [id]))?.photo : null;
  const [photo, err] = await saveImage(fd.get('photo'), 'team', 1200);
  if (err) go(`${A}/team`, err, 'err');
  const links = [];
  for (const k of ['x_url', 'facebook_url', 'instagram_url']) {
    let v = S(fd, k);
    if (v && !/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
    if (v) { try { new URL(v); } catch { go(`${A}/team`, 'That social link isn’t a valid web address.', 'err'); } }
    links.push(v);
  }
  let img = old;
  if (photo) { img = photo; await removeImage(old); } else if (fd.get('remove_photo')) { img = null; await removeImage(old); }
  const v = [name, S(fd, 'role'), S(fd, 'bio'), img, I(fd, 'sort'), B(fd, 'visible'), S(fd, 'x_name'), ...links];
  if (id) await q('UPDATE team SET name=$1,role=$2,bio=$3,photo=$4,sort=$5,visible=$6,x_name=$7,x_url=$8,facebook_url=$9,instagram_url=$10 WHERE id=$11', [...v, id]);
  else await q('INSERT INTO team(name,role,bio,photo,sort,visible,x_name,x_url,facebook_url,instagram_url) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', v);
  go(`${A}/team`, `${name} saved.`);
}
export async function deleteTeam(fd) {
  await requireUser(); const id = I(fd, 'id');
  await removeImage((await one('SELECT photo FROM team WHERE id=$1', [id]))?.photo);
  await q('DELETE FROM team WHERE id=$1', [id]);
  go(`${A}/team`, 'Team member removed.');
}

/* ---------- Services ---------- */
export async function saveService(fd) {
  await requireUser();
  const id = I(fd, 'id'), title = S(fd, 'title');
  if (!title) go(`${A}/services`, 'Enter a service name.', 'err');
  const icon = ICON_KEYS.includes(S(fd, 'icon')) ? S(fd, 'icon') : 'pen';
  const v = [title, S(fd, 'description'), icon, I(fd, 'sort'), B(fd, 'visible')];
  if (id) await q('UPDATE services SET title=$1,description=$2,icon=$3,sort=$4,visible=$5 WHERE id=$6', [...v, id]);
  else await q('INSERT INTO services(title,description,icon,sort,visible) VALUES($1,$2,$3,$4,$5)', v);
  go(`${A}/services`, `${title} saved.`);
}
export async function deleteService(fd) { await requireUser(); await q('DELETE FROM services WHERE id=$1', [I(fd, 'id')]); go(`${A}/services`, 'Service removed.'); }

/* ---------- Gallery ---------- */
export async function uploadGallery(fd) {
  await requireUser();
  const files = fd.getAll('photos').filter((f) => f && f.size), caption = S(fd, 'caption');
  let ok = 0, first = null; const errs = [];
  for (const f of files) {
    const [url, err] = await saveImage(f, 'gallery', 1800);
    if (url) { await q('INSERT INTO gallery(image,caption) VALUES($1,$2)', [url, caption || null]); ok++; first ||= url; } else if (err) errs.push(`${f.name}: ${err}`);
  }
  if (ok) {
    let done = `${ok} photo${ok > 1 ? 's' : ''} uploaded.${errs.length ? ' Skipped: ' + errs.join('; ') + '.' : ''}`, type = 'ok';
    if (fd.get('social')) {
      const { site_name } = await getSettings(), text = caption || `New photo${ok > 1 ? 's' : ''} in the ${site_name} gallery.`;
      const r = await share({ type: 'gallery', title: caption || 'New gallery photos', text, url: siteUrl('/gallery'), image_url: first });
      done += ' ' + r.message; if (!r.ok) type = 'warn';
    }
    go(`${A}/gallery`, done, type);
  }
  go(`${A}/gallery`, errs.length ? errs.join('; ') : 'Choose at least one photo.', 'err');
}
export async function saveGallery(fd) {
  await requireUser();
  await q('UPDATE gallery SET caption=$1, sort=$2 WHERE id=$3', [S(fd, 'caption') || null, I(fd, 'sort'), I(fd, 'id')]);
  go(`${A}/gallery`, 'Photo updated.');
}
export async function deleteGallery(fd) {
  await requireUser(); const id = I(fd, 'id');
  await removeImage((await one('SELECT image FROM gallery WHERE id=$1', [id]))?.image);
  await q('DELETE FROM gallery WHERE id=$1', [id]);
  go(`${A}/gallery`, 'Photo deleted.');
}

/* ---------- Enquiries ---------- */
export async function enquiryAction(fd) {
  await requireUser(); const id = I(fd, 'id'), a = S(fd, 'do');
  if (a === 'delete') { await q('DELETE FROM enquiries WHERE id=$1', [id]); go(`${A}/enquiries`, 'Enquiry deleted.'); }
  if (a === 'unread') await q('UPDATE enquiries SET is_read=0 WHERE id=$1', [id]);
  if (a === 'all_read') { await q('UPDATE enquiries SET is_read=1'); go(`${A}/enquiries`, 'All enquiries marked as read.'); }
  go(`${A}/enquiries`);
}

/* ---------- Settings ---------- */
const save = (k, v) => q('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value', [k, v]);

export async function saveSettings(fd) {
  await requireUser();
  const cur = Object.fromEntries((await q('SELECT key,value FROM settings')).map((r) => [r.key, r.value]));
  for (const group of Object.values(SETTING_FIELDS)) for (const [k, [, type]] of Object.entries(group)) {
    if (!fd.has(k)) continue;
    const v = S(fd, k);
    if (type === 'url' && v) { try { new URL(v); } catch { go(`${A}/settings`, `The ${k} link isn’t a valid web address.`, 'err'); } }
    if (k === 'site_name' && !v) go(`${A}/settings`, 'The agency name can’t be empty.', 'err');
    await save(k, v);
  }
  for (const k of Object.keys(SETTING_IMAGES)) {
    const [url, err] = await saveImage(fd.get(k), 'site', k === 'logo' ? 600 : 2200, k === 'logo');
    if (err) go(`${A}/settings`, `${err} (${k})`, 'err');
    if (url) { await removeImage(cur[k]); await save(k, url); }
    if (k === 'logo' && fd.get('remove_logo')) { await removeImage(cur.logo); await save('logo', 'assets/img/logo-crest.png'); }
  }
  go(`${A}/settings`, 'Settings saved. The website is updated.');
}

/* ---------- Social posting ---------- */
export async function saveSocial(fd) {
  await requireUser(); const back = `${A}/settings`;
  const web = S(fd, 'social_webhook_url');
  for (const k of ['social_fb_page_id', 'social_ig_id']) if (S(fd, k) && !/^\d{3,30}$/.test(S(fd, k))) go(back, `The ${SOCIAL_FIELDS[k][0].replace(' (optional)', '')} should contain only numbers.`, 'err');
  if (web) { let ok = false; try { ok = new URL(web).protocol === 'https:'; } catch {} if (!ok) go(back, 'The webhook URL must be a full address starting with https://', 'err'); }
  const token = S(fd, 'social_fb_token');
  if (/\s/.test(token)) go(back, 'The access token can’t contain spaces. Copy it again.', 'err');
  for (const k of ['social_fb_page_id', 'social_ig_id', 'social_webhook_url']) await save(k, S(fd, k));
  if (token) await save('social_fb_token', token); else if (fd.get('remove_token')) await save('social_fb_token', '');
  go(back, 'Social posting settings saved.');
}
export async function testSocial() {
  await requireUser(); const { site_name } = await getSettings();
  const r = await share({ type: 'gallery', title: 'Test post', text: `Test post from the ${site_name} website.`, url: siteUrl('/gallery'), image_url: 'assets/img/hero-home.jpg' });
  go(`${A}/settings`, 'Test: ' + r.message, r.ok ? 'ok' : 'warn');
}

/* ---------- Account ---------- */
const USERNAME = /^[A-Za-z0-9._-]{3,40}$/;
export async function saveProfile(fd) {
  const me = await requireUser(); const u = S(fd, 'username');
  if (!USERNAME.test(u)) go(`${A}/account`, 'Username must be 3–40 letters, numbers, dots, dashes or underscores.', 'err');
  if (await one('SELECT id FROM users WHERE username=$1 AND id<>$2', [u, me.id])) go(`${A}/account`, 'That username is taken.', 'err');
  await q('UPDATE users SET username=$1, name=$2 WHERE id=$3', [u, S(fd, 'name'), me.id]);
  go(`${A}/account`, 'Profile updated.');
}
export async function changePassword(fd) {
  const me = await requireUser();
  const row = await one('SELECT password_hash FROM users WHERE id=$1', [me.id]);
  const nw = String(fd.get('new') || '');
  if (!bcrypt.compareSync(String(fd.get('current') || ''), row.password_hash)) go(`${A}/account`, 'Your current password is wrong.', 'err');
  if (nw.length < 10) go(`${A}/account`, 'Use at least 10 characters for the new password.', 'err');
  if (nw !== String(fd.get('confirm') || '')) go(`${A}/account`, 'The new passwords don’t match.', 'err');
  const hash = bcrypt.hashSync(nw, 10);
  await q('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, me.id]);
  await startSession(me.id, hash); // stay signed in here; other devices are signed out
  await save('default_password', '0');
  go(`${A}/account`, 'Password changed.');
}
export async function addUser(fd) {
  await requireUser(); const u = S(fd, 'new_username'), pw = String(fd.get('new_password') || '');
  if (!USERNAME.test(u) || pw.length < 10) go(`${A}/account`, 'Give the new admin a valid username and a password of at least 10 characters.', 'err');
  if (await one('SELECT id FROM users WHERE username=$1', [u])) go(`${A}/account`, 'That username is taken.', 'err');
  await q('INSERT INTO users(username,name,password_hash) VALUES($1,$2,$3)', [u, S(fd, 'new_name'), bcrypt.hashSync(pw, 10)]);
  go(`${A}/account`, `Admin ${u} added.`);
}
export async function deleteUser(fd) {
  const me = await requireUser(); const id = I(fd, 'id');
  if (id === me.id) go(`${A}/account`, 'You can’t delete your own account.', 'err');
  await q('DELETE FROM users WHERE id=$1', [id]);
  go(`${A}/account`, 'Admin removed.');
}
