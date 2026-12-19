import { getSettings, getMatches } from '@/lib/site';
import { PageHero, MatchCard } from '@/components/Blocks';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Matches', description: 'Upcoming matches and results.' };

export default async function Matches() {
  const S = await getSettings();
  const { upcoming, results } = await getMatches(30, 30);
  return (
    <>
      <PageHero img={S.hero_about} crumb="Matches" h1="Matches" lede="Upcoming games and the latest results." pos="center 30%" />
      {[['Upcoming matches', upcoming, 'No upcoming matches at the moment.'], ['Results', results, 'No results yet.']].map(([t, list, none], i) => (
        <section key={t} style={i ? { paddingTop: 0 } : undefined}><div className="wrap">
          <div className="section-head"><h2>{t}</h2></div>
          {list.length ? <div className="matches">{list.map((m) => <MatchCard key={m.id} m={m} />)}</div> : <p className="lede">{none}</p>}
        </div></section>
      ))}
    </>
  );
}
