import { describe, expect, it } from 'vitest';
import { isInfoFile, parseWorkInfo, twitterHandle } from './work-info';

describe('parseWorkInfo', () => {
  it('모든 항목을 읽는다', () => {
    const text = '종류: 웹툰\n작가: 홍길동\n작가 트위터: @hong_gd\n플랫폼: 어딘가웹툰\n';
    expect(parseWorkInfo(text)).toEqual({
      kind: '웹툰',
      author: '홍길동',
      authorTwitter: '@hong_gd',
      platform: '어딘가웹툰',
    });
  });

  it('BOM, CRLF, 여분의 공백을 견딘다', () => {
    expect(parseWorkInfo('﻿ 종류 :  웹소설 \r\n작가   트위터: hong\r\n')).toEqual({
      kind: '웹소설',
      authorTwitter: 'hong',
    });
  });

  it('값에 콜론이 있어도 첫 콜론에서만 나눈다', () => {
    expect(parseWorkInfo('작가 트위터: https://x.com/hong').authorTwitter).toBe(
      'https://x.com/hong',
    );
  });

  it('모르는 키, 빈 값, 잘못된 종류, 콜론 없는 줄은 무시한다', () => {
    expect(parseWorkInfo('메모: 아무거나\n작가:\n종류: 만화\n그냥 한 줄')).toEqual({});
  });
});

describe('twitterHandle', () => {
  it.each([
    ['@hong_gd', 'hong_gd'],
    ['hong', 'hong'],
    ['https://x.com/hong', 'hong'],
    ['https://twitter.com/hong/', 'hong'],
    ['https://www.x.com/hong?s=20', 'hong'],
  ])('%s → %s', (value, handle) => {
    expect(twitterHandle(value)).toBe(handle);
  });

  it.each(['javascript:alert(1)', 'https://evil.com/hong', '홍길동', '@toolonghandle_123456'])(
    '%s 는 링크로 만들지 않는다',
    (value) => {
      expect(twitterHandle(value)).toBeNull();
    },
  );
});

describe('isInfoFile', () => {
  it('info.txt 를 대소문자 무시로 찾는다', () => {
    const file = (name: string) => ({ id: 'x', name, mimeType: 'text/plain', parents: [] });
    expect(isInfoFile(file('INFO.TXT'))).toBe(true);
    expect(isInfoFile(file('info.md'))).toBe(false);
  });
});
