import { expect, test, type Page } from '@playwright/test';
import { FAKE, PROGRESS_EMAILS, loginAs } from './fixtures';

// 읽은 위치는 계정별로 저장된다. 프로젝트(desktop/mobile)가 동시에 돌아도 섞이지 않게 계정을 나눈다.
// 같은 파일의 테스트는 같은 계정 기록을 쓰므로 순서대로 실행한다.
test.describe.configure({ mode: 'serial' });
test.beforeEach(async ({ context, page }, testInfo) => {
  await loginAs(context, PROGRESS_EMAILS[testInfo.project.name as keyof typeof PROGRESS_EMAILS]);
  // 가짜 이미지(1x1)는 화면 폭만큼 정사각형으로 그려진다. 스크롤할 공간이 생기도록 높이를 줄인다.
  const { width } = page.viewportSize()!;
  await page.setViewportSize({ width, height: 400 });
});

const viewer = `/works/${FAKE.webtoon.id}/${FAKE.episodes.ep1}`;

/** 첫 이미지의 절반까지 내려간 위치 */
async function scrollToHalfOfFirstImage(page: Page) {
  await page.evaluate(() => {
    const img = document.querySelector<HTMLElement>('[data-anchor]')!;
    const top = document.querySelector('header')!.getBoundingClientRect().bottom;
    const rect = img.getBoundingClientRect();
    window.scrollBy(0, rect.top + rect.height / 2 - top);
  });
}

async function waitForImages(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('main img')).every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
}

test('떠날 때 위치를 저장하고, 작품 페이지에만 표시하고, 다시 열면 그 자리로 돌아간다', async ({
  page,
}) => {
  await page.goto(viewer);
  await waitForImages(page);
  await scrollToHalfOfFirstImage(page);
  const expectedY = await page.evaluate(() => window.scrollY);
  expect(expectedY).toBeGreaterThan(0);

  // 스크롤만으로는 저장하지 않는다.
  let saves = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/api/progress')) {
      saves += 1;
    }
  });
  await page.waitForTimeout(300);
  expect(saves).toBe(0);

  // 목록으로 이동할 때 한 번 저장 → 작품 페이지가 새 기록으로 다시 그려진다.
  await page.getByRole('link', { name: '목록', exact: true }).click();
  await expect(page.getByRole('link', { name: '1화 이어 보기' })).toBeVisible();
  await expect(page.getByText('1화 읽는 중').first()).toBeVisible();
  expect(saves).toBe(1);

  // 서재 카드에는 읽은 위치를 표시하지 않는다 (저장소 조회도 하지 않는다)
  await page.goto('/');
  await expect(
    page.getByRole('main').getByRole('listitem').filter({ hasText: FAKE.webtoon.name }),
  ).not.toContainText('읽는 중');

  // 다시 열면 저장한 자리로 (화면 폭이 같으니 거의 같은 스크롤 위치)
  await page.goto(`/works/${FAKE.webtoon.id}`);
  await page.getByRole('link', { name: '1화 이어 보기' }).click();
  await expect(page).toHaveURL(new RegExp(`${FAKE.episodes.ep1}$`));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(expectedY - 3);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(expectedY + 3);
});

test('끝까지 읽으면 "까지 읽음"으로 바뀌고 다음 화 보기를 권한다', async ({ page }) => {
  await page.goto(viewer);
  await waitForImages(page);
  // 사용자처럼 휠로 끝까지 내린다 (앞 테스트의 기록으로 위치 복원 중이어도 휠이 복원을 멈춘다).
  await page.mouse.move(100, 200);
  await page.mouse.wheel(0, 20_000);
  await expect
    .poll(() =>
      page.evaluate(
        () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2,
      ),
    )
    .toBe(true);
  await page.waitForTimeout(100);

  await page.getByRole('link', { name: '목록', exact: true }).click();
  await expect(page.getByRole('link', { name: '2화 보기' })).toBeVisible();
  await expect(page.getByText('1화까지 읽음')).toBeVisible();
});

test('잘못된 저장 요청은 거부한다', async ({ page }) => {
  const post = (data: unknown) => page.request.post('/api/progress', { data });
  const valid = {
    workId: FAKE.webtoon.id,
    episodeId: FAKE.episodes.ep1,
    episodeName: '1화',
    index: 0,
    offset: 0,
    done: false,
  };
  expect((await post({ ...valid, index: -1 })).status()).toBe(400);
  // 다른 작품의 회차
  expect((await post({ ...valid, workId: FAKE.short.id })).status()).toBe(404);
  // 권한 없는 따로 모은 작품
  expect(
    (await post({ ...valid, workId: FAKE.secret.id, episodeId: FAKE.secret.episode })).status(),
  ).toBe(404);
  // 다른 사이트에서 보낸 요청
  expect(
    (
      await page.request.post('/api/progress', {
        data: valid,
        headers: { origin: 'https://evil.example.com' },
      })
    ).status(),
  ).toBe(403);
  // 너무 큰 본문
  expect((await post({ ...valid, episodeName: 'a'.repeat(5000) })).status()).toBe(413);
  expect((await post(valid)).status()).toBe(204);
});
