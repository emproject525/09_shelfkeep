'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  workId: string;
  title: string;
  /** 따로 모은 폴더의 작품이면 표지 왼쪽 위에 PRIVATE 표시 */
  isPrivate?: boolean;
  className?: string;
};

/**
 * 작품 표지. 표지를 못 불러오면 천 장정 책처럼 제목만 크게 찍힌 표지로 대체한다.
 */
export function Cover({ workId, title, isPrivate = false, className = '' }: Props) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // 서버 렌더링된 img 가 hydration 전에 이미 실패했으면 onError 를 놓친다. 마운트 시점에 한 번 더 확인한다.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  return (
    <div
      className={`@container relative aspect-[3/4] overflow-hidden rounded-[2px] bg-paper-deep shadow-[0_1px_0_rgba(0,0,0,0.08),2px_3px_0_-1px_rgba(15,42,48,0.12)] ${className}`}
    >
      {failed ? (
        // 표지 폭에 비례하는 큰 글씨(cqw). 목록의 작은 카드와 상세의 큰 표지 모두 같은 비율로 찍힌다.
        <div className="absolute inset-2 flex items-start overflow-hidden border border-rule p-[8cqw]">
          <span className="line-clamp-6 text-[15cqw] leading-[1.15] font-bold break-keep wrap-anywhere text-ink">
            {title}
          </span>
        </div>
      ) : (
        // 인증 쿠키가 필요한 이미지라 next/image 최적화 대신 일반 img 를 쓴다.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={`/api/cover/${workId}`}
          alt={`${title} 표지`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
      {isPrivate && (
        <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-[2px] bg-ink/85 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wider text-paper">
          <LockIcon />
          PRIVATE
        </span>
      )}
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2.5" y="7" width="11" height="8" rx="1" fill="currentColor" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
