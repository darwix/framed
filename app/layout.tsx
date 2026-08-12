import type { Metadata } from 'next';
import { Oswald, Work_Sans } from 'next/font/google';
import './globals.css';

const oswald = Oswald({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['500', '700'],
});

const workSans = Work_Sans({
  variable: '--font-body',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Framed',
  description:
    'Guests scan a code and upload photos straight to a live screen at your event.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${oswald.variable} ${workSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
