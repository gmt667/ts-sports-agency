'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one } from '@/lib/db';
import { requireUser, startSession, endSession, clientIp } from '@/lib/auth';
import { saveImage, removeImage } from '@/lib/upload';
import { POSITIONS, ICON_KEYS, uniqueSlug, thisYear } from '@/lib/site';
import { SETTING_FIELDS, SETTING_IMAGES } from '@/lib/settingsMeta';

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
    await startSession(user.id);
    redirect(A);
  }
  const n = att.attempts + 1;
  await q('INSERT INTO login_attempts(ip,attempts,last_at) VALUES($1,$2,$3) ON CONFLICT (ip) DO UPDATE SET attempts=EXCLUDED.attempts, last_at=EXCLUDED.last_at', [ip, n, now]);
  return { error: n >= MAX_TRIES ? 'Too many failed attempts. Try again in 15 minutes.' : `Wrong username or password. ${MAX_TRIES - n} tries left.` };
}
export async function logout() { endSession(); redirect(A + '/login'); }

/* ---------- Players ---------- */
export async function savePlayer(fd) {
  await requireUser();
  const id = I(fd, 'id'), name = S(fd, 'name');
  const back = id ? `${A}/players?edit=${id}` : `${A}/players?new=1`;
  if (!name) go(back, 'Enter the player’s name.', 'err');
  const old = id ? (await one('SELECT photo FROM players WHERE id=$1', [id]))?.photo : null;
  const [photo, err] = await saveImage(fd.get('photo'), 'players', 1200);
  if (err) go(back, err, 'err');
  let by = I(fd, 'birth_year'); by = by > 1950 && by <= thisYear() ? by : null;
  let url = S(fd, 'video_url'); if (url && !/^https?:\/\//i.test(url)) url = null;
  const pos = POSITIONS.includes(S(fd, 'position')) ? S(fd, 'position') : null;
  const foot = ['Left', 'Right', 'Both'].includes(S(fd, 'foot')) ? S(fd, 'foot') : null;
  let img = old;
  if (photo) { img = photo; await removeImage(old); } else if (fd.get('remove_photo')) { img = null; await removeImage(old); }
  const slug = await uniqueSlug(name, id);
  const v = [name, slug, pos, S(fd, 'club') || null, S(fd, 'nationality') || 'Malawi', by, foot, S(fd, 'bio') || null, img, url, B(fd, 'featured'), B(fd, 'visible'), I(fd, 'sort')];
  if (id) await q('UPDATE players SET name=$1,slug=$2,position=$3,club=$4,nationality=$5,birth_year=$6,foot=$7,bio=$8,photo=$9,video_url=$10,featured=$11,visible=$12,sort=$13 WHERE id=$14', [...v, id]);
  else await q('INSERT INTO players(name,slug,position,club,nationality,birth_year,foot,bio,photo,video_url,featured,visible,sort) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)', v);
  go(`${A}/players`, `${name} ${id ? 'saved' : 'added'}.`);
}
export async function deletePlayer(fd) {
  await requireUser(); const id = I(fd, 'id');
  await removeImage((await one('SELECT photo FROM players WHERE id=$1', [id]))?.photo);
  await q('DELETE FROM players WHERE id=$1', [id]);
  go(`${A}/players`, 'Player deleted.');
}
export async function togglePlayer(fd) { await requireUser(); await q('UPDATE players SET visible=1-visible WHERE id=$1', [I(fd, 'id')]); go(`${A}/players`); }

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
  let ok = 0; const errs = [];
  for (const f of files) {
    const [url, err] = await saveImage(f, 'gallery', 1800);
    if (url) { await q('INSERT INTO gallery(image,caption) VALUES($1,$2)', [url, caption || null]); ok++; } else if (err) errs.push(`${f.name}: ${err}`);
  }
  if (ok) go(`${A}/gallery`, `${ok} photo${ok > 1 ? 's' : ''} uploaded.${errs.length ? ' Skipped: ' + errs.join('; ') : ''}`);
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
  await q('UPDATE users SET password_hash=$1 WHERE id=$2', [bcrypt.hashSync(nw, 10), me.id]);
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
