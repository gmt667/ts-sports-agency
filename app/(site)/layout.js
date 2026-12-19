import Script from 'next/script';

import Nav from '@/components/Nav';
import { q } from '@/lib/db';
import { getSettings, people, tel, wa, src, PHONE_KEYS, thisYear } from '@/lib/site';
import { MalawiFlag, SocialLinks } from '@/lib/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const S = await getSettings();
  return {
    title: { default: `${S.site_name} | FIFA-licensed football agents in Malawi`, template: `%s | ${S.site_name}` },
    description: S.hero_text,
    openGraph: { title: S.site_name, description: S.hero_text, images: [src(S.hero_home)] },
    icons: { icon: '/assets/img/favicon.png' },
  };
}

export default async function SiteLayout({ children }) {
  const S = await getSettings();
  const hasMatches = (await q('SELECT 1 FROM matches WHERE visible=1 LIMIT 1')).length > 0; // the link appears once there is something to show
  const nav = [['/', 'Home'], ['/about', 'About'], ['/services', 'Services'], ['/players', people(S)], ...(hasMatches ? [['/matches', 'Matches']] : []), ['/gallery', 'Gallery']];
  const Brand = () => S.logo
    ? <img className="logo wordmark" src={src(S.logo)} alt={S.site_name} />
    : <><span className="crest">TS</span><span><b>TS Sports</b><small>Agency · Malawi</small></span></>;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="/assets/css/style.css" />
        <link rel="stylesheet" href="/assets/css/motion.css" />
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('mo');setTimeout(function(){if(!window.__mo)document.documentElement.classList.remove('mo')},4000)" }} />
        <noscript><style>{".mo [data-rv],.mo .w>i{opacity:1!important;transform:none!important}"}</style></noscript>
      </head>
      <body>
        <div className="mw-stripe" aria-hidden="true"><i></i><i></i><i></i></div>
        <div className="topbar"><div className="wrap">
          <span className="hide-sm tb-left"><MalawiFlag />{S.tagline}</span>
          <span className="tb-right"><SocialLinks S={S} className="socials tb-soc hide-sm" /><a href={tel(S.phone_1)}>{S.phone_1}</a><span className="hide-sm"> &nbsp;|&nbsp; </span><a className="hide-sm" href={`mailto:${S.email}`}>{S.email}</a></span>
        </div></div>
        <header className="site"><div className="wrap">
          <a className="brand" href="/" aria-label={`${S.site_name} home`}><Brand /></a>
          <button className="menu-btn" aria-label="Open menu" aria-expanded="false"><span></span></button>
          <nav className="main" aria-label="Main"><Nav items={nav} /></nav>
        </div></header>
        <main>{children}</main>
        <footer><div className="mw-stripe" aria-hidden="true"><i></i><i></i><i></i></div><div className="wrap">
          <div className="foot">
            <div>
              <a className="brand" href="/"><Brand /></a>
              <p>FIFA-licensed football agents representing Malawian players and connecting them with clubs at home and abroad.</p>
              <SocialLinks S={S} className="socials foot-soc" />
            </div>
            <div><h4>Pages</h4><ul>
              <li><a href="/">Home</a></li><li><a href="/about">About</a></li><li><a href="/services">Services</a></li>
              <li><a href="/players">{people(S)}</a></li>{hasMatches ? <li><a href="/matches">Matches</a></li> : null}<li><a href="/gallery">Gallery</a></li><li><a href="/contact">Contact</a></li>
            </ul></div>
            <div><h4>Get in touch</h4><ul>
              {PHONE_KEYS.filter((k) => S[k]).map((k) => <li key={k}><a href={tel(S[k])}>{S[k]}</a></li>)}
              <li><a href={`mailto:${S.email}`}>{S.email}</a></li>
              <li style={{ whiteSpace: 'pre-line' }}>{S.address}</li>
            </ul></div>
          </div>
          <div className="legal"><span>© {thisYear()} {S.site_name}. All rights reserved.</span><span className="proud"><MalawiFlag />Proudly Malawian</span><span>Agents licensed under the FIFA Football Agent Regulations</span></div>
        </div></footer>
        {S.whatsapp ? (
          <a className="wa-float" href={wa(S.whatsapp)} target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
            <svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 3a13 13 0 00-11.2 19.6L3 29l6.6-1.7A13 13 0 1016 3zm0 23.6a10.6 10.6 0 01-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1116 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 01-4.3-3.8c-.3-.6.3-.5.9-1.7a.6.6 0 000-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 00-.9.4 3.7 3.7 0 00-1.1 2.7 6.4 6.4 0 001.3 3.4 14.7 14.7 0 005.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 002.2-1.6 2.8 2.8 0 00.2-1.6c-.1-.1-.3-.2-.6-.4z" /></svg>
          </a>
        ) : null}
        <Script src="/assets/js/site.js" strategy="afterInteractive" />
        <Script src="/assets/js/motion.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
