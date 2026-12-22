import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
