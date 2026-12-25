import { expect, test } from '@playwright/test';
import { ALLOWED_EMAIL, FAKE, SECRET_EMAIL, loginAs } from './fixtures';

// 따로 모은 폴더(SECRET_FOLDER_ID)는 SECRET_EMAILS 계정에만 기본 목록과 합쳐 보인다.
test.describe('따로 모은 폴더', () => {
  test('권한 있는 계정은 두 폴더의 작품을 한 목록에서 이름순으로 본다', async ({
    page,
    context,
  }) => {
    await loginAs(context, SECRET_EMAIL);
    await page.goto('/');
    const works = page.getByRole('main').getByRole('listitem');
    await expect(works).toHaveCount(3);
    await expect(works).toContainText([FAKE.short.name, FAKE.secret.name, FAKE.webtoon.name]);
    // 표지의 PRIVATE 표시는 따로 모은 작품에만
    await expect(works.filter({ hasText: FAKE.secret.name }).getByText('PRIVATE')).toBeVisible();
    await expect(page.getByRole('main').getByText('PRIVATE')).toHaveCount(1);

    await works.filter({ hasText: FAKE.secret.name }).getByRole('link').click();
    await expect(page.getByRole('heading', { name: FAKE.secret.name })).toBeVisible();
    await page
      .getByRole('main')
      .getByRole('listitem')
      .filter({ hasText: '1화' })
      .getByRole('link')
      .click();
    await expect(page.getByRole('main').getByRole('img')).toHaveCount(1);
  });

  test('권한 없는 계정에는 목록에도 없고 주소로도 열 수 없다', async ({ page, context }) => {
    await loginAs(context, ALLOWED_EMAIL);
    await page.goto('/');
    const works = page.getByRole('main').getByRole('listitem');
    await expect(works).toHaveCount(2);
    await expect(page.getByText(FAKE.secret.name)).toHaveCount(0);

    await page.goto(`/works/${FAKE.secret.id}`);
    await expect(page.getByRole('heading', { name: '찾을 수 없는 페이지예요' })).toBeVisible();
    await page.goto(`/works/${FAKE.secret.id}/${FAKE.secret.episode}`);
    await expect(page.getByRole('heading', { name: '찾을 수 없는 페이지예요' })).toBeVisible();

    expect((await page.request.get(`/api/image/${FAKE.secret.image}`)).status()).toBe(404);
    expect((await page.request.get(`/api/cover/${FAKE.secret.id}`)).status()).toBe(404);
  });
});
