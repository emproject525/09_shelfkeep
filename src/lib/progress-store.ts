import 'server-only';
import { env } from './env';
import { parseStoredProgress, type ProgressInput, type ReadingProgress } from './progress';

/**
 * 읽은 위치 저장소 (Upstash Redis, REST API 를 fetch 로 직접 호출).
 * 계정마다 해시 하나: key = shelfkeep:progress:<email>, field = workId, value = JSON.
 *
 * 저장소는 부가 기능이다. 설정이 없거나, 무료 한도를 넘었거나, 응답이 늦으면
 * 에러를 던지지 않고 "기록 없음"으로 처리해서 서재와 뷰어는 그대로 동작하게 한다.
 */

/** 이 시간 안에 응답이 없으면 기록 없이 진행한다. */
const TIMEOUT_MS = 1500;

const keyOf = (email: string) => `shelfkeep:progress:${email.toLowerCase()}`;

type Command = (string | number)[];

// E2E 에서는 실제 Redis 대신 메모리에 둔다. Route Handler 와 페이지는 번들이 달라 모듈이 따로
// 로드되므로, 둘이 같은 저장소를 보도록 globalThis 에 둔다 (next start 프로세스 하나 안에서 유지).
const globalStore = globalThis as { __shelfkeepFakeProgress?: Map<string, Map<string, string>> };
const memory = (globalStore.__shelfkeepFakeProgress ??= new Map());

function isFakeStore(): boolean {
  return process.env.E2E_FAKE_DRIVE === '1' && !process.env.VERCEL;
}

async function run(command: Command): Promise<unknown> {
  if (isFakeStore()) {
    return runFake(command);
  }
  const config = env.progressStore;
  if (!config) {
    throw new Error('progress store not configured');
  }
  const res = await fetch(config.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  const body = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || body.error) {
    // 무료 한도 초과도 여기로 온다 (Upstash 가 에러 응답을 준다).
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return body.result;
}

function runFake([name, key, field, value]: Command): unknown {
  const hash = memory.get(String(key)) ?? new Map<string, string>();
  memory.set(String(key), hash);
  switch (name) {
    case 'HGETALL':
      return [...hash].flat();
    case 'HGET':
      return hash.get(String(field)) ?? null;
    case 'HSET':
      hash.set(String(field), String(value));
      return 1;
    default:
      throw new Error(`fake store: unsupported ${name}`);
  }
}

let warned = false;
function warnOnce(error: unknown) {
  if (!warned) {
    warned = true;
    console.warn('[progress] 저장소를 쓸 수 없어 읽은 위치 없이 진행합니다:', error);
  }
}

/** 기록 기능을 쓸 수 있는지 (설정이 있는지). 없으면 저장 요청도 보내지 않는다. */
export function isProgressEnabled(): boolean {
  return isFakeStore() || !!env.progressStore;
}

/** 계정의 모든 작품 기록 (workId → 기록). 실패하면 빈 객체. */
export async function getAllProgress(email: string): Promise<Record<string, ReadingProgress>> {
  if (!isProgressEnabled()) {
    return {};
  }
  try {
    const flat = (await run(['HGETALL', keyOf(email)])) as unknown[] | null;
    const result: Record<string, ReadingProgress> = {};
    for (let i = 0; flat && i < flat.length; i += 2) {
      const progress = parseStoredProgress(flat[i + 1]);
      if (progress) {
        result[String(flat[i])] = progress;
      }
    }
    return result;
  } catch (error) {
    warnOnce(error);
    return {};
  }
}

/** 한 작품의 기록. 없거나 실패하면 null. */
export async function getWorkProgress(
  email: string,
  workId: string,
): Promise<ReadingProgress | null> {
  if (!isProgressEnabled()) {
    return null;
  }
  try {
    return parseStoredProgress(await run(['HGET', keyOf(email), workId]));
  } catch (error) {
    warnOnce(error);
    return null;
  }
}

/** 기록 저장. 실패해도 던지지 않고 false. */
export async function saveProgress(email: string, input: ProgressInput): Promise<boolean> {
  if (!isProgressEnabled()) {
    return false;
  }
  const { workId, ...position } = input;
  try {
    await run(['HSET', keyOf(email), workId, JSON.stringify({ ...position, at: Date.now() })]);
    return true;
  } catch (error) {
    warnOnce(error);
    return false;
  }
}
