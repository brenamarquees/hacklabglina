import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../lib/api';
import { Switchers } from '../components/Shell';
import linaImages from '../assets/lina.json';

const LINA = linaImages as Record<string, string>;

export function LoginPage() {
  const { t } = useTranslation();
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setErr(t('auth.errRequired'));
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await login(email, password);
      navigate('/');
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      setErr(t(code === 'invalid_credentials' ? 'auth.errInvalidCredentials' : 'auth.errGeneric'));
    } finally {
      setBusy(false);
    }
  }

  async function enterDemo(role: 'investidor' | 'analista') {
    setBusy(true);
    setErr(null);
    try {
      await demoLogin(role);
      navigate('/');
    } catch {
      setErr(t('auth.errGeneric'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authwrap">
      <div className="brand" style={{ justifyContent: 'center', marginBottom: 8 }}>
        <img src={LINA.ola} alt="" width={64} />
        <span>Lina · Onboarding</span>
      </div>
      <div className="row" style={{ justifyContent: 'center', margin: '0 0 16px' }}>
        <Switchers />
      </div>
      <div className="card demo-quick">
        <h1 style={{ fontSize: 22, marginTop: 0 }}>{t('auth.demoTitle')}</h1>
        <button className="btn" type="button" disabled={busy} style={{ width: '100%', marginBottom: 10 }} onClick={() => enterDemo('investidor')}>
          {t('auth.demoInvestor')}
        </button>
        <button className="ghost" type="button" disabled={busy} style={{ width: '100%' }} onClick={() => enterDemo('analista')}>
          {t('auth.demoAnalyst')}
        </button>
        <p className="why" style={{ marginTop: 12 }}>{t('auth.demoHint')}</p>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>{t('auth.loginTitle')}</h2>
        <form onSubmit={submit}>
          <div className="f">
            <label htmlFor="email">{t('auth.email')}</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="f">
            <label htmlFor="password">{t('auth.password')}</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {err && <p className="err">{err}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
            {t('auth.submitLogin')}
          </button>
        </form>
        <p className="why" style={{ marginTop: 12 }}>
          {t('auth.toRegister')} <Link to="/register">→</Link>
        </p>
        <div className="demo-box">
          <b>{t('auth.demo')}</b>
          <div>
            <code>analista@glina.demo</code> · <code>glina123</code>
          </div>
          <div>
            <code>marina@exemplo.teste</code> · <code>glina123</code>
          </div>
        </div>
      </div>
    </div>
  );
}
