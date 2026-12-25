import { expect, test } from '@playwright/test';
import { DENIED_EMAIL, FAKE, loginAs } from './fixtures';

test.describe('비로그인 접근 차단', () => {
  test('서재 접근 시 로그인 화면으로 이동한다', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('link', { name: 'Google 계정으로 로그인' })).toBeVisible();
  });

  test('작품/뷰어 URL 도 로그인 화면으로 이동한다', async ({ page }) => {
    await page.goto(`/works/${FAKE.webtoon.id}/${FAKE.episodes.ep1}`);
    await expect(page).toHaveURL(/\/login$/);
  });

  test('파비콘은 로그인 없이 받을 수 있다', async ({ page, request }) => {
    await page.goto('/login');
    const icons = page.locator('link[rel="icon"], link[rel="apple-touch-icon"]');
    await expect(icons).toHaveCount(2);
    for (const href of await icons.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? ''),
    )) {
      const res = await request.get(href, { maxRedirects: 0 });
      expect(res.status(), href).toBe(200);
      expect(res.headers()['content-type'], href).toMatch(/^image\//);
    }
  });

  test('보안 헤더를 붙인다', async ({ request }) => {
    const res = await request.get('/login');
    const headers = res.headers();
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('same-origin');
  });

  test('이미지 API 는 401', async ({ request }) => {
    const res = await request.get(`/api/image/${FAKE.imageInRoot}`);
    expect(res.status()).toBe(401);
  });
});

test.describe('로그인', () => {
  test('로그인 버튼은 구글 로그인 화면으로 보낸다', async ({ page }) => {
    // 실제 구글로 나가지 않도록 가로챈다.
    await page.route('https://accounts.google.com/**', (route) =>
      route.fulfill({ status: 200, body: 'google' }),
    );
    await page.goto('/login');
    const googleRequest = page.waitForRequest(/accounts\.google\.com/);
    await page.getByRole('link', { name: 'Google 계정으로 로그인' }).click();
    const url = new URL((await googleRequest).url());
    expect(url.searchParams.get('redirect_uri')).toMatch(/\/api\/auth\/callback$/);
    expect(url.searchParams.get('state')).toBeTruthy();
  });

  test('state 가 없는 콜백은 거부한다', async ({ page }) => {
    await page.goto('/api/auth/callback?code=fake');
    await expect(page).toHaveURL(/\/login\?error=state$/);
    await expect(page.getByText('로그인 요청이 만료되었습니다')).toBeVisible();
  });

  test('허용되지 않은 계정의 세션은 무시된다', async ({ page, context }) => {
    await loginAs(context, DENIED_EMAIL);
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    const res = await page.request.get(`/api/image/${FAKE.imageInRoot}`);
    expect(res.status()).toBe(401);
  });

  test('거부 사유 메시지를 보여준다', async ({ page }) => {
    await page.goto('/login?error=denied');
    await expect(page.getByText('허용되지 않은 계정입니다.')).toBeVisible();
  });
});
