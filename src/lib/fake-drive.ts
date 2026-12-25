import 'server-only';
import { FOLDER_MIME, type DriveFile } from './drive-utils';
import type { DriveSource } from './drive-source';

/**
 * E2E 테스트용 가짜 드라이브. (E2E_FAKE_DRIVE=1 일 때만 사용)
 * 구조와 id 는 e2e/fixtures.ts 와 맞춰야 한다.
 *
 * fakeroot0000/
 * ├── 테스트 웹툰 (fakework0001)
 * │   ├── cover.png
 * │   ├── info.txt                          ← 작품 정보
 * │   ├── 1화 (fakeep000001) / 01.png, 02.png
 * │   ├── 2화 (fakeep000002) / 01.png
 * │   └── 10화 (fakeep000010) / 01.png      ← 자연 정렬 확인용
 * └── 단편 (fakework0002)
 *     ├── info.txt                          ← 종류만 있는 정보
 *     ├── 제1화.txt (UTF-8), 제2화.txt (EUC-KR) ← 텍스트 회차
 *     ├── 01.webp, 02.webp                  ← '본문' 회차
 *
 * fakesecret00/  (따로 모은 폴더)
 * └── 비밀 작품 (fakework0003)
 *     └── 1화 (fakesecep001) / 01.png (fakesecimg01)
 */
export const FAKE_ROOT_ID = 'fakeroot0000';
/** 따로 모은 폴더 (SECRET_FOLDER_ID). 지정 계정에만 보인다. */
export const FAKE_SECRET_ROOT_ID = 'fakesecret00';

const folder = (id: string, name: string, parent: string): DriveFile => ({
  id,
  name,
  mimeType: FOLDER_MIME,
  parents: [parent],
});
const image = (id: string, name: string, parent: string, mimeType = 'image/png'): DriveFile => ({
  id,
  name,
  mimeType,
  parents: [parent],
});

const FILES: DriveFile[] = [
  folder('fakework0001', '테스트 웹툰', FAKE_ROOT_ID),
  image('fakecover001', 'cover.png', 'fakework0001'),
  { id: 'fakeinfo0001', name: 'info.txt', mimeType: 'text/plain', parents: ['fakework0001'] },
  folder('fakeep000001', '1화', 'fakework0001'),
  folder('fakeep000002', '2화', 'fakework0001'),
  folder('fakeep000010', '10화', 'fakework0001'),
  image('fakeimg01_01', '01.png', 'fakeep000001'),
  image('fakeimg01_02', '02.png', 'fakeep000001'),
  image('fakeimg02_01', '01.png', 'fakeep000002'),
  image('fakeimg10_01', '01.png', 'fakeep000010'),
  folder('fakework0002', '단편', FAKE_ROOT_ID),
  { id: 'fakeinfo0002', name: 'info.txt', mimeType: 'text/plain', parents: ['fakework0002'] },
  { id: 'faketext0001', name: '제1화.txt', mimeType: 'text/plain', parents: ['fakework0002'] },
  { id: 'faketext0002', name: '제2화.txt', mimeType: 'text/plain', parents: ['fakework0002'] },
  image('fakeshort_01', '01.webp', 'fakework0002', 'image/webp'),
  image('fakeshort_02', '02.webp', 'fakework0002', 'image/webp'),
  folder('fakework0003', '비밀 작품', FAKE_SECRET_ROOT_ID),
  folder('fakesecep001', '1화', 'fakework0003'),
  image('fakesecimg01', '01.png', 'fakesecep001'),
  // 루트 밖 이미지: 이미지 API 가 거부해야 한다.
  image('fakeoutside1', 'secret.png', 'someotherfolder'),
];

/** 텍스트 파일 내용 (문자열은 UTF-8 로 보낸다). 여기 없는 파일은 PIXEL 로 응답한다. */
const TEXTS: Record<string, string | Uint8Array> = {
  fakeinfo0001:
    '종류: 웹툰\n작가: 테스트 작가\n작가 트위터: @shelfkeep_test\n플랫폼: 테스트 플랫폼\n',
  fakeinfo0002: '종류: 웹소설\n',
  faketext0001: '\uFEFF제1화 첫 문단입니다.\r\n\r\n두 번째 문단입니다.\r\n',
  // '제2화 본문입니다.\n둘째 줄' 을 EUC-KR 로 인코딩한 바이트
  faketext0002: Uint8Array.from([
    193, 166, 50, 200, 173, 32, 186, 187, 185, 174, 192, 212, 180, 207, 180, 217, 46, 10, 181, 209,
    194, 176, 32, 193, 217,
  ]),
};

// 1x1 투명 PNG (webp 도 이 바이트로 응답한다. 테스트에서는 내용이 아닌 응답 여부만 본다.)
const PIXEL = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  ),
  (char) => char.charCodeAt(0),
);

export const fakeDriveSource: DriveSource = {
  async listChildren(folderId) {
    return FILES.filter((file) => file.parents.includes(folderId));
  },
  async getFile(fileId) {
    return FILES.find((file) => file.id === fileId) ?? null;
  },
  async download(fileId) {
    const text = TEXTS[fileId];
    return new ReadableStream({
      start(controller) {
        controller.enqueue(
          text === undefined
            ? PIXEL
            : typeof text === 'string'
              ? new TextEncoder().encode(text)
              : text,
        );
        controller.close();
      },
    });
  },
};
