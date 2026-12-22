import { describe, expect, it } from 'vitest';
import {
  FOLDER_MIME,
  LOOSE_EPISODE_NAME,
  buildEpisodes,
  compareByName,
  decodeText,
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
      { id: 'e1', name: '1화', type: 'images' },
      { id: 'e10', name: '10화', type: 'images' },
    ]);
  });

  it('표지 외 이미지가 작품 폴더에 있으면 작품 폴더를 본문 회차로 맨 앞에 둔다', () => {
    const episodes = buildEpisodes('work', [
      folder('e1', '1화'),
      file('i1', '01.webp', 'image/webp'),
    ]);
    expect(episodes[0]).toEqual({ id: 'work', name: LOOSE_EPISODE_NAME, type: 'images' });
    expect(episodes).toHaveLength(2);
  });

  it('.txt 파일은 텍스트 회차가 되고 폴더 회차와 함께 이름순 정렬된다 (info.txt 제외)', () => {
    const episodes = buildEpisodes('work', [
      file('t10', '제10화.txt', 'text/plain'),
      folder('f2', '제2화'),
      file('t1', '제1화.TXT', 'text/plain'),
      file('info', 'info.txt', 'text/plain'),
      file('memo', 'memo.md', 'text/markdown'),
    ]);
    expect(episodes).toEqual([
      { id: 't1', name: '제1화', type: 'text' },
      { id: 'f2', name: '제2화', type: 'images' },
      { id: 't10', name: '제10화', type: 'text' },
    ]);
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

describe('decodeText', () => {
  it('UTF-8 을 읽고 BOM 과 CRLF 를 정리한다', () => {
    expect(decodeText(new TextEncoder().encode('\uFEFF첫 줄\r\n둘째 줄\r'))).toBe(
      '첫 줄\n둘째 줄\n',
    );
  });

  it('UTF-8 이 아니면 EUC-KR 로 읽는다', () => {
    // '한글' (EUC-KR)
    expect(decodeText(Uint8Array.from([199, 209, 177, 219]))).toBe('한글');
  });
});
