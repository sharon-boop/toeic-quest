import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import Navigation from '@/components/Navigation';

const geist = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'TOEIC Quest',
  description: 'TOEIC800点を目指す6か月間の学習クエスト管理アプリ',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" className={`${geist.variable} h-full`}>
      <body className="h-full antialiased">
        <div className="max-w-md mx-auto bg-white min-h-screen relative pb-16 shadow-lg">
          <main>{children}</main>
        </div>
        <Navigation />
      </body>
    </html>
  );
}
