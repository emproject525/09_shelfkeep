'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  DEFAULT_READER_SETTINGS,
  READER_CONFIG,
  parseReaderSettings,
  readerCssVars,
  type ReaderColor,
  type ReaderGap,
  type ReaderLeading,
  type ReaderSettings,
} from '@/lib/reader-settings';

const CHANGE_EVENT = 'shelfkeep:reader-change';

// useSyncExternalStore 는 같은 값이면 같은 참조를 원하므로 원문 문자열 기준으로 캐시한다.
let cachedRaw: string | null | undefined;
let cachedSettings: ReaderSettings = DEFAULT_READER_SETTINGS;

function readSettings(): ReaderSettings {
  const raw = localStorage.getItem(READER_CONFIG.storageKey);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = parseReaderSettings(raw);
  }
  return cachedSettings;
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function applySettings(settings: ReaderSettings) {
  for (const [name, value] of Object.entries(readerCssVars(settings))) {
    document.documentElement.style.setProperty(name, value);
  }
}

function saveSettings(settings: ReaderSettings) {
  localStorage.setItem(READER_CONFIG.storageKey, JSON.stringify(settings));
  applySettings(settings);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const LEADING_LABELS: Record<ReaderLeading, string> = {
  compact: '좁게',
  normal: '보통',
  relaxed: '넓게',
};
const GAP_LABELS: Record<ReaderGap, string> = { none: '없음', normal: '보통', wide: '넓게' };
const COLOR_LABELS: Record<ReaderColor, string> = {
  ink: '기본',
  gray: '회색',
  sepia: '세피아',
  sea: '바다',
  black: '검정',
};

/** 텍스트 회차 뷰어 헤더의 '가' 버튼과 보기 설정 패널 */
export function ReaderSettingsButton() {
  const settings = useSyncExternalStore(subscribe, readSettings, () => DEFAULT_READER_SETTINGS);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // 클라이언트 이동으로 처음 들어온 경우 등, 인라인 스크립트가 안 돌았어도 설정이 적용되게 한다.
  useEffect(() => {
    applySettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !rootRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const update = (patch: Partial<ReaderSettings>) => saveSettings({ ...settings, ...patch });
  const { min, max, step } = READER_CONFIG.size;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="보기 설정"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`px-2 py-1 text-sm font-semibold transition-colors ${open ? 'text-accent' : 'text-ink-soft hover:text-ink'}`}
      >
        가
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="보기 설정"
          className="absolute top-full right-0 mt-2 w-72 border border-ink bg-paper p-4 text-sm shadow-[2px_3px_0_-1px_rgba(15,42,48,0.12)]"
        >
          <Row label="글자 크기">
            <div className="flex items-center gap-1">
              <StepButton
                label="글자 작게"
                disabled={settings.size <= min}
                onClick={() => update({ size: settings.size - step })}
              >
                가−
              </StepButton>
              <span aria-live="polite" className="w-10 text-center tabular-nums">
                {settings.size}
              </span>
              <StepButton
                label="글자 크게"
                disabled={settings.size >= max}
                onClick={() => update({ size: settings.size + step })}
              >
                가+
              </StepButton>
            </div>
          </Row>

          <Row label="줄 간격">
            <Segmented
              label="줄 간격"
              options={LEADING_LABELS}
              value={settings.leading}
              onChange={(leading) => update({ leading })}
            />
          </Row>

          <Row label="문단 간격">
            <Segmented
              label="문단 간격"
              options={GAP_LABELS}
              value={settings.gap}
              onChange={(gap) => update({ gap })}
            />
          </Row>

          <Row label="글자색">
            <div role="radiogroup" aria-label="글자색" className="flex gap-2">
              {READER_CONFIG.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={settings.color === color}
                  aria-label={COLOR_LABELS[color]}
                  title={COLOR_LABELS[color]}
                  onClick={() => update({ color })}
                  style={{ backgroundColor: `var(--reader-${color})` }}
                  className={`size-6 rounded-[2px] ring-offset-2 ring-offset-paper ${settings.color === color ? 'ring-2 ring-accent' : 'ring-1 ring-rule'}`}
                />
              ))}
            </div>
          </Row>

          <button
            type="button"
            onClick={() => saveSettings(DEFAULT_READER_SETTINGS)}
            className="mt-2 text-xs text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            기본값으로
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-rule py-2.5 last-of-type:border-b-0">
      <span className="text-ink-soft">{label}</span>
      {children}
    </div>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="border border-rule px-2 py-0.5 hover:border-ink disabled:opacity-30 disabled:hover:border-rule"
    >
      {children}
    </button>
  );
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex border border-rule">
      {(Object.entries(options) as [T, string][]).map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          onClick={() => onChange(key)}
          className={`px-2.5 py-0.5 ${value === key ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
