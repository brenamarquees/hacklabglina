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
    <div className="landing">
      <div className="landing__top">
        <div className="brand">
          <img src={LINA.rosto} alt="" />
          <span>Lina <small>onboarding</small></span>
        </div>
        <div className="topbar__actions">
          <Switchers />
        </div>
      </div>

      <div className="landing__grid">
        <div>
          <h1>{t('landing.title')}</h1>
          <p className="landing__lede">{t('landing.lede')}</p>

          <div className="entry">
            <button type="button" className="primary" disabled={busy} onClick={() => enterDemo('investidor')}>
              <b>{t('landing.investorTitle')}</b>
              <span>{t('landing.investorDesc')}</span>
            </button>
            <button type="button" disabled={busy} onClick={() => enterDemo('analista')}>
              <b>{t('landing.analystTitle')}</b>
              <span>{t('landing.analystDesc')}</span>
            </button>
          </div>
          <p className="landing__hint">{t('landing.hint')}</p>
          {err && <p className="err" role="alert">{err}</p>}

          <details className="manual">
            <summary>{t('landing.manual')}</summary>
            <form onSubmit={submit} className="card">
              <div className="f">
                <label htmlFor="email">{t('auth.email')}</label>
                <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="f">
                <label htmlFor="password">{t('auth.password')}</label>
                <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <button className="btn" type="submit" disabled={busy}>
                {t('auth.submitLogin')}
              </button>
              <p className="why" style={{ marginTop: 14 }}>
                {t('auth.toRegister')} <Link to="/register">{t('auth.registerTitle')}</Link>
              </p>
              <div className="demo-box">
                <b>{t('auth.demo')}</b>
                <div>
                  <code>analista@glina.demo</code> / <code>glina123</code>
                </div>
                <div>
                  <code>marina@exemplo.teste</code> / <code>glina123</code>
                </div>
              </div>
            </form>
          </details>
        </div>

        <div className="landing__art" aria-hidden="true">
          <img src={LINA.ola} alt="" />
          <p className="landing__quote">
            {t('landing.quote')}
            <small>{t('landing.quoteBy')}</small>
          </p>
        </div>
      </div>
    </div>
  );
}
