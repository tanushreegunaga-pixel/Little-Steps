import React, { createContext, useContext, useState, useEffect } from 'react';
import { TRANSLATIONS } from '../i18n/translations.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
        return window.localStorage.getItem('ls_lang') === 'kn' ? 'kn' : 'en';
      }
      return 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem('ls_lang', lang);
      }
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = lang === 'kn' ? 'kn' : 'en';
  }, [lang]);

  const toggleLanguage = () => setLang((prev) => (prev === 'en' ? 'kn' : 'en'));
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  /**
   * Returns Kannada field if active and available, otherwise English fallback.
   */
  const pickLocalized = (enValue, knValue) => {
    if (lang === 'kn' && knValue && String(knValue).trim()) {
      return knValue;
    }
    return enValue || '';
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLanguage, t, pickLocalized }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
