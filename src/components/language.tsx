'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { bangla } from '@/lib/bangla';

type Language = 'en' | 'bn';
const LanguageContext = createContext({ language: 'en' as Language, change: (_next: Language) => {}, t: (text: string) => text });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');
  useEffect(() => {
    try { if (localStorage.getItem('shodai.language') === 'bn') setLanguage('bn'); } catch {}
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  function change(next: Language) {
    setLanguage(next);
    try { localStorage.setItem('shodai.language', next); } catch {}
  }
  function t(text: string) {
    return language === 'bn' && Object.prototype.hasOwnProperty.call(bangla, text) ? bangla[text] : text;
  }
  return <LanguageContext.Provider value={{ language, change, t }}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);

export function LanguageSwitch() {
  const { language, change } = useLanguage();
  return <button type="button" className="btn shrink-0" lang={language === 'en' ? 'bn' : 'en'}
    onClick={() => change(language === 'en' ? 'bn' : 'en')}>
    {language === 'en' ? 'বাংলা' : 'English'}
  </button>;
}
