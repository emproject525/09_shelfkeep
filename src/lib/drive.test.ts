import { beforeEach, describe, expect, it, vi } from 'vitest';

// 'use cache' 는 Next 런타임 밖에서는 일반 문자열이라 무시되고, cacheLife 만 막아두면 된다.
vi.mock('next/cache', () => ({ cacheLife: () => {} }));

// 가짜 드라이브(fake-drive.ts)로 도메인 규칙을 검증한다.
beforeEach(() => {
  vi.stubEnv('E2E_FAKE_DRIVE', '1');
  vi.stubEnv('VERCEL', '');
  vi.stubEnv('DRIVE_ROOT_FOLDER_ID', 'fakeroot0000');
  vi.stubEnv('SECRET_FOLDER_ID', 'fakesecret00');
  vi.stubEnv('SECRET_EMAILS', 'Secret@Example.com');
});

const { accessibleRoots, getCoverImageId, getEpisodeContent, getWork, listWorks, openImage } =
  await import('./drive');

/** 기본 루트만 볼 수 있는 계정 */
const MAIN = ['fakeroot0000'];
/** 따로 모은 폴더까지 볼 수 있는 계정 */
const BOTH = ['fakeroot0000', 'fakesecret00'];

describe('drive 도메인', () => {
  it('루트 바로 아래 폴더를 작품으로 정렬하고 종류를 함께 반환한다', async () => {
    expect(await listWorks(MAIN)).toEqual([
      { id: 'fakework0002', name: '단편', kind: '웹소설' },
      { id: 'fakework0001', name: '테스트 웹툰', kind: '웹툰' },
    ]);
  });

  it('회차를 자연 정렬한다', async () => {
    const result = await getWork('fakework0001', MAIN);
    expect(result?.episodes.map((episode) => episode.name)).toEqual(['1화', '2화', '10화']);
  });

  it('info.txt 를 작품 정보로 읽는다', async () => {
    const result = await getWork('fakework0001', MAIN);
    expect(result?.info).toEqual({
      kind: '웹툰',
      author: '테스트 작가',
      authorTwitter: '@shelfkeep_test',
      platform: '테스트 플랫폼',
    });
  });

  it('info.txt 에 있는 항목만 채우고 회차에는 영향이 없다', async () => {
    const result = await getWork('fakework0002', MAIN);
    expect(result?.info).toEqual({ kind: '웹소설' });
    expect(result?.episodes.map((episode) => episode.name)).toEqual(['본문', '제1화', '제2화']);
  });

  it('루트 바로 아래가 아닌 폴더는 작품으로 인정하지 않는다', async () => {
    await expect(getWork('fakeep000001', MAIN)).resolves.toBeNull();
  });

  it('다른 작품의 회차 id 로는 이미지를 조회할 수 없다', async () => {
    await expect(getEpisodeContent('fakework0002', 'fakeep000001', MAIN)).resolves.toBeNull();
  });

  it('작품 폴더에 바로 있는 이미지는 본문 회차가 된다', async () => {
    const result = await getEpisodeContent('fakework0002', 'fakework0002', MAIN);
    expect(result?.episode.name).toBe('본문');
    expect(result?.images.map((image) => image.name)).toEqual(['01.webp', '02.webp']);
  });

  it('텍스트 회차는 UTF-8/EUC-KR 모두 읽는다', async () => {
    const first = await getEpisodeContent('fakework0002', 'faketext0001', MAIN);
    expect(first?.episode).toEqual({ id: 'faketext0001', name: '제1화', type: 'text' });
    expect(first?.text).toBe('제1화 첫 문단입니다.\n\n두 번째 문단입니다.\n');
    expect(first?.images).toEqual([]);
    const second = await getEpisodeContent('fakework0002', 'faketext0002', MAIN);
    expect(second?.text).toBe('제2화 본문입니다.\n둘째 줄');
  });

  it('다른 작품의 텍스트 회차는 조회할 수 없다', async () => {
    await expect(getEpisodeContent('fakework0001', 'faketext0001', MAIN)).resolves.toBeNull();
  });

  it('cover.* 를 표지로 쓴다', async () => {
    await expect(getCoverImageId('fakework0001', MAIN)).resolves.toBe('fakecover001');
  });

  it('표지가 없으면 첫 회차 첫 이미지를 쓴다', async () => {
    await expect(getCoverImageId('fakework0002', MAIN)).resolves.toBe('fakeshort_01');
  });

  it('루트 하위 이미지는 연다', async () => {
    const image = await openImage('fakeimg01_01', MAIN);
    expect(image?.mimeType).toBe('image/png');
  });

  it('루트 밖 이미지와 폴더는 열지 않는다', async () => {
    await expect(openImage('fakeoutside1', MAIN)).resolves.toBeNull();
    await expect(openImage('fakeep000001', MAIN)).resolves.toBeNull();
  });

  describe('따로 모은 폴더', () => {
    it('SECRET_EMAILS 계정만 따로 모은 폴더를 볼 수 있다 (대소문자 무시)', () => {
      expect(accessibleRoots('secret@example.com')).toEqual(BOTH);
      expect(accessibleRoots('other@example.com')).toEqual(MAIN);
    });

    it('SECRET_FOLDER_ID 가 없으면 누구도 추가 폴더가 없다', () => {
      vi.stubEnv('SECRET_FOLDER_ID', '');
      expect(accessibleRoots('secret@example.com')).toEqual(MAIN);
    });

    it('두 루트의 작품을 한 목록으로 합쳐 이름순 정렬한다', async () => {
      const works = await listWorks(BOTH);
      expect(works.map((work) => work.name)).toEqual(['단편', '비밀 작품', '테스트 웹툰']);
      // 따로 모은 폴더의 작품만 private
      expect(works.map((work) => !!work.private)).toEqual([false, true, false]);
    });

    it('권한이 없으면 따로 모은 작품·회차·이미지·표지를 찾을 수 없다', async () => {
      await expect(getWork('fakework0003', MAIN)).resolves.toBeNull();
      await expect(getEpisodeContent('fakework0003', 'fakesecep001', MAIN)).resolves.toBeNull();
      await expect(getCoverImageId('fakework0003', MAIN)).resolves.toBeNull();
      await expect(openImage('fakesecimg01', MAIN)).resolves.toBeNull();
    });

    it('권한이 있으면 따로 모은 작품을 열 수 있다', async () => {
      expect((await getWork('fakework0003', BOTH))?.work).toEqual({
        id: 'fakework0003',
        name: '비밀 작품',
        private: true,
      });
      expect((await getWork('fakework0001', BOTH))?.work.private).toBeUndefined();
      await expect(getCoverImageId('fakework0003', BOTH)).resolves.toBe('fakesecimg01');
      expect((await openImage('fakesecimg01', BOTH))?.mimeType).toBe('image/png');
    });
  });
});
