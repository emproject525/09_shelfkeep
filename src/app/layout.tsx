import type { Metadata, Viewport } from 'next';
import { Inconsolata } from 'next/font/google';
import localFont from 'next/font/local';
import Script from 'next/script';
import { READER_INIT_SCRIPT } from '@/lib/reader-settings';
import { ImageGuard } from '@/components/ImageGuard';
import './globals.css';

// 모든 텍스트는 Pretendard 하나로 고정한다. 가변 폰트 한 파일로 모든 굵기를 쓴다.
const pretendard = localFont({
  src: '../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  weight: '45 920',
  display: 'swap',
  variable: '--font-pretendard',
});

// 워드마크(Shelfkeep) 전용 고정폭 글꼴. Consolas 는 재배포할 수 없어서
// Windows 에선 시스템 Consolas, 그 외에선 Consolas 계열의 무료 글꼴 Inconsolata 를 쓴다.
const inconsolata = Inconsolata({
  subsets: ['latin'],
  weight: '700',
  display: 'swap',
  variable: '--font-inconsolata',
});

export const metadata: Metadata = {
  title: 'shelfkeep',
  description: '개인 라이브러리',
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
    <html lang="ko" className={`${pretendard.variable} ${inconsolata.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* 텍스트 뷰어 설정을 첫 페인트 전에 적용 (새로고침 시 글자 크기 깜빡임 방지) */}
        <Script id="reader-settings" strategy="beforeInteractive">
          {READER_INIT_SCRIPT}
        </Script>
        <ImageGuard />
        {children}
      </body>
    </html>
  );
}
