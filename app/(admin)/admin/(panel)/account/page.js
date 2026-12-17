import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { fmtDate } from '@/lib/site';
import { saveProfile, changePassword, addUser, deleteUser } from '../../actions';
import { ConfirmButton } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'My account' };

export default async function Account({ searchParams }) {
  const me = await requireUser();
  const users = await q('SELECT id,username,name,last_login FROM users ORDER BY id');
  return (
    <>
      <h2 className="page-title">My account</h2>
      <Note sp={searchParams} />
      <div className="two-col">
        <form className="box" action={changePassword}>
          <div className="box-head"><h2>Change password</h2></div>
          <div className="fields pad one">
            <label>Current password<input type="password" name="current" required autoComplete="current-password" /></label>
            <label>New password<input type="password" name="new" required minLength={10} autoComplete="new-password" /><span className="hint">At least 10 characters.</span></label>
            <label>Confirm new password<input type="password" name="confirm" required minLength={10} autoComplete="new-password" /></label>
            <div className="actions"><button className="btn">Change password</button></div>
          </div>
        </form>
        <form className="box" action={saveProfile}>
          <div className="box-head"><h2>Profile</h2></div>
          <div className="fields pad one">
            <label>Display name<input name="name" defaultValue={me.name || ''} /></label>
            <label>Username (used to sign in)<input name="username" required defaultValue={me.username} /></label>
            <div className="actions"><button className="btn">Save profile</button></div>
          </div>
        </form>
      </div>
      <section className="box">
        <div className="box-head"><h2>Admin users</h2></div>
        <table className="tbl"><thead><tr><th>Username</th><th>Name</th><th>Last sign-in</th><th></th></tr></thead><tbody>
          {users.map((u) => (
            <tr key={u.id}><td>{u.username}</td><td>{u.name}</td><td>{u.last_login ? fmtDate(u.last_login, true) : 'Never'}</td>
              <td className="right">{u.id !== me.id
                ? <form action={deleteUser} className="inline"><input type="hidden" name="id" value={u.id} /><ConfirmButton className="ghost danger-text" message={`Remove ${u.username}?`}>Remove</ConfirmButton></form>
                : <span className="muted">You</span>}</td></tr>
          ))}
        </tbody></table>
        <form action={addUser} className="fields pad add-user">
          <label>New username<input name="new_username" required /></label><label>Name<input name="new_name" /></label>
          <label>Password<input type="password" name="new_password" required minLength={10} autoComplete="new-password" /></label>
          <div className="actions"><button className="btn">Add admin</button></div>
        </form>
      </section>
    </>
  );
}
