import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../lib/api';
import { Switchers } from '../components/Shell';
import linaImages from '../assets/lina.json';

const LINA = linaImages as Record<string, string>;

export function RegisterPage() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'investidor' | 'analista'>('investidor');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name || !email || !password) {
      setErr(t('auth.errRequired'));
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      await register(email, password, name, role);
      navigate('/');
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      const key =
        code === 'invalid_email' ? 'auth.errInvalidEmail'
        : code === 'weak_password' ? 'auth.errWeakPassword'
        : code === 'invalid_name' ? 'auth.errInvalidName'
        : code === 'email_taken' ? 'auth.errEmailTaken'
        : 'auth.errGeneric';
      setErr(t(key));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authwrap">
      <div className="brand" style={{ justifyContent: 'center', marginBottom: 8 }}>
        <img src={LINA.bracos} alt="" width={64} />
        <span>Lina · Onboarding</span>
      </div>
      <div className="row" style={{ justifyContent: 'center', margin: '0 0 16px' }}>
        <Switchers />
      </div>
      <div className="card">
        <h1 style={{ fontSize: 22, marginTop: 0 }}>{t('auth.registerTitle')}</h1>
        <form onSubmit={submit}>
          <div className="f">
            <label htmlFor="name">{t('auth.name')}</label>
            <input id="name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="f">
            <label htmlFor="email">{t('auth.email')}</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="f">
            <label htmlFor="password">{t('auth.password')}</label>
            <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="f">
            <label>{t('auth.role')}</label>
            <div className="opt" onClick={() => setRole('investidor')} style={{ cursor: 'pointer' }}>
              <input type="radio" name="role" checked={role === 'investidor'} onChange={() => setRole('investidor')} />
              <span>{t('auth.roleInvestor')}</span>
            </div>
            <div className="opt" onClick={() => setRole('analista')} style={{ cursor: 'pointer' }}>
              <input type="radio" name="role" checked={role === 'analista'} onChange={() => setRole('analista')} />
              <span>{t('auth.roleAnalyst')}</span>
            </div>
          </div>
          {err && <p className="err">{err}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
            {t('auth.submitRegister')}
          </button>
        </form>
        <p className="why" style={{ marginTop: 12 }}>
          {t('auth.toLogin')} <Link to="/login">→</Link>
        </p>
      </div>
    </div>
  );
}
