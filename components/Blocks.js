import { MalawiSun, MalawiFlag } from '@/lib/ui';
import { src, initials } from '@/lib/site';

export function PageHero({ img, crumb, h1, lede, pos = 'center' }) {
  return (
    <section className="page-hero">
      <img className="bg" src={src(img)} alt="" style={{ objectPosition: pos }} />
      <MalawiSun className="mw-sun page-sun" />
      <div className="wrap">
        <div className="crumbs"><a href="/">Home</a> / {crumb}</div>
        <h1>{h1}</h1>
        <p className="lede">{lede}</p>
      </div>
    </section>
  );
}
export function CtaBand({ img, kicker, h, p, children }) {
  return (
    <section className="cta-band">
      <img className="bg" src={src(img)} alt="" />
      <MalawiSun className="mw-sun band-sun" />
      <div className="wrap">
        {kicker ? <div className="kicker">{kicker}</div> : null}
        <h2>{h}</h2><p>{p}</p>
        <div className="btns">{children}</div>
      </div>
    </section>
  );
}
export function PlayerCard({ p }) {
  const sub = [p.position, p.club].filter(Boolean).join(' · ') || 'TS Sports Agency';
  return (
    <a className="card" href={`/players/${p.slug}`} data-name={String(p.name).toLowerCase()} data-pos={p.position || ''}>
      {p.featured ? <span className="tag">Featured</span> : null}
      <div className="photo"><span className="initials">{initials(p.name)}</span>
        {p.photo ? <img src={src(p.photo)} alt={p.name} loading="lazy" /> : null}</div>
      <div className="meta"><h3>{p.name}</h3><span>{/malawi/i.test(p.nationality || '') ? <MalawiFlag className="mw-flag card-flag" /> : null}{sub}</span></div>
    </a>
  );
}
