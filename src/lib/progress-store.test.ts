import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// 저장소가 실패해도 화면은 그대로 동작해야 한다: 모든 함수는 던지지 않고 '기록 없음'을 돌려준다.
const { getAllProgress, getWorkProgress, saveProgress, isProgressEnabled } =
  await import('./progress-store');

const stored = JSON.stringify({
  episodeId: 'fakeep000001',
  episodeName: '1화',
  index: 2,
  offset: 0.5,
  done: false,
  at: 1,
});
const input = {
  workId: 'fakework0001',
  episodeId: 'fakeep000001',
  episodeName: '1화',
  index: 2,
  offset: 0.5,
  done: false,
};

beforeEach(() => {
  vi.stubEnv('E2E_FAKE_DRIVE', '');
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.com');
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const respond = (body: unknown, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );

describe('progress-store', () => {
  it('설정이 없으면 꺼지고 요청도 보내지 않는다', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('KV_REST_API_URL', '');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    expect(isProgressEnabled()).toBe(false);
    await expect(getAllProgress('me@example.com')).resolves.toEqual({});
    await expect(saveProgress('me@example.com', input)).resolves.toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('Vercel 마켓플레이스 이름(KV_REST_API_*)도 받는다', () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
    vi.stubEnv('KV_REST_API_URL', 'https://kv.example.com');
    vi.stubEnv('KV_REST_API_TOKEN', 'token');
    expect(isProgressEnabled()).toBe(true);
  });

  it('HGETALL 결과를 작품별 기록으로 바꾸고 깨진 값은 버린다', async () => {
    respond({ result: ['fakework0001', stored, 'fakework0002', '{broken'] });
    const result = await getAllProgress('me@example.com');
    expect(Object.keys(result)).toEqual(['fakework0001']);
    expect(result.fakework0001.episodeName).toBe('1화');
  });

  it('저장 요청은 계정별 해시에 HSET 한다', async () => {
    respond({ result: 1 });
    await expect(saveProgress('Me@Example.com', input)).resolves.toBe(true);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('https://redis.example.com');
    const command = JSON.parse(String(init?.body));
    expect(command.slice(0, 3)).toEqual([
      'HSET',
      'shelfkeep:progress:me@example.com',
      'fakework0001',
    ]);
    expect(JSON.parse(command[3])).toMatchObject({ episodeId: 'fakeep000001', index: 2 });
  });

  it('무료 한도 초과 등 에러 응답이면 기록 없음', async () => {
    respond({ error: 'ERR max requests limit exceeded' }, 400);
    await expect(getAllProgress('me@example.com')).resolves.toEqual({});
    await expect(getWorkProgress('me@example.com', 'fakework0001')).resolves.toBeNull();
    await expect(saveProgress('me@example.com', input)).resolves.toBe(false);
  });

  it('네트워크 실패·시간 초과여도 던지지 않는다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('The operation timed out.', 'TimeoutError');
      }),
    );
    await expect(getAllProgress('me@example.com')).resolves.toEqual({});
    await expect(getWorkProgress('me@example.com', 'fakework0001')).resolves.toBeNull();
    await expect(saveProgress('me@example.com', input)).resolves.toBe(false);
  });
});
