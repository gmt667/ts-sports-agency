import { q } from '@/lib/db';
import { getSettings, pairs, initials, src } from '@/lib/site';
import { Paras, SocialSvg, SOCIAL_NAMES } from '@/lib/ui';
import { PageHero, CtaBand } from '@/components/Blocks';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { const S = await getSettings(); return { title: 'About', description: S.about_intro }; }

export default async function About() {
  const S = await getSettings();
  const team = await q('SELECT * FROM team WHERE visible=1 ORDER BY sort,id');
  return (
    <>
      <PageHero img={S.hero_about} crumb="About" h1={<>Who<br />we are</>} lede={S.about_intro} pos="60% 30%" />
      <section><div className="wrap split">
        <div>
          <div className="kicker">Our story</div>
          <h2>Built for Malawian players</h2>
          <div className="lede" style={{ marginTop: 26 }}><Paras text={S.about_story} /></div>
        </div>
        <div className="fifa-box">
          <div className="seal"><span><b>2023</b>FIFA<br />FFAR</span></div>
          <div><h3>{S.fifa_title}</h3><p style={{ color: 'var(--muted)', marginTop: 12 }}>{S.fifa_text}</p></div>
        </div>
      </div></section>

      <section style={{ paddingTop: 0 }}><div className="wrap">
        <div className="kicker">Our approach</div>
        <h2 style={{ marginBottom: 50 }}>Three things we never compromise</h2>
        <div className="principles">
          {pairs(S.principles).map(([t, d], i) => <div key={i}><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </div></section>

      {team.length ? (
        <section style={{ paddingTop: 0 }}><div className="wrap">
          <div className="section-head"><div><div className="kicker">Leadership</div><h2>Meet the team</h2></div></div>
          <div className="team">
            {team.map((t) => {
              const links = [['x', t.x_url], ['facebook', t.facebook_url], ['instagram', t.instagram_url]].filter(([, u]) => u);
              return (
                <article className="person" key={t.id}>
                  <div className="photo"><span className="initials">{initials(t.name)}</span>{t.photo ? <img src={src(t.photo)} alt={t.name} /> : null}</div>
                  <span className="role">{t.role}</span><h3>{t.name}</h3><p>{t.bio}</p>
                  {links.length || t.x_name ? (
                    <div className="person-soc">
                      {links.map(([k, u]) => <a key={k} className={`soc soc-${k}`} href={u} target="_blank" rel="noopener" title={`${t.name} on ${SOCIAL_NAMES[k]}`} aria-label={`${t.name} on ${SOCIAL_NAMES[k]}`}><SocialSvg k={k} /></a>)}
                      {t.x_name ? (t.x_url
                        ? <a className="x-name" href={t.x_url} target="_blank" rel="noopener">{t.x_name} on X</a>
                        : <span className="x-name"><span className="soc soc-x mini" aria-hidden="true"><SocialSvg k="x" /></span>{t.x_name} on X</span>) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div></section>
      ) : null}
      <CtaBand img={S.hero_home} h="Want us in your corner?" p="Speak directly with one of our licensed agents."><a className="btn" href="/contact">Contact the agency</a></CtaBand>
    </>
  );
}
