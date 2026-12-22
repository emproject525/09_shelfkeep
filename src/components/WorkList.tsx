'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Work } from '@/lib/types';
import { Cover } from './Cover';

export function WorkList({ works }: { works: Work[] }) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return keyword ? works.filter((work) => work.name.toLowerCase().includes(keyword)) : works;
  }, [works, query]);

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 border-b border-rule pb-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">
          서재
          <span className="ml-3 align-middle font-sans text-sm font-normal text-ink-soft">
            {works.length}편
          </span>
        </h1>
        <label className="flex items-center gap-2 border-b border-ink pb-1 sm:w-64">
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
        <p className="py-24 text-center font-serif text-ink-soft">
          {works.length === 0 ? '드라이브 폴더에 작품이 없습니다.' : '검색 결과가 없습니다.'}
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
