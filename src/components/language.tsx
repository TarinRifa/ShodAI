'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { bangla } from '@/lib/bangla';
import { products } from '@/lib/mock-data';

// Product names translate to their Bangla name unless the dictionary has its own wording.
const names: Record<string, string> = Object.fromEntries(products.filter(p => p.nameBn).map(p => [p.name, p.nameBn]));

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
    if (language !== 'bn') return text;
    return Object.prototype.hasOwnProperty.call(bangla, text) ? bangla[text] : names[text] ?? text;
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

/** The ShodAI wordmark. The name stays the same in every language; in Bangla a small line under it says what it means. */
export function BrandName({ className = '' }: { className?: string }) {
  const { language } = useLanguage();
  return (
    <span className={`brand__name ${className}`}>
      ShodAI
      {language === 'bn' && <small className="brand__bn" lang="bn">সদাই · স্মার্ট বাজার</small>}
    </span>
  );
}
