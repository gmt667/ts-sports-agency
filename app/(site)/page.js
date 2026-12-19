import { q } from '@/lib/db';
import { getSettings, getMatches, people, tel } from '@/lib/site';
import { MalawiSun, MalawiFlag, Icon } from '@/lib/ui';
import { CtaBand, PlayerCard, MatchCard } from '@/components/Blocks';
import { src } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const S = await getSettings();
  const [[c1], [c2], [c3], services, team, featured] = await Promise.all([
    q('SELECT count(*)::int n FROM players WHERE visible=1'),
    q(`SELECT count(*)::int n FROM team WHERE visible=1 AND role ILIKE '%agent%'`),
    q('SELECT count(*)::int n FROM services WHERE visible=1'),
    q('SELECT title FROM services WHERE visible=1 ORDER BY sort,id'),
    q('SELECT name, role FROM team WHERE visible=1 ORDER BY sort,id'),
    q(`SELECT * FROM players WHERE visible=1 ORDER BY featured DESC, (COALESCE(photo,'')<>'') DESC, sort, id LIMIT 4`),
  ]);
  const { upcoming, results } = await getMatches(3, 3);
  const agents = team.filter((t) => /agent/i.test(t.role || '')).map((t) => t.name);
  const scouts = team.filter((t) => /scout/i.test(t.role || '')).map((t) => t.name);
  const auto = ((agents.length ? 'Led by FIFA-licensed agent' + (agents.length > 1 ? 's ' : ' ') + agents.join(' and ') : '') +
    (scouts.length ? (agents.length ? ', with ' : 'With ') + 'chief scout ' + scouts.join(' and ') + ' finding talent across the country' : '')).trim();
  const agentsLine = S.agents_line || (auto ? auto + '.' : '');
  const pl = people(S), plLow = people(S, true, true);
  return (
    <>
      <section className="hero">
        <img className="bg" src={src(S.hero_home)} alt="" />
        <MalawiSun className="mw-sun hero-sun" />
        <div className="wrap">
          <div className="badge"><MalawiFlag />{S.tagline}</div>
          <h1>{S.hero_line1} <em>{S.hero_outline}</em> {S.hero_line2}</h1>
          <p className="lede">{S.hero_text}</p>
          <div className="btns"><a className="btn" href="/contact">Talk to an agent</a><a className="btn line" href="/players">Meet our {plLow}</a></div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true"><div className="track">
        {[0, 1].flatMap((r) => services.map((s, i) => <span key={`${r}-${i}`}>{s.title}<MalawiSun className="tick-sun" /></span>))}
      </div></div>

      <section><div className="wrap"><div className="stats">
        <div><b>{c2.n}</b><span>FIFA-licensed agents</span></div>
        <div><b>{c1.n}</b><span>{pl} represented</span></div>
        <div><b>{c3.n}</b><span>Services per {people(S, false, true)}</span></div>
        <div><b>{S.stat_scouts}</b><span>{S.stat_scouts_label}</span></div>
      </div></div></section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap split">
          <div className="media"><img src={src(S.hero_about)} alt="" /></div>
          <div>
            <div className="kicker">The agency</div>
            <h2>A pioneering agency for Malawian football</h2>
            <p className="quote">{S.motto}</p>
            <p className="lede">{agentsLine}</p>
            <a className="btn line" href="/about" style={{ marginTop: 14 }}>About the agency</a>
          </div>
        </div>
      </section>

      {featured.length ? (
        <section style={{ paddingTop: 0 }}><div className="wrap">
          <div className="section-head">
            <div><div className="kicker">Our {plLow}</div><h2>Our {pl}</h2></div>
            <a className="btn line" href="/players">All {c1.n} {plLow}</a>
          </div>
          <div className="featured">{featured.map((p) => <PlayerCard key={p.id} p={p} />)}</div>
        </div></section>
      ) : null}

      {[['Upcoming matches', upcoming], ['Latest results', results]].filter(([, l]) => l.length).map(([t, l]) => (
        <section key={t} style={{ paddingTop: 0 }}><div className="wrap">
          <div className="section-head"><h2>{t}</h2><a className="btn line" href="/matches">All matches</a></div>
          <div className="matches">{l.map((m) => <MatchCard key={m.id} m={m} />)}</div>
        </div></section>
      ))}

      <section style={{ paddingTop: 0 }}><div className="wrap">
        <div className="section-head"><div><div className="kicker">Explore</div><h2>Where to next</h2></div></div>
        <div className="grid-3">
          <a className="link-card" href="/services"><Icon k="pen" /><h3>Our services</h3><p>From contract negotiation to trials and transfers, all under FIFA regulations.</p><span className="go">View services</span></a>
          <a className="link-card" href="/gallery"><Icon k="star" /><h3>Gallery</h3><p>Photos from matches, trials, signings and agency events.</p><span className="go">Open the gallery</span></a>
          <a className="link-card" href="/contact"><Icon k="chat" /><h3>Get represented</h3><p>Players, parents and clubs: call, email or send an enquiry and an agent will reply.</p><span className="go">Contact us</span></a>
        </div>
      </div></section>

      <CtaBand img={S.hero_players} kicker="Ready for the next level?" h="Your career deserves an agent"
        p={`Call us on ${S.phone_1}${S.phone_2 ? ' or ' + S.phone_2 : ''}, or send an enquiry online.`}>
        <a className="btn" href="/contact">Send an enquiry</a><a className="btn line" href={tel(S.phone_1)}>Call now</a>
      </CtaBand>
    </>
  );
}
