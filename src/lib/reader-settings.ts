/**
 * 텍스트 회차 보기 설정 (글자 크기, 줄 간격, 문단 간격, 글자색).
 * localStorage 에 저장하고, <html> 의 CSS 변수(--reader-*)로 본문에 적용한다.
 *
 * parseReaderSettings / readerCssVars 는 첫 페인트 전에 실행되는 인라인 스크립트에도
 * 문자열로 들어가므로(READER_INIT_SCRIPT) 바깥 변수를 참조하지 않는 순수 함수로 유지한다.
 */

export const READER_CONFIG = {
  storageKey: 'shelfkeep:reader',
  size: { min: 14, max: 28, step: 1 },
  leadings: { compact: 1.6, normal: 1.9, relaxed: 2.3 },
  gaps: { none: 0, normal: 0.6, wide: 1.4 },
  colors: ['ink', 'gray', 'sepia', 'sea', 'black'],
  defaults: { size: 17, leading: 'normal', gap: 'normal', color: 'ink' },
} as const;

type Config = typeof READER_CONFIG;
export type ReaderLeading = keyof Config['leadings'];
export type ReaderGap = keyof Config['gaps'];
export type ReaderColor = Config['colors'][number];
export type ReaderSettings = {
  size: number;
  leading: ReaderLeading;
  gap: ReaderGap;
  color: ReaderColor;
};

export const DEFAULT_READER_SETTINGS: ReaderSettings = { ...READER_CONFIG.defaults };

/** 저장된 JSON 을 검증해 읽는다. 깨졌거나 범위를 벗어난 값은 기본값으로. */
export function parseReaderSettings(
  raw: string | null,
  config: Config = READER_CONFIG,
): ReaderSettings {
  const settings: ReaderSettings = { ...config.defaults };
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      data = parsed as Record<string, unknown>;
    }
  } catch {
    return settings;
  }
  if (
    typeof data.size === 'number' &&
    Number.isInteger(data.size) &&
    data.size >= config.size.min &&
    data.size <= config.size.max
  ) {
    settings.size = data.size;
  }
  if (typeof data.leading === 'string' && data.leading in config.leadings) {
    settings.leading = data.leading as ReaderLeading;
  }
  if (typeof data.gap === 'string' && data.gap in config.gaps) {
    settings.gap = data.gap as ReaderGap;
  }
  if (typeof data.color === 'string' && (config.colors as readonly string[]).includes(data.color)) {
    settings.color = data.color as ReaderColor;
  }
  return settings;
}

/** 설정 → <html> 에 걸 CSS 변수 */
export function readerCssVars(
  settings: ReaderSettings,
  config: Config = READER_CONFIG,
): Record<string, string> {
  return {
    '--reader-size': `${settings.size}px`,
    '--reader-leading': String(config.leadings[settings.leading]),
    '--reader-gap': `${config.gaps[settings.gap]}em`,
    '--reader-color': `var(--reader-${settings.color})`,
  };
}

/**
 * 첫 페인트 전에 저장된 설정을 적용하는 인라인 스크립트. (루트 레이아웃에서 beforeInteractive 로 실행)
 * 없으면 새로고침 직후 기본 크기로 그렸다가 바뀌는 깜빡임이 생긴다.
 */
export const READER_INIT_SCRIPT = `(function(c){try{var s=(${parseReaderSettings.toString()})(localStorage.getItem(c.storageKey),c);var v=(${readerCssVars.toString()})(s,c);for(var k in v)document.documentElement.style.setProperty(k,v[k]);}catch(e){}})(${JSON.stringify(READER_CONFIG)});`;
