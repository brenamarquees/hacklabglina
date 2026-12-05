import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { useTheme, type Theme } from '../theme';
import { setLanguage } from '../i18n';
import linaImages from '../assets/lina.json';

const LINA = linaImages as Record<string, string>;

export function Switchers() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  return (
    <>
      <select className="mini-select" aria-label={t('lang.label')} value={i18n.language} onChange={(e) => setLanguage(e.target.value)}>
        <option value="pt">{t('lang.pt')}</option>
        <option value="en">{t('lang.en')}</option>
        <option value="es">{t('lang.es')}</option>
      </select>
      <select className="mini-select" aria-label={t('theme.label')} value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
        <option value="system">{t('theme.system')}</option>
        <option value="light">{t('theme.light')}</option>
        <option value="dark">{t('theme.dark')}</option>
      </select>
    </>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const wide = user?.role === 'analista';

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <img src={LINA.rosto} alt="" />
          <span>Lina · Onboarding</span>
        </div>
        <div className="topbar__actions">
          <Switchers />
          {user && (
            <>
              <span className="muted">
                {user.name} · {t(user.role === 'analista' ? 'nav.analyst' : 'nav.investor')}
              </span>
              <button
                className="lk"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                {t('nav.logout')}
              </button>
            </>
          )}
        </div>
      </header>
      <div className="fict">🔒 {t('app.fict')}</div>
      <main className={wide ? 'wide' : ''}>{children}</main>
      <footer>
        <p className="why" style={{ maxWidth: 980, margin: '0 auto 32px', padding: '0 16px' }}>
          {t('footer')}
        </p>
      </footer>
    </>
  );
}
