import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { fmtDate } from '@/lib/site';
import Note from '@/components/Note';

export const metadata = { title: 'Social posts' };

const NAMES = { facebook: 'Facebook', instagram: 'Instagram', webhook: 'Webhook' };

export default async function SocialPosts({ searchParams }) {
  await requireUser();
  const rows = await q('SELECT * FROM social_log ORDER BY id DESC LIMIT 50');
  return (
    <>
      <h2 className="page-title">Social posts</h2>
      <Note sp={searchParams} />
      <p className="muted lead">The last 50 attempts to post to social media. Connect your accounts under <a href="/admin/settings#social">Site settings → Social posting</a>.</p>
      <section className="box">
        <table className="tbl social-log">
          <thead><tr><th>Platform</th><th>Result</th><th>Details</th><th>Page shared</th><th>When</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{NAMES[r.platform] || r.platform}</td>
                <td><span className={`status ${r.ok ? 'on' : 'off'}`}>{r.ok ? 'Posted' : 'Failed'}</span></td>
                <td>{r.detail}</td><td><a href={r.target} target="_blank" rel="noopener">{String(r.target || '').replace(/^https?:\/\/[^/]+/, '') || '—'}</a></td><td>{fmtDate(r.created_at, true)}</td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={5} className="muted pad">Nothing has been posted yet.</td></tr> : null}
          </tbody>
        </table>
      </section>
    </>
  );
}
