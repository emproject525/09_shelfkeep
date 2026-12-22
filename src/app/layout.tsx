import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// 모든 텍스트는 Pretendard 하나로 고정한다. 가변 폰트 한 파일로 모든 굵기를 쓴다.
const pretendard = localFont({
  src: '../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  weight: '45 920',
  display: 'swap',
  variable: '--font-pretendard',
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
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
