import { q } from '@/lib/db';
import { getSettings, people, POSITIONS, POSITION_PLURALS } from '@/lib/site';
import { PageHero, CtaBand, PlayerCard } from '@/components/Blocks';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { const S = await getSettings(); return { title: people(S), description: `The footballers represented by ${S.site_name}.` }; }

export default async function Players() {
  const S = await getSettings();
  const players = await q('SELECT * FROM players WHERE visible=1 ORDER BY featured DESC, sort, name');
  const have = new Set(players.map((p) => p.position).filter(Boolean));
  const low = people(S, true, true);
  const clubs = players.filter((p) => p.kind === 'club'), persons = players.filter((p) => p.kind !== 'club');
  if (clubs.length) have.add('Club');
  const who = clubs.length ? 'footballers, coaches and clubs' : 'footballers and coaches';
  const groups = [['Players and coaches', persons], ['Clubs', clubs]].filter(([, l]) => l.length);
  return (
    <>
      <PageHero img={S.hero_home} crumb={people(S)} h1={<>Our<br />{low}</>} lede={`The ${who} ${S.site_name} represents. Select a name to see the full profile.`} pos="center 40%" />
      <section><div className="wrap">
        <div className="roster-tools">
          <div className="row">
            <label className="search" aria-label={`Search ${low}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg><input id="q" type="search" placeholder="Search by name" /></label>
            <span className="count" id="count"></span>
          </div>
          {have.size ? (
            <div className="chips" role="group" aria-label="Filter by position or type">
              <button className="chip" data-pos="" aria-pressed="true">All</button>
              {[...POSITIONS, 'Coach', 'Club'].filter((p) => have.has(p)).map((p) => <button key={p} className="chip" data-pos={p} aria-pressed="false">{POSITION_PLURALS[p] || p}</button>)}
            </div>
          ) : null}
        </div>
        <div id="roster" data-word={people(S, false, true)} data-words={low}>
          {groups.map(([title, list]) => (
            <div className="roster-group" key={title}>
              {groups.length > 1 ? <h2 className="roster-title">{title}</h2> : null}
              <div className="roster">{list.map((p) => <PlayerCard key={p.id} p={p} />)}</div>
            </div>
          ))}
        </div>
        <p className="empty" id="empty">Nobody matches that search.</p>
      </div></section>
      <CtaBand img={S.hero_players} kicker="For clubs and scouts" h={`Interested in one of our ${low}?`} p="Ask us for profiles, match footage and availability."><a className="btn" href="/contact?type=club">Request a profile</a></CtaBand>
    </>
  );
}
