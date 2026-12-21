'use client';

import { useState } from 'react';

type Props = {
  workId: string;
  title: string;
  className?: string;
};

/** 작품 표지. 표지를 못 불러오면 제목 첫 글자로 대체한다. */
export function Cover({ workId, title, className = '' }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative aspect-[3/4] overflow-hidden rounded-lg bg-surface ${className}`}>
      {failed ? (
        <div className="flex h-full items-center justify-center text-4xl font-bold text-muted">
          {title.slice(0, 1)}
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
