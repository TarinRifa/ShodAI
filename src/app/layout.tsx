import type { Metadata } from 'next';
import { Galada, Hind_Siliguri, Instrument_Serif, Manrope } from 'next/font/google';
import { DemoProvider } from '@/lib/store';
import { LanguageProvider } from '@/components/language';
import './globals.css';

const serif = Instrument_Serif({ weight: '400', subsets: ['latin'], variable: '--f-serif', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--f-manrope', display: 'swap' });
const hind = Hind_Siliguri({ weight: ['400', '500', '600'], subsets: ['bengali', 'latin'], variable: '--f-hind', display: 'swap' });
const galada = Galada({ weight: '400', subsets: ['bengali'], variable: '--f-galada', display: 'swap' });

export const metadata: Metadata = {
  icons: { icon: "/shodai-mark.svg" },
  title: 'ShodAI: rescue near-expiry groceries in your neighbourhood',
  description: 'ShodAI: corner shops forecast demand, catch expiring stock and pass it to nearby shops and shoppers.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${manrope.variable} ${hind.variable} ${galada.variable}`}>
      <body>
        <LanguageProvider><DemoProvider>{children}</DemoProvider></LanguageProvider>
      </body>
    </html>
  );
}
