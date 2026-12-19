import { requireUser } from '@/lib/auth';
import { getSettings, src } from '@/lib/site';
import { q } from '@/lib/db';
import { logout } from '../actions';
import AdminNav from '@/components/AdminNav';

export const dynamic = 'force-dynamic';

const MENU = [
  ['/admin', 'Dashboard', 'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z'],
  ['/admin/players', 'Clients', 'M3 12a9 9 0 1018 0 9 9 0 10-18 0 M12 7l4 3-1.5 5h-5L8 10z'],
  ['/admin/matches', 'Matches', 'M4 5h16v16H4z M4 10h16M8 3v4M16 3v4'],
  ['/admin/clubs', 'Football teams', 'M12 3l8 3v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z'],
  ['/admin/team', 'Agency team', 'M5 8a4 4 0 108 0 4 4 0 10-8 0 M2 21c0-4 3-7 7-7s7 3 7 7 M14 7a3 3 0 106 0 3 3 0 10-6 0 M17 13c3 0 5 2 5 6'],
  ['/admin/services', 'Services', 'M5 3h10l4 4v14H5z M9 12h6M9 16h6'],
  ['/admin/gallery', 'Gallery', 'M3 4h18v16H3z M7 10a2 2 0 104 0 2 2 0 10-4 0 M21 16l-5-5-9 9'],
  ['/admin/social', 'Social posts', 'M15 5a3 3 0 106 0 3 3 0 10-6 0 M3 12a3 3 0 106 0 3 3 0 10-6 0 M15 19a3 3 0 106 0 3 3 0 10-6 0 M8.6 10.5l6.8-4M8.6 13.5l6.8 4'],
  ['/admin/enquiries', 'Enquiries', 'M3 5h18v14H3z M3 6l9 7 9-7'],
  ['/admin/settings', 'Site settings', 'M9 12a3 3 0 106 0 3 3 0 10-6 0 M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1'],
  ['/admin/account', 'My account', 'M8 8a4 4 0 108 0 4 4 0 10-8 0 M4 21c0-4 4-7 8-7s8 3 8 7'],
];

export default async function Panel({ children }) {
  const me = await requireUser();
  const S = await getSettings();
  const [{ n: unread }] = await q('SELECT count(*)::int n FROM enquiries WHERE is_read=0');
  return (
    <div className="shell">
      <input type="checkbox" id="navtoggle" hidden />
      <aside className="side" id="side">
        <a className="logo" href="/admin"><span><img src={src(S.logo || 'assets/img/logo-crest.png')} alt="TS Sports Agency" style={{ height: 34, width: 'auto' }} /><small>Admin panel</small></span></a>
        <AdminNav menu={MENU} unread={unread} />
        <a className="btn side-btn" href="/admin/players?new=player">+ Add new client</a>
      </aside>
      <div className="main">
        <header className="bar">
          <label className="burger" htmlFor="navtoggle" aria-label="Menu">☰</label>
          <h1>Admin</h1>
          <div className="bar-r">
            <a href="/" target="_blank" rel="noopener" className="ghost">View website ↗</a>
            <span className="who">{me.name || me.username}</span>
            <form action={logout} style={{ display: 'inline' }}><button className="ghost">Log out</button></form>
          </div>
        </header>
        <div className="content">
          {S.default_password === '1' ? <div className="note warn">You are still using the default password. <a href="/admin/account">Change it now</a> before the site goes live.</div> : null}
          {children}
        </div>
      </div>
    </div>
  );
}
