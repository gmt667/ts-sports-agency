import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getSettings, src } from '@/lib/site';
import { LoginForm } from '@/components/AdminBits';

export const metadata = { title: 'Admin login' };

export default async function Login() {
  if (await getUser()) redirect('/admin');
  const S = await getSettings();
  return (
    <div className="login-page">
      <div className="login-art" style={{ backgroundImage: `url('${src(S.hero_home)}')` }}>
        <div><img src={src(S.logo || 'assets/img/logo-crest.png')} alt="TS Sports Agency" /><p>Website administration</p></div>
      </div>
      <main className="login-box"><LoginForm /></main>
    </div>
  );
}
