import PATHS from './socialpaths.json';

export const SOCIAL_NAMES = { facebook: 'Facebook', x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp' };
import { wa } from './site';

export function SocialSvg({ k }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={PATHS[k][0]} /></svg>;
}
export function socials(S) {
  return Object.entries(SOCIAL_NAMES).map(([k, n]) => [k, n, k === 'whatsapp' ? (S.whatsapp ? wa(S.whatsapp) : '') : S[k] || '']);
}
export function SocialLinks({ S, className = 'socials' }) {
  return (
    <div className={className}>
      {socials(S).map(([k, n, u]) => u
        ? <a key={k} className={`soc soc-${k}`} href={u} target="_blank" rel="noopener" aria-label={n} title={n}><SocialSvg k={k} /></a>
        : <span key={k} className={`soc soc-${k} is-off`} role="img" aria-label={`${n} (coming soon)`} title={`${n} — coming soon`}><SocialSvg k={k} /></span>)}
    </div>
  );
}

/** The red rising sun from the Malawi flag: a half disc with 31 rays. */
export function MalawiSun({ className = 'mw-sun', color = '#CE1126' }) {
  const cx = 100, cy = 100, r = 30; let d = `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}Z`;
  for (let i = 0; i < 31; i++) {
    const a = ((180 - (i + 0.5) * 180 / 31) * Math.PI) / 180, w = (2.2 * Math.PI) / 180, r1 = r + 6, r2 = r + 58;
    const p = [[cx + r1 * Math.cos(a - w), cy - r1 * Math.sin(a - w)], [cx + r2 * Math.cos(a), cy - r2 * Math.sin(a)], [cx + r1 * Math.cos(a + w), cy - r1 * Math.sin(a + w)]];
    d += `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}L${p[1][0].toFixed(1)} ${p[1][1].toFixed(1)}L${p[2][0].toFixed(1)} ${p[2][1].toFixed(1)}Z`;
  }
  return <svg className={className} viewBox="0 0 200 100" aria-hidden="true"><path fill={color} d={d} /></svg>;
}
export function MalawiFlag({ className = 'mw-flag' }) {
  let rays = '';
  for (let i = 0; i < 31; i++) {
    const a = 180 - (i + 0.5) * 180 / 31, rad = (x) => (x * Math.PI) / 180;
    const pt = (rr, ang) => `${(rr * Math.cos(rad(ang))).toFixed(1)} ${(-rr * Math.sin(rad(ang))).toFixed(1)}`;
    rays += `M${pt(36, a - 2.2)}L${pt(70, a)}L${pt(36, a + 2.2)}Z`;
  }
  return (
    <svg className={className} viewBox="0 0 30 20" role="img" aria-label="Flag of Malawi">
      <rect width="30" height="20" fill="#339E35" /><rect width="30" height="13.33" fill="#CE1126" /><rect width="30" height="6.67" fill="#000" />
      <g transform="translate(15 6.2) scale(.075)"><path fill="#CE1126" d="M-30 0A30 30 0 0 1 30 0Z" /><path fill="#CE1126" d={rays} /></g>
    </svg>
  );
}

const ICONS = {
  pen: 'M10 6h20l8 8v28H10z M30 6v8h8M16 22h16M16 29h16M16 36h9',
  shake: 'M4 16l8-4 10 4 6-3 16 5v10l-8 4 M4 16v12l10 8 6 4 4-2 4 2 4-3 4 1 2-4-12-10 M22 16l-6 6 3 3 7-4',
  scale: 'M24 6v36M14 42h20M8 12h32 M8 12l-6 14a6 6 0 0012 0zM40 12l-6 14a6 6 0 0012 0z',
  brief: 'M5 14h38v26H5z M17 14V8h14v6M5 25h38',
  plane: 'M4 26l40-16-10 32-8-12-14-2z M26 30l18-20',
  cone: 'M24 4l12 34H12z M6 42h36M17 24h14M15 31h18',
  link: 'M6 24a8 8 0 1016 0 8 8 0 10-16 0 M26 24a8 8 0 1016 0 8 8 0 10-16 0 M22 24h4',
  chat: 'M6 8h36v24H20l-10 8v-8H6z M14 18h20M14 24h12',
  users: 'M11 16a7 7 0 1014 0 7 7 0 10-14 0 M4 40c0-8 6-13 14-13s14 5 14 13 M29 14a5 5 0 1010 0 5 5 0 10-10 0 M34 25c6 0 10 4 10 11',
  meet: 'M6 20h36v6H6z M10 26v14M38 26v14 M11 11a5 5 0 1010 0 5 5 0 10-10 0 M27 11a5 5 0 1010 0 5 5 0 10-10 0',
  ball: 'M4 24a20 20 0 1040 0 20 20 0 10-40 0 M24 14l8 6-3 10H19l-3-10z M24 4v10M32 20l10-4M29 30l6 9M19 30l-6 9M16 20L6 16',
  star: 'M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z',
  shield: 'M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z M17 24l5 5 9-10',
  globe: 'M4 24a20 20 0 1040 0 20 20 0 10-40 0 M4 24h40M24 4c6 6 8 13 8 20s-2 14-8 20c-6-6-8-13-8-20s2-14 8-20z',
};
export function Icon({ k, className = 'ico' }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={ICONS[k] || ''} /></svg>;
}

/** Paragraphs from text separated by blank lines. */
export function Paras({ text }) {
  return String(text || '').trim().split(/\n\s*\n/).filter(Boolean).map((p, i) => (
    <p key={i}>{p.trim().split('\n').map((l, j, a) => <span key={j}>{l}{j < a.length - 1 && <br />}</span>)}</p>
  ));
}
export function Lines({ text }) {
  const a = String(text || '').split('\n');
  return a.map((l, i) => <span key={i}>{l}{i < a.length - 1 && <br />}</span>);
}
