// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_READER_SETTINGS,
  READER_CONFIG,
  READER_INIT_SCRIPT,
  parseReaderSettings,
  readerCssVars,
} from './reader-settings';

describe('parseReaderSettings', () => {
  it('저장값이 없거나 깨졌으면 기본값', () => {
    expect(parseReaderSettings(null)).toEqual(DEFAULT_READER_SETTINGS);
    expect(parseReaderSettings('{not json')).toEqual(DEFAULT_READER_SETTINGS);
    expect(parseReaderSettings('"text"')).toEqual(DEFAULT_READER_SETTINGS);
  });

  it('올바른 값은 그대로 읽는다', () => {
    const saved = { size: 20, leading: 'relaxed', gap: 'wide', color: 'sepia' };
    expect(parseReaderSettings(JSON.stringify(saved))).toEqual(saved);
  });

  it('범위 밖이거나 모르는 값은 항목별로 기본값', () => {
    const saved = { size: 99, leading: 'huge', gap: 'wide', color: 'red' };
    expect(parseReaderSettings(JSON.stringify(saved))).toEqual({
      ...DEFAULT_READER_SETTINGS,
      gap: 'wide',
    });
    expect(parseReaderSettings(JSON.stringify({ size: 17.5 })).size).toBe(17);
  });
});

describe('readerCssVars', () => {
  it('설정을 CSS 변수로 바꾼다', () => {
    expect(readerCssVars({ size: 20, leading: 'compact', gap: 'none', color: 'sea' })).toEqual({
      '--reader-size': '20px',
      '--reader-leading': '1.6',
      '--reader-gap': '0em',
      '--reader-color': 'var(--reader-sea)',
    });
  });
});

describe('READER_INIT_SCRIPT', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('style');
  });

  it('저장된 설정을 <html> CSS 변수로 적용한다', () => {
    localStorage.setItem(READER_CONFIG.storageKey, JSON.stringify({ size: 22, color: 'black' }));
    new Function(READER_INIT_SCRIPT)();
    const style = document.documentElement.style;
    expect(style.getPropertyValue('--reader-size')).toBe('22px');
    expect(style.getPropertyValue('--reader-color')).toBe('var(--reader-black)');
    expect(style.getPropertyValue('--reader-leading')).toBe('1.9');
  });

  it('저장값이 깨져도 에러 없이 기본값을 적용한다', () => {
    localStorage.setItem(READER_CONFIG.storageKey, '{broken');
    expect(() => new Function(READER_INIT_SCRIPT)()).not.toThrow();
    expect(document.documentElement.style.getPropertyValue('--reader-size')).toBe('17px');
  });
});
