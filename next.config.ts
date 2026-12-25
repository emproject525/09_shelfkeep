import type { NextConfig } from 'next';

/**
 * 보안 헤더 (모든 경로). docs/auth.md → 보안 헤더
 * CSP 는 첫 페인트 전 인라인 스크립트(보기 설정)가 있어 쓰지 않고, 프레임 차단만 frame-ancestors 로 건다.
 */
const SECURITY_HEADERS = [
  // 다른 사이트가 iframe 으로 감싸 클릭을 유도하는 것(clickjacking) 차단
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  // 이미지 응답 등을 브라우저가 다른 형식으로 추측해 실행하지 않게
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // 외부 링크(작가 X 등)로 나갈 때 작품·회차 주소(Drive id)를 넘기지 않게
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  // E2E 서버는 별도 빌드 폴더를 써서 `pnpm dev` 와 동시에 돌려도 충돌하지 않게 한다.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
