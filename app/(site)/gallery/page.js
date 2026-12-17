import { q } from '@/lib/db';
import { getSettings, src } from '@/lib/site';
import { PageHero } from '@/components/Blocks';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Gallery', description: 'Photos from matches, trials, signings and events.' };

export default async function Gallery() {
  const S = await getSettings();
  const photos = await q('SELECT * FROM gallery ORDER BY sort, id DESC');
  return (
    <>
      <PageHero img={S.hero_about} crumb="Gallery" h1="Gallery" lede="Matches, trials, signings and moments from the agency and our players." pos="center 30%" />
      <section><div className="wrap">
        {photos.length ? (
          <>
            <div className="gallery">
              {photos.map((g) => (
                <a key={g.id} href={src(g.image)} data-caption={g.caption || ''}><img src={src(g.image)} alt={g.caption || 'TS Sports Agency photo'} loading="lazy" />{g.caption ? <span>{g.caption}</span> : null}</a>
              ))}
            </div>
            <dialog id="lightbox" aria-label="Photo viewer">
              <button className="lb-btn lb-close" aria-label="Close">×</button>
              <button className="lb-btn lb-prev" aria-label="Previous photo">‹</button>
              <button className="lb-btn lb-next" aria-label="Next photo">›</button>
              <figure style={{ margin: 0 }}><img src="" alt="" /><figcaption></figcaption></figure>
            </dialog>
          </>
        ) : (
          <div className="empty-state"><h3>Photos coming soon</h3><p style={{ marginTop: 12 }}>Follow us on Facebook for the latest from our players.</p>
            {S.facebook ? <a className="btn line" style={{ marginTop: 18 }} href={S.facebook} target="_blank" rel="noopener">Visit our Facebook</a> : null}</div>
        )}
      </div></section>
    </>
  );
}
