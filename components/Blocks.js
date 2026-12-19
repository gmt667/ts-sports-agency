import { MalawiSun, MalawiFlag } from '@/lib/ui';
import { src, initials, fmtDate, youtubeEmbed } from '@/lib/site';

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
  const club = p.kind === 'club';
  const sub = (club ? [p.league || 'Club', p.location] : [p.position, p.club]).filter(Boolean).join(' · ') || 'TS Sports Agency';
  return (
    <a className="card" href={`/players/${p.slug}`} data-name={String(p.name).toLowerCase()} data-pos={club ? 'Club' : p.position || ''}>
      {p.featured ? <span className="tag">Featured</span> : null}
      <div className={`photo${club && p.photo ? ' club-logo' : ''}`}><span className="initials">{initials(p.name)}</span>
        {p.photo ? <img src={src(p.photo)} alt={p.name} loading="lazy" /> : null}</div>
      <div className="meta"><h3>{p.name}</h3><span>{/malawi/i.test(p.nationality || '') ? <MalawiFlag className="mw-flag card-flag" /> : null}{sub}</span></div>
    </a>
  );
}

function Side({ name, logo }) {
  return <div className="side"><span className="crest-box">{logo ? <img src={src(logo)} alt="" loading="lazy" /> : initials(name)}</span><b>{name}</b></div>;
}
export function MatchCard({ m }) {
  const [day, time] = fmtDate(m.kickoff, true).split(', ');
  const played = m.status === 'result';
  return (
    <article className="match">
      <div className="match-top"><span>{m.competition || 'Match'}</span><span>{day}</span></div>
      <div className="match-row">
        <Side name={m.home} logo={m.home_logo} />
        <div className="score">{played ? <>{m.home_score}<i>–</i>{m.away_score}</> : <small>{m.status === 'postponed' ? 'Postponed' : time}</small>}</div>
        <Side name={m.away} logo={m.away_logo} />
      </div>
      {m.venue ? <div className="match-venue">{m.venue}</div> : null}
    </article>
  );
}
export function VideoItem({ v }) {
  const yt = youtubeEmbed(v.url), file = /\.(mp4|webm|mov)(\?|$)/i.test(v.url), title = v.title || 'Video';
  return (
    <div>
      {yt ? <div className="video"><iframe src={yt} title={title} allowFullScreen loading="lazy" /></div>
        : file ? <div className="video"><video src={v.url} controls preload="metadata" playsInline /></div>
          : <a className="video video-link" href={v.url} target="_blank" rel="noopener"><span>▶ Watch video</span></a>}
      {v.title ? <p className="video-title">{v.title}</p> : null}
    </div>
  );
}
