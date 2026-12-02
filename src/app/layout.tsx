import type { Metadata } from 'next';
import './globals.css';
import './public-home.css';
export const metadata: Metadata = { title: 'Retail360 — A little intelligence. A better everyday.', description: 'A frontend demonstration of a smarter neighborhood retail experience.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
