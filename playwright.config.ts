import { defineConfig, devices } from '@playwright/test';
import { E2E_ENV, E2E_PORT } from './e2e/fixtures';

/**
 * E2E 테스트 설정. 실제 구글 로그인/드라이브 대신
 * - 가짜 드라이브(E2E_FAKE_DRIVE=1, src/lib/fake-drive.ts)
 * - 테스트 키로 서명한 세션 쿠키(e2e/fixtures.ts)
 * 를 사용한다. 자세한 내용은 docs/testing.md 참고.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `pnpm exec next build && pnpm exec next start -p ${E2E_PORT}`,
    url: `http://localhost:${E2E_PORT}/login`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { ...E2E_ENV, NEXT_DIST_DIR: '.next-e2e' },
  },
});
