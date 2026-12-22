'use client';

import { useState } from 'react';

type Props = {
  workId: string;
  title: string;
  className?: string;
};

/**
 * 작품 표지. 표지를 못 불러오면 천 장정 책처럼 제목만 찍힌 표지로 대체한다.
 */
export function Cover({ workId, title, className = '' }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-[2px] bg-paper-deep shadow-[0_1px_0_rgba(0,0,0,0.08),2px_3px_0_-1px_rgba(31,28,24,0.12)] ${className}`}
    >
      {failed ? (
        <div className="absolute inset-2 flex items-start border border-rule p-3">
          <span className="font-serif text-sm leading-snug break-keep text-ink-soft">{title}</span>
        </div>
      ) : (
        // 인증 쿠키가 필요한 이미지라 next/image 최적화 대신 일반 img 를 쓴다.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/cover/${workId}`}
          alt={`${title} 표지`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
