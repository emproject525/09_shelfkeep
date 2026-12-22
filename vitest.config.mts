import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // 'server-only' 는 Next 서버 번들 밖에서 import 하면 throw 하므로 테스트에서는 빈 모듈로 대체한다.
      'server-only': new URL('./test/server-only-stub.ts', import.meta.url).pathname,
    },
  },
  test: {
    // 기본은 node. 컴포넌트 테스트 파일은 상단에 `// @vitest-environment jsdom` 을 붙인다.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./test/setup.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/app/**/page.tsx', 'src/app/layout.tsx'],
    },
  },
});
