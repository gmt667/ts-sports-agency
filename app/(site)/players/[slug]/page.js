import { notFound } from 'next/navigation';
import { q, one } from '@/lib/db';
import { getSettings, people, initials, src, youtubeEmbed, thisYear } from '@/lib/site';
import { MalawiFlag, Paras } from '@/lib/ui';
import { PlayerCard, VideoItem } from '@/components/Blocks';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const S = await getSettings();
  const p = await one('SELECT * FROM players WHERE slug=$1 AND visible=1', [params.slug]);
  if (!p) return { title: 'Not found' };
  return { title: p.name, description: `${p.name}${p.position ? ', ' + p.position : ''} — represented by ${S.site_name}.`, openGraph: p.photo ? { images: [src(p.photo)] } : undefined };
}

export default async function Player({ params }) {
  const S = await getSettings();
  const p = await one('SELECT * FROM players WHERE slug=$1 AND visible=1', [params.slug]);
  if (!p) notFound();
  const club = p.kind === 'club';
  const facts = (club ? [['League', p.league], ['Based in', p.location], ['Country', p.nationality]] : [['Position', p.position], ['Club', p.club], ['Nationality', p.nationality], ['Age', p.birth_year ? String(thisYear() - p.birth_year) : null], ['Preferred foot', p.foot]]).filter(([, v]) => v);
  const video = youtubeEmbed(p.video_url);
  const more = await q('SELECT * FROM players WHERE visible=1 AND id<>$1 ORDER BY random() LIMIT 4', [p.id]);
  const videos = await q('SELECT * FROM client_videos WHERE client_id=$1 ORDER BY id DESC', [p.id]);
  const low = people(S, true, true);
  return (
    <>
      <section style={{ paddingTop: 80 }}><div className="wrap">
        <a className="back" href="/players">← All {low}</a>
        <div className="profile">
          <div className={`shot${club && p.photo ? ' club-logo' : ''}`}><span className="initials">{initials(p.name)}</span>{p.photo ? <img src={src(p.photo)} alt={p.name} /> : null}</div>
          <div>
            <div className="kicker">Represented by TS Sports Agency</div>
            <h1>{p.name}</h1>
            {facts.length ? <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{['Nationality', 'Country'].includes(k) && /malawi/i.test(v) ? <MalawiFlag className="mw-flag dd-flag" /> : null}{v}</dd></div>)}</dl> : null}
            {p.bio ? <div className="lede"><Paras text={p.bio} /></div> : null}
            <div className="btns" style={{ marginTop: 28 }}>
              <a className="btn" href={`/contact?type=club&player=${encodeURIComponent(p.name)}`}>Enquire about {club ? p.name : p.name.split(' ')[0]}</a>
              {p.website ? <a className="btn line" href={p.website} target="_blank" rel="noopener">Visit club website</a> : null}
              {p.video_url && !video ? <a className="btn line" href={p.video_url} target="_blank" rel="noopener">{club ? 'Watch video' : 'Watch highlights'}</a> : null}
            </div>
            {video ? <div className="video"><iframe src={video} title={`${p.name} video`} allowFullScreen loading="lazy" /></div> : null}
          </div>
        </div>
      </div></section>
      {videos.length ? (
        <section style={{ paddingTop: 0 }}><div className="wrap">
          <div className="section-head"><h2>Videos</h2></div>
          <div className="videos">{videos.map((v) => <VideoItem key={v.id} v={v} />)}</div>
        </div></section>
      ) : null}
      {more.length ? (
        <section style={{ paddingTop: 0 }}><div className="wrap">
          <div className="section-head"><div><div className="kicker">More {low}</div><h2>Also represented</h2></div></div>
          <div className="featured">{more.map((r) => <PlayerCard key={r.id} p={r} />)}</div>
        </div></section>
      ) : null}
    </>
  );
}
