import { test as base, type BrowserContext } from '@playwright/test';
import { SignJWT } from 'jose';

/** E2E 서버 포트 (`pnpm dev` 3090 과 분리) */
export const E2E_PORT = 3091;

export const ALLOWED_EMAIL = 'e2e@example.com';
/** 읽은 위치 테스트 전용 계정. 프로젝트(desktop/mobile)가 동시에 돌아도 기록이 섞이지 않게 나눈다. */
export const PROGRESS_EMAILS = {
  desktop: 'progress-desktop@example.com',
  mobile: 'progress-mobile@example.com',
} as const;
/** 따로 모은 폴더까지 볼 수 있는 계정 (SECRET_EMAILS) */
export const SECRET_EMAIL = 'secret@example.com';
export const DENIED_EMAIL = 'intruder@example.com';
const AUTH_SECRET = 'e2e-only-secret-do-not-use-in-production';

/** E2E 서버 환경 변수. 실제 키는 쓰지 않는다. */
export const E2E_ENV: Record<string, string> = {
  E2E_FAKE_DRIVE: '1',
  AUTH_SECRET,
  ALLOWED_EMAILS: [ALLOWED_EMAIL, SECRET_EMAIL, ...Object.values(PROGRESS_EMAILS)].join(','),
  GOOGLE_CLIENT_ID: 'e2e-client.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'e2e-client-secret',
  GOOGLE_SERVICE_ACCOUNT_KEY: '{}',
  DRIVE_ROOT_FOLDER_ID: 'fakeroot0000',
  SECRET_FOLDER_ID: 'fakesecret00',
  SECRET_EMAILS: SECRET_EMAIL,
  APP_URL: '',
};

/** src/lib/fake-drive.ts 의 고정 데이터 id */
export const FAKE = {
  webtoon: { id: 'fakework0001', name: '테스트 웹툰' },
  short: { id: 'fakework0002', name: '단편' },
  episodes: {
    ep1: 'fakeep000001',
    ep2: 'fakeep000002',
    ep10: 'fakeep000010',
  },
  texts: { first: 'faketext0001', second: 'faketext0002' },
  secret: { id: 'fakework0003', name: '비밀 작품', episode: 'fakesecep001', image: 'fakesecimg01' },
  imageInRoot: 'fakeimg01_01',
  imageOutsideRoot: 'fakeoutside1',
} as const;

/** 테스트 키로 서명한 세션 쿠키를 넣는다 (구글 로그인 과정 생략). */
export async function loginAs(context: BrowserContext, email: string) {
  const token = await new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(AUTH_SECRET));
  await context.addCookies([
    {
      name: 'sk_session',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
}

/** 로그인된 상태로 시작하는 테스트 */
export const test = base.extend({
  // 두 번째 인자 이름을 `use` 로 쓰면 react-hooks 규칙이 훅으로 오인하므로 다른 이름을 쓴다.
  context: async ({ context }, provide) => {
    await loginAs(context, ALLOWED_EMAIL);
    await provide(context);
  },
});

export { expect } from '@playwright/test';
