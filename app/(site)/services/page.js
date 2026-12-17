import { q } from '@/lib/db';
import { getSettings, pairs, tel } from '@/lib/site';
import { Icon } from '@/lib/ui';
import { PageHero, CtaBand } from '@/components/Blocks';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Services', description: 'Contract negotiation, transfers, trials, legal advice and more for Malawian footballers.' };

export default async function Services() {
  const S = await getSettings();
  const services = await q('SELECT * FROM services WHERE visible=1 ORDER BY sort,id');
  return (
    <>
      <PageHero img={S.hero_players} crumb="Services" h1={<>What we<br />do</>} lede="Every service is set out in our representation agreement and delivered in line with the FIFA Football Agent Regulations." pos="70% 30%" />
      <section><div className="wrap">
        <div className="section-head"><div><div className="kicker">Our services</div><h2>{services.length} ways we work for you</h2></div></div>
        <div className="svc-grid">
          {services.map((s) => <div className="svc" key={s.id}><Icon k={s.icon} /><h3>{s.title}</h3><p>{s.description}</p></div>)}
        </div>
      </div></section>
      <section style={{ paddingTop: 0 }}><div className="wrap">
        <div className="kicker">How it works</div>
        <h2 style={{ marginBottom: 54 }}>From pitch to contract</h2>
        <ol className="steps">{pairs(S.steps).map(([t, d], i) => <li key={i}><h4>{t}</h4><p>{d}</p></li>)}</ol>
      </div></section>
      <CtaBand img={S.hero_about} h="Need one of these services?" p="Tell us about your situation and an agent will get back to you.">
        <a className="btn" href="/contact">Send an enquiry</a>
        {S.phone_2 ? <a className="btn line" href={tel(S.phone_2)}>Call {S.phone_2}</a> : null}
      </CtaBand>
    </>
  );
}
