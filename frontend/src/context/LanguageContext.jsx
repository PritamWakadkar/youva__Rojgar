import React, { createContext, useContext, useState } from 'react';
import { translations } from '../i18n/translations';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('yr-lang');
      if (['en', 'mr', 'hi'].includes(saved)) return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const setLang = (code) => {
    if (!['en', 'mr', 'hi'].includes(code)) return;
    setLangState(code);
    try {
      localStorage.setItem('yr-lang', code);
    } catch {
      // ignore
    }
  };

  const t = (path, fallback = '') => {
    const keys = path.split('.');
    let node = translations[lang] || translations.en;
    for (const k of keys) {
      node = node?.[k];
      if (node === undefined) break;
    }
    if (node !== undefined) return node;
    let enNode = translations.en;
    for (const k of keys) {
      enNode = enNode?.[k];
      if (enNode === undefined) break;
    }
    return enNode ?? fallback ?? path;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
};
