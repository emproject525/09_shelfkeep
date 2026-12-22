import { describe, expect, it } from 'vitest';
import {
  FOLDER_MIME,
  LOOSE_EPISODE_NAME,
  buildEpisodes,
  compareByName,
  isDriveId,
  pickEpisodeImages,
  type DriveFile,
} from './drive-utils';

const folder = (id: string, name: string): DriveFile => ({
  id,
  name,
  mimeType: FOLDER_MIME,
  parents: ['parent'],
});
const file = (id: string, name: string, mimeType = 'image/png'): DriveFile => ({
  id,
  name,
  mimeType,
  parents: ['parent'],
});

describe('isDriveId', () => {
  it('드라이브 id 형식을 허용한다', () => {
    expect(isDriveId('1AbC_dEf-GhIjKlMnOp')).toBe(true);
  });

  it.each([
    ['너무 짧음', 'abc'],
    ['따옴표 (쿼리 주입)', "abcdefghij' or '1'='1"],
    ['공백', 'abcdefghij klm'],
    ['경로', '../../etc/passwd'],
    ['빈 문자열', ''],
  ])('%s 는 거부한다', (_label, value) => {
    expect(isDriveId(value)).toBe(false);
  });
});

describe('compareByName', () => {
  it('숫자를 자연 정렬한다', () => {
    const names = ['10화', '2화', '1화'].map((name) => ({ name }));
    expect(names.sort(compareByName).map((item) => item.name)).toEqual(['1화', '2화', '10화']);
  });
});

describe('buildEpisodes', () => {
  it('하위 폴더를 회차로 정렬해 반환한다', () => {
    const episodes = buildEpisodes('work', [
      folder('e10', '10화'),
      folder('e1', '1화'),
      file('c', 'cover.png'),
    ]);
    expect(episodes).toEqual([
      { id: 'e1', name: '1화' },
      { id: 'e10', name: '10화' },
    ]);
  });

  it('표지 외 이미지가 작품 폴더에 있으면 작품 폴더를 본문 회차로 맨 앞에 둔다', () => {
    const episodes = buildEpisodes('work', [
      folder('e1', '1화'),
      file('i1', '01.webp', 'image/webp'),
    ]);
    expect(episodes[0]).toEqual({ id: 'work', name: LOOSE_EPISODE_NAME });
    expect(episodes).toHaveLength(2);
  });

  it('표지만 있으면 본문 회차를 만들지 않는다', () => {
    expect(buildEpisodes('work', [file('c', 'COVER.JPG', 'image/jpeg')])).toEqual([]);
  });
});

describe('pickEpisodeImages', () => {
  const children = [
    file('b', '10.png'),
    file('a', '2.png'),
    file('c', 'cover.png'),
    file('t', 'note.txt', 'text/plain'),
    file('g', 'anim.gif', 'image/gif'),
    folder('f', 'sub'),
  ];

  it('지원 형식 이미지만 자연 정렬해 반환한다', () => {
    expect(pickEpisodeImages(children, false).map((image) => image.name)).toEqual([
      '2.png',
      '10.png',
      'cover.png',
    ]);
  });

  it('작품 폴더 자체가 회차면 표지를 제외한다', () => {
    expect(pickEpisodeImages(children, true).map((image) => image.name)).toEqual([
      '2.png',
      '10.png',
    ]);
  });
});
