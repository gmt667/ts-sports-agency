'use server';
import { q } from '@/lib/db';
import { clientIp } from '@/lib/auth';

const ENQUIRY_TYPES = { player: 'Player looking for representation', club: 'Club or scout', parent: 'Parent or guardian', other: 'Other' };

export async function sendEnquiry(prev, fd) {
  const f = (k) => String(fd.get(k) || '').trim();
  const v = { name: f('name'), phone: f('phone'), email: f('email'), type: f('type'), message: f('message') };
  const errors = [];
  if (fd.get('website')) errors.push('Spam check failed.');
  if (v.name.length < 2) errors.push('Enter your name.');
  if (!v.phone && !v.email) errors.push('Give us a phone number or email so we can reply.');
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.push('That email address doesn’t look right.');
  if (v.message.length < 5) errors.push('Write a short message.');
  if (!ENQUIRY_TYPES[v.type]) v.type = 'other';
  const ip = clientIp();
  if (!errors.length) {
    const [r] = await q(`SELECT count(*)::int n FROM enquiries WHERE ip=$1 AND created_at > now() - interval '30 seconds'`, [ip]);
    if (r.n) errors.push('Please wait a moment before sending another enquiry.');
  }
  if (errors.length) return { errors, sent: false, values: v };
  await q('INSERT INTO enquiries(name,phone,email,type,message,ip) VALUES($1,$2,$3,$4,$5,$6)',
    [v.name.slice(0, 120), v.phone.slice(0, 40), v.email.slice(0, 160), ENQUIRY_TYPES[v.type], v.message.slice(0, 4000), ip]);
  return { errors: [], sent: true, values: { name: '', phone: '', email: '', type: 'player', message: '' } };
}
