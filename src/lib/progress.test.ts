import { describe, expect, it } from 'vitest';
import { isSamePosition, parseProgressInput, parseStoredProgress, progressLabel } from './progress';

const valid = {
  workId: 'fakework0001',
  episodeId: 'fakeep000001',
  episodeName: '1화',
  index: 3,
  offset: 0.42,
  done: false,
};

describe('parseProgressInput', () => {
  it('올바른 입력을 받는다', () => {
    expect(parseProgressInput(valid)).toEqual(valid);
  });

  it('offset 은 0~1 로 자른다', () => {
    expect(parseProgressInput({ ...valid, offset: 1.7 })?.offset).toBe(1);
    expect(parseProgressInput({ ...valid, offset: -0.2 })?.offset).toBe(0);
  });

  it.each([
    ['객체가 아님', 'text'],
    ['잘못된 작품 id', { ...valid, workId: "x' or 1=1" }],
    ['잘못된 회차 id', { ...valid, episodeId: '../etc' }],
    ['빈 회차 이름', { ...valid, episodeName: '' }],
    ['너무 긴 회차 이름', { ...valid, episodeName: 'a'.repeat(201) }],
    ['소수 순번', { ...valid, index: 1.5 }],
    ['음수 순번', { ...valid, index: -1 }],
    ['숫자가 아닌 offset', { ...valid, offset: 'half' }],
    ['NaN offset', { ...valid, offset: Number.NaN }],
    ['done 누락', { ...valid, done: undefined }],
  ])('%s 는 거부한다', (_label, value) => {
    expect(parseProgressInput(value)).toBeNull();
  });
});

describe('parseStoredProgress', () => {
  const position = {
    episodeId: valid.episodeId,
    episodeName: valid.episodeName,
    index: valid.index,
    offset: valid.offset,
    done: valid.done,
  };

  it('저장된 JSON 을 읽는다 (workId 는 저장하지 않는다)', () => {
    expect(parseStoredProgress(JSON.stringify({ ...position, at: 123 }))).toEqual({
      ...position,
      at: 123,
    });
  });

  it('깨진 값은 null', () => {
    expect(parseStoredProgress('{broken')).toBeNull();
    expect(parseStoredProgress(null)).toBeNull();
    expect(parseStoredProgress(JSON.stringify(position))).toBeNull();
  });
});

describe('isSamePosition', () => {
  const base = { episodeId: 'fakeep000001', index: 2, offset: 0.5, done: false };

  it('1% 안쪽 차이는 같은 위치로 본다', () => {
    expect(isSamePosition(base, { ...base, offset: 0.501 })).toBe(true);
  });

  it('회차·순번·비율·완료가 다르면 다른 위치', () => {
    expect(isSamePosition(null, base)).toBe(false);
    expect(isSamePosition(base, { ...base, episodeId: 'fakeep000002' })).toBe(false);
    expect(isSamePosition(base, { ...base, index: 3 })).toBe(false);
    expect(isSamePosition(base, { ...base, offset: 0.6 })).toBe(false);
    expect(isSamePosition(base, { ...base, done: true })).toBe(false);
  });
});

describe('progressLabel', () => {
  it('읽는 중 / 끝까지 읽음', () => {
    expect(progressLabel({ episodeName: '12화', done: false })).toBe('12화 읽는 중');
    expect(progressLabel({ episodeName: '12화', done: true })).toBe('12화까지 읽음');
  });
});
