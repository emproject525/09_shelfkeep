import type { Metadata, Viewport } from 'next';
import { Gowun_Batang } from 'next/font/google';
import './globals.css';

// 제목용 명조. 한글 글리프가 커서 preload 하지 않고 필요한 글자만 내려받게 둔다.
const gowun = Gowun_Batang({
  weight: ['400', '700'],
  subsets: ['latin'],
  preload: false,
  display: 'swap',
  variable: '--font-gowun',
});

export const metadata: Metadata = {
  title: 'shelfkeep',
  description: '내가 산 작품을 지키는 개인 서재',
  // 개인 전용 사이트이므로 검색엔진 노출을 막는다.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f5f1ea',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${gowun.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
