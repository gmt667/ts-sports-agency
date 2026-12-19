import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { KINDS, initials, src, fmtDate } from '@/lib/site';
import Note from '@/components/Note';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard({ searchParams }) {
  await requireUser();
  const [[a], [b], [c], [d], recent, players] = await Promise.all([
    q(`SELECT count(*)::int n, count(*) FILTER (WHERE COALESCE(photo,'')='')::int nophoto, count(*) FILTER (WHERE kind='club')::int clubs FROM players`),
    q('SELECT count(*) FILTER (WHERE is_read=0)::int n, count(*)::int total FROM enquiries'),
    q('SELECT count(*)::int n FROM gallery'),
    q('SELECT (SELECT count(*) FROM team)::int n, (SELECT count(*) FROM services)::int s'),
    q('SELECT * FROM enquiries ORDER BY id DESC LIMIT 6'),
    q('SELECT * FROM players ORDER BY id DESC LIMIT 6'),
  ]);
  const stats = [
    ['Clients', a.n, `${a.clubs} club${a.clubs === 1 ? '' : 's'} · ${a.nophoto} without a photo`, '/admin/players'],
    ['New enquiries', b.n, `${b.total} in total`, '/admin/enquiries'],
    ['Gallery photos', c.n, 'Shown on the Gallery page', '/admin/gallery'],
    ['Team members', d.n, `${d.s} services listed`, '/admin/team'],
  ];
  return (
    <>
      <h2 className="page-title">Dashboard</h2>
      <Note sp={searchParams} />
      <div className="stat-grid">{stats.map(([l, n, sub, h]) => <a className="stat" key={l} href={h}><b>{n}</b><span>{l}</span><small>{sub}</small></a>)}</div>
      <div className="two-col">
        <section className="box">
          <div className="box-head"><h2>Latest enquiries</h2><a href="/admin/enquiries">View all</a></div>
          {!recent.length ? <p className="muted pad">No enquiries yet. Messages sent from the Contact page appear here.</p> : (
            <table className="tbl"><thead><tr><th>From</th><th>Type</th><th>Received</th></tr></thead><tbody>
              {recent.map((r) => <tr key={r.id} className={r.is_read ? '' : 'unread'}><td><a href={`/admin/enquiries?view=${r.id}`}>{r.name}</a></td><td>{r.type}</td><td>{fmtDate(r.created_at)}</td></tr>)}
            </tbody></table>
          )}
        </section>
        <section className="box">
          <div className="box-head"><h2>Recently added clients</h2><a href="/admin/players">Manage</a></div>
          <table className="tbl"><tbody>
            {players.map((p) => (
              <tr key={p.id}><td className="who-cell"><span className="avatar">{p.photo ? <img src={src(p.photo)} alt="" /> : initials(p.name)}</span><a href={`/admin/players?edit=${p.id}`}>{p.name}</a></td><td>{p.position || KINDS[p.kind]}</td><td>{(p.kind === 'club' ? p.location : p.club) || '—'}</td></tr>
            ))}
          </tbody></table>
        </section>
      </div>
      <section className="box">
        <div className="box-head"><h2>Quick actions</h2></div>
        <div className="quick"><a href="/admin/players?new=player">Add a player</a><a href="/admin/players?new=club">Add a club</a><a href="/admin/matches?new=1">Add a match</a><a href="/admin/matches?new=result">Add a result</a><a href="/admin/gallery">Upload gallery photos</a><a href="/admin/settings">Edit contact details</a><a href="/admin/settings#images">Change page photos and logo</a></div>
      </section>
    </>
  );
}
