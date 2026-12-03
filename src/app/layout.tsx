import type { Metadata } from 'next';
import { Anek_Bangla, Bowlby_One_SC, Sofia_Sans } from 'next/font/google';
import { DemoProvider } from '@/lib/store';
import './globals.css';

const bowlby = Bowlby_One_SC({ weight: '400', subsets: ['latin'], variable: '--f-bowlby', display: 'swap' });
const sofia = Sofia_Sans({ subsets: ['latin'], variable: '--f-sofia', display: 'swap' });
const anek = Anek_Bangla({ subsets: ['bengali', 'latin'], variable: '--f-anek', display: 'swap' });

export const metadata: Metadata = {
  title: 'Retail360 AI: rescue near-expiry groceries in your neighbourhood',
  description: 'Static Round 1 demo of Retail360 AI: corner shops forecast demand, catch expiring stock and pass it to nearby shops and shoppers. All data is sample data.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bowlby.variable} ${sofia.variable} ${anek.variable}`}>
      <body>
        <DemoProvider>{children}</DemoProvider>
      </body>
    </html>
  );
}
