/**
 * 드라이브 데이터 가공용 순수 함수 모음. (외부 호출 없음 → 단위 테스트 대상)
 */
import type { Episode, ImageFile } from './types';
import { isInfoFile } from './work-info';

export const FOLDER_MIME = 'application/vnd.google-apps.folder';
export const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp'];

export type DriveFile = { id: string; name: string; mimeType: string; parents: string[] };

/** 작품 폴더에 'cover.png' 등으로 넣으면 표지로 쓴다. */
const COVER_NAME = /^cover\.(png|jpe?g|webp)$/i;

/** 작품 폴더에 이미지가 바로 있을 때 쓰는 회차 이름 */
export const LOOSE_EPISODE_NAME = '본문';

/** Drive 파일 id 형식 검사. 쿼리 문자열에 들어가므로 외부 입력은 반드시 거친다. */
export function isDriveId(value: string): boolean {
  return /^[A-Za-z0-9_-]{10,100}$/.test(value);
}

const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });

/** 이름 자연 정렬 비교 함수 ('2화' < '10화') */
export function compareByName(a: { name: string }, b: { name: string }): number {
  return collator.compare(a.name, b.name);
}

export const isFolder = (file: DriveFile) => file.mimeType === FOLDER_MIME;
export const isImage = (file: DriveFile) => IMAGE_MIMES.includes(file.mimeType);
export const isCover = (file: DriveFile) => isImage(file) && COVER_NAME.test(file.name);

const TEXT_NAME = /\.txt$/i;
/** 작품 폴더의 .txt 파일(info.txt 제외)은 텍스트 회차다. */
export const isTextEpisode = (file: DriveFile) =>
  !isFolder(file) && TEXT_NAME.test(file.name) && !isInfoFile(file);

const toItem = ({ id, name }: DriveFile) => ({ id, name });

/**
 * 작품 폴더의 자식 목록으로 회차 목록을 만든다.
 * - 하위 폴더 = 이미지 회차, `.txt` 파일 = 텍스트 회차 (이름에서 .txt 를 뗀다). 둘을 함께 이름순 정렬.
 * - 표지 외 이미지가 작품 폴더에 바로 있으면 작품 폴더 자체를 '본문' 회차로 맨 앞에 둔다.
 */
export function buildEpisodes(workId: string, children: DriveFile[]): Episode[] {
  const episodes: Episode[] = [
    ...children.filter(isFolder).map(({ id, name }) => ({ id, name, type: 'images' as const })),
    ...children
      .filter(isTextEpisode)
      .map(({ id, name }) => ({ id, name: name.replace(TEXT_NAME, ''), type: 'text' as const })),
  ].sort(compareByName);
  if (children.some((child) => isImage(child) && !isCover(child))) {
    episodes.unshift({ id: workId, name: LOOSE_EPISODE_NAME, type: 'images' });
  }
  return episodes;
}

/**
 * 텍스트 파일 바이트를 문자열로. UTF-8 이 아니면 한국어 윈도우 기본 인코딩(EUC-KR/CP949)으로 읽는다.
 * BOM 을 떼고 줄바꿈을 \n 으로 맞춘다.
 */
export function decodeText(bytes: Uint8Array): string {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder('euc-kr').decode(bytes);
  }
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

/**
 * 회차 폴더의 자식 목록에서 보여줄 이미지만 골라 정렬한다.
 * 작품 폴더 자체가 회차('본문')인 경우 표지는 제외한다.
 */
export function pickEpisodeImages(children: DriveFile[], isWorkFolder: boolean): ImageFile[] {
  return children
    .filter((child) => isImage(child) && !(isWorkFolder && isCover(child)))
    .map(toItem)
    .sort(compareByName);
}
