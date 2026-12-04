import type { Metadata } from 'next';
import { Hind_Siliguri, Instrument_Serif, Manrope } from 'next/font/google';
import { DemoProvider } from '@/lib/store';
import './globals.css';

const serif = Instrument_Serif({ weight: '400', subsets: ['latin'], variable: '--f-serif', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--f-manrope', display: 'swap' });
const hind = Hind_Siliguri({ weight: ['400', '500', '600'], subsets: ['bengali', 'latin'], variable: '--f-hind', display: 'swap' });

export const metadata: Metadata = {
  title: 'Retail360 AI: rescue near-expiry groceries in your neighbourhood',
  description: 'Retail360 AI: corner shops forecast demand, catch expiring stock and pass it to nearby shops and shoppers.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${manrope.variable} ${hind.variable}`}>
      <body>
        <DemoProvider>{children}</DemoProvider>
      </body>
    </html>
  );
}
