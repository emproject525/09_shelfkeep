import { expect, test, FAKE } from './fixtures';

test.describe('서재', () => {
  test('작품 목록을 보여주고 검색할 수 있다', async ({ page }) => {
    await page.goto('/');
    const works = page.getByRole('main').getByRole('listitem');
    await expect(works).toHaveCount(2);

    await page.getByPlaceholder('작품 검색').fill('웹툰');
    await expect(works).toHaveCount(1);
    await expect(works.first()).toContainText(FAKE.webtoon.name);

    await page.getByPlaceholder('작품 검색').fill('없는작품');
    await expect(page.getByText('검색 결과가 없습니다.')).toBeVisible();
  });

  test('작품 목록은 화면 크기에 따라 열 수가 달라진다', async ({ page, isMobile }) => {
    await page.goto('/');
    const items = page.getByRole('main').getByRole('listitem');
    await expect(items).toHaveCount(2);
    const [first, second] = await Promise.all([
      items.nth(0).boundingBox(),
      items.nth(1).boundingBox(),
    ]);
    // 모바일(2열)/데스크톱(6열) 모두 두 작품은 같은 줄에 놓인다.
    expect(first?.y).toBe(second?.y);
    // 모바일은 한 칸이 화면 폭의 절반 가까이 된다.
    const viewport = page.viewportSize()!;
    const ratio = (first?.width ?? 0) / viewport.width;
    expect(isMobile ? ratio > 0.4 : ratio < 0.2).toBe(true);
  });

  test('작품 상세에서 회차가 자연 정렬된다', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: new RegExp(FAKE.webtoon.name) }).click();
    await expect(page.getByRole('heading', { name: FAKE.webtoon.name })).toBeVisible();
    await expect(page.getByText('총 3화')).toBeVisible();
    // info.txt 로 넣은 작품 정보
    const info = page.getByRole('main').locator('dl');
    await expect(info).toContainText('테스트 작가');
    await expect(info).toContainText('테스트 플랫폼');
    await expect(info.getByRole('link', { name: '@shelfkeep_test' })).toHaveAttribute(
      'href',
      'https://x.com/shelfkeep_test',
    );
    const episodes = page.getByRole('main').getByRole('listitem');
    // 목차는 '순번 + 회차명' 으로 표시된다.
    await expect(episodes).toHaveText([/^01\s*1화$/, /^02\s*2화$/, /^03\s*10화$/]);
  });

  // 스트리밍 렌더링이라 HTTP 상태는 200 일 수 있다. 화면에 not-found 가 보이는지로 확인한다.
  test('없는 작품은 찾을 수 없음 화면', async ({ page }) => {
    await page.goto(`/works/${FAKE.episodes.ep1}`);
    await expect(page.getByRole('heading', { name: '찾을 수 없는 페이지예요' })).toBeVisible();
  });
});

test.describe('뷰어', () => {
  test('회차 이미지를 불러오고 다음/이전화로 이동한다', async ({ page }) => {
    await page.goto(`/works/${FAKE.webtoon.id}/${FAKE.episodes.ep1}`);
    const images = page.getByRole('main').getByRole('img');
    await expect(images).toHaveCount(2);
    // 이미지가 실제로 로드됐는지 확인
    await expect
      .poll(() => images.first().evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);

    await expect(page.getByText('← 이전화')).not.toHaveAttribute('href');
    await page.getByRole('link', { name: '다음화 →' }).click();
    await expect(page).toHaveURL(new RegExp(`${FAKE.episodes.ep2}$`));
    await page.getByRole('link', { name: '다음화 →' }).click();
    await expect(page).toHaveURL(new RegExp(`${FAKE.episodes.ep10}$`));
    await page.getByRole('link', { name: '← 이전화' }).click();
    await expect(page).toHaveURL(new RegExp(`${FAKE.episodes.ep2}$`));
  });

  test('작품 폴더에 바로 있는 이미지는 본문 회차로 보인다', async ({ page }) => {
    await page.goto(`/works/${FAKE.short.id}`);
    await page.getByRole('link', { name: '첫 화 보기' }).click();
    await expect(page.getByRole('banner').getByText('본문', { exact: true })).toBeVisible();
    await expect(page.getByRole('main').getByRole('img')).toHaveCount(2);
  });

  test('다른 작품의 회차 조합은 찾을 수 없음 화면', async ({ page }) => {
    await page.goto(`/works/${FAKE.short.id}/${FAKE.episodes.ep1}`);
    await expect(page.getByRole('heading', { name: '찾을 수 없는 페이지예요' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('img')).toHaveCount(0);
  });
});

test.describe('이미지 API', () => {
  test('루트 하위 이미지는 비공개 캐시로 응답한다', async ({ page }) => {
    const res = await page.request.get(`/api/image/${FAKE.imageInRoot}`);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('image/png');
    expect(res.headers()['cache-control']).toContain('private');
  });

  test('루트 밖 이미지와 잘못된 id 는 404', async ({ page }) => {
    expect((await page.request.get(`/api/image/${FAKE.imageOutsideRoot}`)).status()).toBe(404);
    expect((await page.request.get(`/api/image/bad'id`)).status()).toBe(404);
  });
});

test('로그아웃하면 로그인 화면으로 돌아간다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});
