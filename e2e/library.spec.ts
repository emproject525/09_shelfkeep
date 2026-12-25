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
    await expect(page.getByText('조건에 맞는 작품이 없습니다.')).toBeVisible();
  });

  test('종류로 거르고, 상세에서 돌아와도 필터가 유지된다', async ({ page }) => {
    await page.goto('/');
    const works = page.getByRole('main').getByRole('listitem');
    const filter = page.getByRole('group', { name: '종류' });
    await expect(works).toHaveCount(2);

    await filter.getByRole('button', { name: /웹툰/ }).click();
    await expect(page).toHaveURL(/\?kind=webtoon$/);
    await expect(works).toHaveCount(1);
    await expect(works.first()).toContainText(FAKE.webtoon.name);

    await filter.getByRole('button', { name: /웹소설/ }).click();
    await expect(works).toHaveCount(1);
    await expect(works.first()).toContainText(FAKE.short.name);

    await works.first().getByRole('link').click();
    await expect(page.getByRole('heading', { name: FAKE.short.name })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\?kind=novel$/);
    await expect(filter.getByRole('button', { name: /웹소설/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(works).toHaveCount(1);

    await filter.getByRole('button', { name: /전체/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(works).toHaveCount(2);
  });

  test('표지를 못 불러오면 제목을 크게 찍은 표지로 대체한다', async ({ page }) => {
    await page.route('**/api/cover/**', (route) => route.fulfill({ status: 404 }));
    await page.goto('/');
    const card = page
      .getByRole('main')
      .getByRole('listitem')
      .filter({ hasText: FAKE.webtoon.name });
    await expect(card.getByRole('img')).toHaveCount(0);
    // 카드 아래 제목과 표지 자리 제목, 두 번 보인다.
    await expect(card.getByText(FAKE.webtoon.name, { exact: true })).toHaveCount(2);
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
    // 목차는 '순번 + 회차명' 으로 표시된다. (다른 테스트가 남긴 기록으로 '읽는 중' 이 붙을 수 있다)
    await expect(episodes).toHaveText([
      /^01\s*1화(읽는 중)?$/,
      /^02\s*2화(읽는 중)?$/,
      /^03\s*10화(읽는 중)?$/,
    ]);
  });

  // 스트리밍 렌더링이라 HTTP 상태는 200 일 수 있다. 화면에 not-found 가 보이는지로 확인한다.
  test('없는 작품은 찾을 수 없음 화면', async ({ page }) => {
    await page.goto(`/works/${FAKE.episodes.ep1}`);
    await expect(page.getByRole('heading', { name: '찾을 수 없는 페이지예요' })).toBeVisible();
  });
});

test.describe('뷰어', () => {
  test('다음 화 앞부분 이미지를 미리 받아둔다', async ({ page }) => {
    await page.goto(`/works/${FAKE.webtoon.id}/${FAKE.episodes.ep1}`);
    // 2화의 이미지는 1장
    await expect(page.locator('link[rel="prefetch"][as="image"]')).toHaveAttribute(
      'href',
      '/api/image/fakeimg02_01',
    );
  });

  test('이미지는 우클릭 메뉴와 드래그가 막혀 있다', async ({ page }) => {
    await page.goto(`/works/${FAKE.webtoon.id}/${FAKE.episodes.ep1}`);
    const img = page.getByRole('main').getByRole('img').first();
    await expect(img).toBeVisible();
    const prevented = await img.evaluate((el) =>
      ['contextmenu', 'dragstart'].map((type) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true });
        el.dispatchEvent(event);
        return event.defaultPrevented;
      }),
    );
    expect(prevented).toEqual([true, true]);
    await expect(img).toHaveCSS('user-select', 'none');
  });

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
    // 다른 테스트가 남긴 읽은 위치에 따라 버튼 문구가 달라지므로 목차에서 연다.
    await page
      .getByRole('main')
      .getByRole('listitem')
      .filter({ hasText: '본문' })
      .getByRole('link')
      .click();
    await expect(page.getByRole('banner').getByText('본문', { exact: true })).toBeVisible();
    await expect(page.getByRole('main').getByRole('img')).toHaveCount(2);
  });

  test('텍스트 회차를 읽고 이미지 회차와 이어서 이동한다', async ({ page }) => {
    await page.goto(`/works/${FAKE.short.id}`);
    await expect(page.getByRole('main').getByRole('listitem')).toHaveText([
      /^01\s*본문(읽는 중)?$/,
      /^02\s*제1화(읽는 중)?$/,
      /^03\s*제2화(읽는 중)?$/,
    ]);
    await page
      .getByRole('main')
      .getByRole('listitem')
      .filter({ hasText: '제1화' })
      .getByRole('link')
      .click();
    const article = page.getByRole('article');
    // 줄마다 <p>. 빈 줄은 빈 문단으로 남는다.
    await expect(article.locator('p')).toHaveText([
      '제1화 첫 문단입니다.',
      '',
      '두 번째 문단입니다.',
    ]);

    // EUC-KR 로 저장된 회차도 깨지지 않는다.
    await page.getByRole('link', { name: '다음화 →' }).click();
    await expect(page).toHaveURL(new RegExp(`${FAKE.texts.second}$`));
    await expect(article).toContainText('제2화 본문입니다.');

    await page.getByRole('link', { name: '← 이전화' }).click();
    await expect(page).toHaveURL(new RegExp(`${FAKE.texts.first}$`));
    await page.getByRole('link', { name: '← 이전화' }).click();
    await expect(page).toHaveURL(new RegExp(`${FAKE.short.id}/${FAKE.short.id}$`));
    await expect(page.getByRole('main').getByRole('img')).toHaveCount(2);
  });

  test('텍스트 보기 설정을 바꾸면 본문에 적용되고 새로고침 후에도 유지된다', async ({ page }) => {
    await page.goto(`/works/${FAKE.short.id}/${FAKE.texts.first}`);
    const paragraph = page.getByRole('article').locator('p').first();
    await expect(paragraph).toHaveCSS('font-size', '17px');

    await page.getByRole('button', { name: '보기 설정' }).click();
    const panel = page.getByRole('dialog', { name: '보기 설정' });
    await panel.getByRole('button', { name: '글자 크게' }).click();
    await panel.getByRole('button', { name: '글자 크게' }).click();
    await panel
      .getByRole('radiogroup', { name: '줄 간격' })
      .getByRole('radio', { name: '넓게' })
      .click();
    await panel
      .getByRole('radiogroup', { name: '글자색' })
      .getByRole('radio', { name: '세피아' })
      .click();

    await expect(paragraph).toHaveCSS('font-size', '19px');
    await expect(paragraph).toHaveCSS('line-height', '43.7px');
    await expect(paragraph).toHaveCSS('color', 'rgb(91, 70, 54)');

    await page.reload();
    await expect(paragraph).toHaveCSS('font-size', '19px');
    await expect(paragraph).toHaveCSS('color', 'rgb(91, 70, 54)');

    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '보기 설정' }).click();
    await page.getByRole('button', { name: '기본값으로' }).click();
    await expect(paragraph).toHaveCSS('font-size', '17px');
  });

  test('다른 작품의 회차 조합은 찾을 수 없음 화면', async ({ page }) => {
    await page.goto(`/works/${FAKE.short.id}/${FAKE.episodes.ep1}`);
    await expect(page.getByRole('heading', { name: '찾을 수 없는 페이지예요' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('img')).toHaveCount(0);
  });
});

test.describe('이미지 API', () => {
  test('루트 하위 이미지는 브라우저 전용 1년 캐시로 응답한다', async ({ page }) => {
    const res = await page.request.get(`/api/image/${FAKE.imageInRoot}`);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('image/png');
    expect(res.headers()['cache-control']).toBe('private, max-age=31536000, immutable');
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
