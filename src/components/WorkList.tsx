'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { Work, WorkKind } from '@/lib/types';
import { Cover } from './Cover';
import { formatCount } from '@/lib/format';

/** URL(?kind=) 값 ↔ 종류. 작품 상세에서 돌아와도 필터가 유지되도록 URL 에 둔다. */
const KIND_PARAMS: Record<string, WorkKind> = { webtoon: '웹툰', novel: '웹소설' };

export function WorkList({
  works,
  readingLabels = {},
}: {
  works: Work[];
  /** workId → 읽은 위치 문구 ('12화 읽는 중') */
  readingLabels?: Record<string, string>;
}) {
  const [query, setQuery] = useState('');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const kindParam = searchParams.get('kind') ?? '';
  const kind: WorkKind | undefined = KIND_PARAMS[kindParam];

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return works.filter(
      (work) =>
        (!kind || work.kind === kind) && (!keyword || work.name.toLowerCase().includes(keyword)),
    );
  }, [works, query, kind]);

  // info.txt 로 종류를 적은 작품이 하나도 없으면 필터를 보여주지 않는다.
  const showKindFilter = works.some((work) => work.kind);
  const kindTabs: { param: string; label: string; count: number }[] = [
    { param: '', label: '전체', count: works.length },
    ...Object.entries(KIND_PARAMS).map(([param, label]) => ({
      param,
      label,
      count: works.filter((work) => work.kind === label).length,
    })),
  ];

  const selectKind = (param: string) => {
    router.replace(param ? `${pathname}?kind=${param}` : pathname, { scroll: false });
  };

  return (
    <>
      <h1 className="sr-only">서재</h1>

      {/* 종류 탭(왼쪽)과 검색(오른쪽)을 한 줄에. 모바일은 검색이 위, 탭이 구분선에 붙는다. */}
      <div className="mb-8 flex flex-col-reverse gap-4 border-b border-rule sm:flex-row sm:items-end sm:justify-between">
        {showKindFilter ? (
          <div role="group" aria-label="종류" className="-mb-px flex gap-5 text-sm">
            {kindTabs.map(({ param, label, count }) => {
              const selected = (KIND_PARAMS[kindParam] ? kindParam : '') === param;
              return (
                <button
                  key={param}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectKind(param)}
                  className={`border-b-2 pb-2.5 transition-colors ${
                    selected
                      ? 'border-accent font-semibold text-ink'
                      : 'border-transparent text-ink-soft hover:text-ink'
                  }`}
                >
                  {label}
                  <span className="ml-1 text-xs text-ink-soft tabular-nums">
                    {formatCount(count)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <span />
        )}
        <label className="mb-3 flex items-center gap-2 border-b border-ink pb-1 sm:w-64">
          <span className="sr-only">작품 검색</span>
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="작품 검색"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink-soft"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <p className="py-24 text-center text-ink-soft">
          {works.length === 0 ? '드라이브 폴더에 작품이 없습니다.' : '조건에 맞는 작품이 없습니다.'}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((work) => (
            <li key={work.id}>
              <Link href={`/works/${work.id}`} className="group block">
                <Cover
                  workId={work.id}
                  title={work.name}
                  className="transition-transform duration-150 group-hover:-translate-y-1"
                />
                <p className="mt-3 line-clamp-2 text-sm leading-snug group-hover:underline group-hover:underline-offset-4">
                  {work.name}
                </p>
                {work.kind && <p className="mt-0.5 text-xs text-ink-soft">{work.kind}</p>}
                {readingLabels[work.id] && (
                  <p className="mt-0.5 truncate text-xs text-accent">{readingLabels[work.id]}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="text-ink-soft">
      <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
