import { beforeEach, describe, expect, it, vi } from 'vitest';

// 'use cache' 는 Next 런타임 밖에서는 일반 문자열이라 무시되고, cacheLife 만 막아두면 된다.
vi.mock('next/cache', () => ({ cacheLife: () => {} }));

// 가짜 드라이브(fake-drive.ts)로 도메인 규칙을 검증한다.
beforeEach(() => {
  vi.stubEnv('E2E_FAKE_DRIVE', '1');
  vi.stubEnv('VERCEL', '');
  vi.stubEnv('DRIVE_ROOT_FOLDER_ID', 'fakeroot0000');
});

const { getCoverImageId, getEpisodeContent, getWork, listWorks, openImage } =
  await import('./drive');

describe('drive 도메인', () => {
  it('루트 바로 아래 폴더를 작품으로 정렬하고 종류를 함께 반환한다', async () => {
    expect(await listWorks()).toEqual([
      { id: 'fakework0002', name: '단편', kind: '웹소설' },
      { id: 'fakework0001', name: '테스트 웹툰', kind: '웹툰' },
    ]);
  });

  it('회차를 자연 정렬한다', async () => {
    const result = await getWork('fakework0001');
    expect(result?.episodes.map((episode) => episode.name)).toEqual(['1화', '2화', '10화']);
  });

  it('info.txt 를 작품 정보로 읽는다', async () => {
    const result = await getWork('fakework0001');
    expect(result?.info).toEqual({
      kind: '웹툰',
      author: '테스트 작가',
      authorTwitter: '@shelfkeep_test',
      platform: '테스트 플랫폼',
    });
  });

  it('info.txt 에 있는 항목만 채우고 회차에는 영향이 없다', async () => {
    const result = await getWork('fakework0002');
    expect(result?.info).toEqual({ kind: '웹소설' });
    expect(result?.episodes.map((episode) => episode.name)).toEqual(['본문', '제1화', '제2화']);
  });

  it('루트 바로 아래가 아닌 폴더는 작품으로 인정하지 않는다', async () => {
    await expect(getWork('fakeep000001')).resolves.toBeNull();
  });

  it('다른 작품의 회차 id 로는 이미지를 조회할 수 없다', async () => {
    await expect(getEpisodeContent('fakework0002', 'fakeep000001')).resolves.toBeNull();
  });

  it('작품 폴더에 바로 있는 이미지는 본문 회차가 된다', async () => {
    const result = await getEpisodeContent('fakework0002', 'fakework0002');
    expect(result?.episode.name).toBe('본문');
    expect(result?.images.map((image) => image.name)).toEqual(['01.webp', '02.webp']);
  });

  it('텍스트 회차는 UTF-8/EUC-KR 모두 읽는다', async () => {
    const first = await getEpisodeContent('fakework0002', 'faketext0001');
    expect(first?.episode).toEqual({ id: 'faketext0001', name: '제1화', type: 'text' });
    expect(first?.text).toBe('제1화 첫 문단입니다.\n\n두 번째 문단입니다.\n');
    expect(first?.images).toEqual([]);
    const second = await getEpisodeContent('fakework0002', 'faketext0002');
    expect(second?.text).toBe('제2화 본문입니다.\n둘째 줄');
  });

  it('다른 작품의 텍스트 회차는 조회할 수 없다', async () => {
    await expect(getEpisodeContent('fakework0001', 'faketext0001')).resolves.toBeNull();
  });

  it('cover.* 를 표지로 쓴다', async () => {
    await expect(getCoverImageId('fakework0001')).resolves.toBe('fakecover001');
  });

  it('표지가 없으면 첫 회차 첫 이미지를 쓴다', async () => {
    await expect(getCoverImageId('fakework0002')).resolves.toBe('fakeshort_01');
  });

  it('루트 하위 이미지는 연다', async () => {
    const image = await openImage('fakeimg01_01');
    expect(image?.mimeType).toBe('image/png');
  });

  it('루트 밖 이미지와 폴더는 열지 않는다', async () => {
    await expect(openImage('fakeoutside1')).resolves.toBeNull();
    await expect(openImage('fakeep000001')).resolves.toBeNull();
  });
});
