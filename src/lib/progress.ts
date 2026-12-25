/**
 * 읽은 위치 기록 (계정별, 작품별 하나). 서버와 클라이언트가 함께 쓰는 순수 로직.
 * 저장소와 흐름은 docs/progress.md 참고.
 */
import { isDriveId } from './drive-utils';

/**
 * index: 화면 맨 위에 걸친 이미지(텍스트는 문단)의 순번
 * offset: 그 요소 안에서 내려온 비율 (0~1). 픽셀이 아니라 비율이라 화면 폭이 달라도 같은 자리로 돌아간다.
 * done: 회차 끝까지 읽음
 */
export type ReadingProgress = {
  episodeId: string;
  episodeName: string;
  index: number;
  offset: number;
  done: boolean;
  /** 저장 시각 (ms) */
  at: number;
};

/** 클라이언트가 보내는 저장 요청 */
export type ProgressInput = Omit<ReadingProgress, 'at'> & { workId: string };

const MAX_NAME = 200;
const MAX_INDEX = 100_000;

type Position = Omit<ReadingProgress, 'at'>;

/** 기록 공통 필드 검증. 하나라도 틀리면 null. offset 은 0~1 로 자른다. */
function parsePosition(data: Record<string, unknown>): Position | null {
  const { episodeId, episodeName, index, offset, done } = data;
  if (
    typeof episodeId !== 'string' ||
    !isDriveId(episodeId) ||
    typeof episodeName !== 'string' ||
    episodeName.length === 0 ||
    episodeName.length > MAX_NAME ||
    typeof index !== 'number' ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > MAX_INDEX ||
    typeof offset !== 'number' ||
    !Number.isFinite(offset) ||
    typeof done !== 'boolean'
  ) {
    return null;
  }
  return { episodeId, episodeName, index, offset: Math.min(1, Math.max(0, offset)), done };
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : null;

/** 저장 요청 본문 검증 */
export function parseProgressInput(value: unknown): ProgressInput | null {
  const data = asRecord(value);
  if (!data || typeof data.workId !== 'string' || !isDriveId(data.workId)) {
    return null;
  }
  const position = parsePosition(data);
  return position ? { ...position, workId: data.workId } : null;
}

/** 저장소에 들어 있던 값(JSON 문자열 또는 객체) → 기록. 깨졌으면 null. */
export function parseStoredProgress(raw: unknown): ReadingProgress | null {
  let data: Record<string, unknown> | null;
  try {
    data = asRecord(typeof raw === 'string' ? JSON.parse(raw) : raw);
  } catch {
    return null;
  }
  if (!data || typeof data.at !== 'number') {
    return null;
  }
  const position = parsePosition(data);
  return position ? { ...position, at: data.at } : null;
}

/** 같은 위치인지 (같으면 다시 저장하지 않는다). 비율은 1% 단위로 비교한다. */
export function isSamePosition(
  a: Pick<ReadingProgress, 'episodeId' | 'index' | 'offset' | 'done'> | null,
  b: Pick<ReadingProgress, 'episodeId' | 'index' | 'offset' | 'done'>,
): boolean {
  return (
    !!a &&
    a.episodeId === b.episodeId &&
    a.index === b.index &&
    a.done === b.done &&
    Math.round(a.offset * 100) === Math.round(b.offset * 100)
  );
}

/** 목록·작품 페이지에 보여줄 문구 */
export function progressLabel(progress: Pick<ReadingProgress, 'episodeName' | 'done'>): string {
  return progress.done ? `${progress.episodeName}까지 읽음` : `${progress.episodeName} 읽는 중`;
}
