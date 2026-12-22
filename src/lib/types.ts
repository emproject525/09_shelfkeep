export type WorkKind = '웹소설' | '웹툰';
/** 작품 폴더의 info.txt 에서 읽는 정보. 모든 항목은 선택이다. */
export type WorkInfo = {
  kind?: WorkKind;
  author?: string;
  authorTwitter?: string;
  platform?: string;
};
/** kind 는 info.txt 의 종류. 없으면 undefined */
export type Work = { id: string; name: string; kind?: WorkKind };
export type Episode = { id: string; name: string };
export type ImageFile = { id: string; name: string };
