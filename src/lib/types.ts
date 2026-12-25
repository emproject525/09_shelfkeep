export type WorkKind = '웹소설' | '웹툰';
/** 작품 폴더의 info.txt 에서 읽는 정보. 모든 항목은 선택이다. */
export type WorkInfo = {
  kind?: WorkKind;
  author?: string;
  authorTwitter?: string;
  platform?: string;
};
/** kind 는 info.txt 의 종류. private 은 따로 모은 폴더(SECRET_FOLDER_ID)의 작품 */
export type Work = { id: string; name: string; kind?: WorkKind; private?: boolean };
/** images: 폴더(또는 작품 폴더 자체)의 이미지 회차, text: 작품 폴더의 .txt 파일 회차 */
export type EpisodeType = 'images' | 'text';
export type Episode = { id: string; name: string; type: EpisodeType };
export type ImageFile = { id: string; name: string };
