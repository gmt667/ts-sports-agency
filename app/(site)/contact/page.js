import { getSettings, tel, wa, PHONE_KEYS } from '@/lib/site';
import { SocialLinks } from '@/lib/ui';
import { PageHero } from '@/components/Blocks';
import ContactForm from './Form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Contact', description: 'Contact TS Sports Agency in Lilongwe, Malawi.' };

const Svg = ({ d }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={d} /></svg>;

export default async function Contact({ searchParams }) {
  const S = await getSettings();
  const initial = {
    name: '', phone: '', email: '', type: ['player', 'club', 'parent', 'other'].includes(searchParams.type) ? searchParams.type : 'player',
    message: searchParams.player ? `I would like more information about ${String(searchParams.player).slice(0, 120)}.` : '',
  };
  return (
    <>
      <PageHero img={S.hero_players} crumb="Contact" h1={<>Talk to<br />an agent</>} lede="Players looking for representation, clubs looking for talent, or parents with questions: we’re ready to talk." pos="75% 30%" />
      <section><div className="wrap contact-grid">
        <div>
          <div className="kicker">Reach us directly</div>
          <h2 style={{ marginBottom: 40 }}>Contact details</h2>
          <div className="c-item"><span className="ico"><Svg d="M5 3h4l2 5-2.5 1.5a11 11 0 005 5L15 12l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z" /></span><div><h4>Phone</h4>
            {PHONE_KEYS.filter((k) => S[k]).map((k) => <a key={k} href={tel(S[k])}>{S[k]}</a>)}</div></div>
          {S.whatsapp ? <div className="c-item"><span className="ico"><Svg d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z" /></span><div><h4>WhatsApp</h4><a href={wa(S.whatsapp)} target="_blank" rel="noopener">{S.whatsapp}</a></div></div> : null}
          <div className="c-item"><span className="ico"><Svg d="M3 5h18v14H3z M3 6l9 7 9-7" /></span><div><h4>Email</h4><a href={`mailto:${S.email}`}>{S.email}</a></div></div>
          <div className="c-item"><span className="ico"><Svg d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z M9.5 9a2.5 2.5 0 105 0 2.5 2.5 0 10-5 0" /></span><div><h4>Postal address</h4><address style={{ whiteSpace: 'pre-line' }}>{S.address}</address></div></div>
          <div className="follow"><h4>Follow us</h4><SocialLinks S={S} className="socials big-soc" /></div>
        </div>
        <ContactForm initial={initial} />
      </div></section>
      <section style={{ paddingTop: 0 }}><div className="wrap">
        <div className="kicker">Who we work with</div>
        <h2 style={{ marginBottom: 44 }}>How we can help you</h2>
        <div className="who">
          <div><h3>Players</h3><p>Looking for an agent? Tell us your age, position and current club, and we’ll arrange a conversation.</p></div>
          <div><h3>Clubs and scouts</h3><p>Ask for profiles, footage and availability of any player we represent.</p></div>
          <div><h3>Parents and guardians</h3><p>Questions about representation for a young player? We’ll explain how it works.</p></div>
        </div>
      </div></section>
    </>
  );
}
