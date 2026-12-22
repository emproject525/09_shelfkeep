/**
 * 작품 정보 파일(info.txt) 파싱. 순수 함수만 둔다. 형식은 docs/drive.md 참고.
 */
import type { DriveFile } from './drive-utils';
import type { WorkInfo, WorkKind } from './types';

/** 작품 폴더에 이 이름(대소문자 무시)으로 두면 작품 정보로 읽는다. */
const INFO_NAME = /^info\.txt$/i;

/** 이 크기를 넘는 정보 파일은 읽지 않는다. 몇 줄짜리 파일이라 넉넉한 값. */
export const INFO_MAX_BYTES = 16 * 1024;

const KINDS: WorkKind[] = ['웹소설', '웹툰'];

const KEYS: Record<string, keyof WorkInfo> = {
  종류: 'kind',
  작가: 'author',
  '작가 트위터': 'authorTwitter',
  플랫폼: 'platform',
};

export const isInfoFile = (file: DriveFile) => INFO_NAME.test(file.name);

/**
 * `키: 값` 줄 단위로 읽는다. 모르는 키, 빈 값, 형식이 틀린 줄은 무시한다.
 * 종류는 '웹소설' / '웹툰' 만 인정한다.
 */
export function parseWorkInfo(text: string): WorkInfo {
  const info: WorkInfo = {};
  for (const rawLine of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const colon = rawLine.indexOf(':');
    if (colon < 0) {
      continue;
    }
    // '작가  트위터' 처럼 공백이 여러 개여도 같은 키로 본다.
    const key = KEYS[rawLine.slice(0, colon).trim().replace(/\s+/g, ' ')];
    const value = rawLine.slice(colon + 1).trim();
    if (!key || !value) {
      continue;
    }
    if (key === 'kind') {
      if (KINDS.includes(value as WorkKind)) {
        info.kind = value as WorkKind;
      }
    } else {
      info[key] = value;
    }
  }
  return info;
}

const HANDLE = /^@?([A-Za-z0-9_]{1,15})$/;
const PROFILE_URL =
  /^https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/([A-Za-z0-9_]{1,15})\/?(?:[?#].*)?$/i;

/**
 * 트위터(X) 값에서 핸들을 뽑는다. `@id`, `id`, 프로필 URL 을 받는다.
 * 그 외 형식이면 null (링크를 만들지 않고 글자로만 보여준다).
 */
export function twitterHandle(value: string): string | null {
  return (HANDLE.exec(value) ?? PROFILE_URL.exec(value))?.[1] ?? null;
}
