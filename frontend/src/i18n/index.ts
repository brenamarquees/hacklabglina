import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import pt from './locales/pt';
import en from './locales/en';
import es from './locales/es';

const LANG_HTML: Record<string, string> = { pt: 'pt-BR', en: 'en', es: 'es' };

function detect(): string {
  const saved = localStorage.getItem('glina-lang');
  if (saved && LANG_HTML[saved]) return saved;
  const browser = (navigator.language || 'pt').slice(0, 2);
  return LANG_HTML[browser] ? browser : 'pt';
}

i18n.use(initReactI18next).init({
  resources: {
    pt: { translation: pt },
    en: { translation: en },
    es: { translation: es },
  },
  lng: detect(),
  fallbackLng: 'pt',
  interpolation: { escapeValue: false },
});

export function setLanguage(lng: string) {
  i18n.changeLanguage(lng);
  localStorage.setItem('glina-lang', lng);
  document.documentElement.lang = LANG_HTML[lng] || 'pt-BR';
}

document.documentElement.lang = LANG_HTML[i18n.language] || 'pt-BR';

export default i18n;
