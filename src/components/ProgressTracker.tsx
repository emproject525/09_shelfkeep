'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { isSamePosition, type ReadingProgress } from '@/lib/progress';

type Position = Pick<ReadingProgress, 'index' | 'offset' | 'done'>;

type Props = {
  workId: string;
  episodeId: string;
  episodeName: string;
  /** 이 회차에 저장된 위치가 있으면 그 자리로 이동한다. */
  restore: Pick<ReadingProgress, 'index' | 'offset'> | null;
};

/** 위치 기준이 되는 요소 (뷰어의 이미지 / 텍스트 문단) */
const ANCHOR_SELECTOR = '[data-anchor]';
/** 끝에서 이만큼(px) 안쪽까지 내려오면 다 읽은 것으로 본다. */
const DONE_MARGIN = 120;
/** 저장된 위치로 이동한 뒤, 위쪽 이미지가 로드되며 밀리는 것을 이 시간 동안 바로잡는다. */
const REANCHOR_MS = 8000;

const anchors = () => Array.from(document.querySelectorAll<HTMLElement>(ANCHOR_SELECTOR));

/** 고정 헤더 아래를 화면 맨 위로 본다. */
const viewTop = () => document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;

/** 화면 맨 위에 걸친 요소의 순번과 그 안에서 내려온 비율 */
function measure(): Position {
  const top = viewTop();
  const list = anchors();
  const done =
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - DONE_MARGIN;
  for (let i = 0; i < list.length; i += 1) {
    const rect = list[i].getBoundingClientRect();
    if (rect.bottom > top) {
      const offset = rect.height > 0 ? (top - rect.top) / rect.height : 0;
      return { index: i, offset: Math.min(1, Math.max(0, offset)), done };
    }
  }
  return { index: Math.max(0, list.length - 1), offset: 1, done };
}

/** 저장된 위치로 스크롤하고, 실제로 이동한 scrollY 를 돌려준다. */
function scrollToPosition({ index, offset }: Pick<Position, 'index' | 'offset'>): number {
  const list = anchors();
  const target = list[Math.min(index, list.length - 1)];
  if (target) {
    const rect = target.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + rect.top + rect.height * offset - viewTop() });
  }
  return window.scrollY;
}

/** 복원 중 이만큼(px) 넘게 벗어나면 사용자가 직접 스크롤한 것으로 본다 (스크롤바 드래그 등). */
const USER_SCROLL_THRESHOLD = 48;

/**
 * 뷰어의 읽은 위치를 추적하고, 페이지를 떠날 때 한 번만 서버에 보낸다.
 * (스크롤 중에는 메모리에만 기록 → 저장소 사용량 최소화. 위치가 그대로면 다시 보내지 않는다.)
 */
export function ProgressTracker({ workId, episodeId, episodeName, restore }: Props) {
  const router = useRouter();

  useEffect(() => {
    let current: Position = restore
      ? { ...restore, done: false }
      : { index: 0, offset: 0, done: false };
    let lastSent: (Position & { episodeId: string }) | null = null;
    let restoring = !!restore;
    let frame = 0;

    /**
     * beacon: 탭 닫기·앱 전환. 페이지가 사라지는 중에도 전송된다.
     * navigate: 사이트 안 이동. Next 는 다음 페이지를 이 컴포넌트가 사라지기 전에 받아 오므로,
     *   저장이 끝난 뒤 router.refresh() 로 목록/작품 페이지의 '읽는 중' 표시를 새 값으로 다시 그린다.
     */
    const send = (mode: 'beacon' | 'navigate') => {
      const payload = { ...current, episodeId };
      if (isSamePosition(lastSent, payload)) {
        return;
      }
      lastSent = payload;
      const body = JSON.stringify({ ...payload, workId, episodeName });
      if (
        mode === 'beacon' &&
        navigator.sendBeacon?.('/api/progress', new Blob([body], { type: 'application/json' }))
      ) {
        return;
      }
      void fetch('/api/progress', {
        method: 'POST',
        body,
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
      })
        .then((res) => {
          if (mode === 'navigate' && res.ok) {
            router.refresh();
          }
        })
        .catch(() => {});
    };
    const sendOnPageHide = () => send('beacon');

    let restoredY = 0;
    const onScroll = () => {
      if (restoring) {
        if (Math.abs(window.scrollY - restoredY) <= USER_SCROLL_THRESHOLD) {
          return;
        }
        stopRestoring();
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        current = measure();
      });
    };

    // 저장된 위치 복원: 이미지가 로드되며 높이가 바뀌는 동안 같은 자리를 유지하고,
    // 사용자가 직접 스크롤하면 바로 멈춘다.
    let observer: ResizeObserver | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stopRestoring = () => {
      if (!restoring) {
        return;
      }
      restoring = false;
      observer?.disconnect();
      clearTimeout(timer);
      current = measure();
    };
    if (restore) {
      restoredY = scrollToPosition(restore);
      const main = document.querySelector('main');
      observer = new ResizeObserver(() => {
        if (restoring) {
          restoredY = scrollToPosition(restore);
        }
      });
      if (main) {
        observer.observe(main);
      }
      timer = setTimeout(stopRestoring, REANCHOR_MS);
    }
    const userEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    for (const type of userEvents) {
      window.addEventListener(type, stopRestoring, { passive: true });
    }

    const onHidden = () => {
      if (document.visibilityState === 'hidden') {
        send('beacon');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', sendOnPageHide);

    return () => {
      // 다른 페이지로 이동 (Next 클라이언트 이동). 마지막으로 기록해 둔 위치를 보낸다.
      send('navigate');
      cancelAnimationFrame(frame);
      observer?.disconnect();
      clearTimeout(timer);
      for (const type of userEvents) {
        window.removeEventListener(type, stopRestoring);
      }
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', sendOnPageHide);
    };
    // restore 는 처음 진입할 때의 값만 쓴다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workId, episodeId, episodeName, router]);

  return null;
}
