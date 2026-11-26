import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ShofieFlower — Katalog Buket, Papan Bunga & Sewa Wisuda Pekanbaru',
  description:
    'Katalog digital resmi ShofieFlower dekat UIN Suska Riau. Pesan buket bunga, buket uang custom, papan ucapan, hingga sewa toga dan jas wisuda tanpa bentrok jadwal.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#FAF8F5] font-sans text-[#1C2522] antialiased selection:bg-[#FCEEF2] selection:text-[#1E463A]">
        {children}
      </body>
    </html>
  );
}