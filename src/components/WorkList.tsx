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
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold sm:text-2xl">
          내 서재 <span className="text-base font-normal text-muted">{works.length}</span>
        </h1>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="작품 검색"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-20 text-center text-muted">
          {works.length === 0 ? '드라이브 폴더에 작품이 없습니다.' : '검색 결과가 없습니다.'}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((work) => (
            <li key={work.id}>
              <Link href={`/works/${work.id}`} className="group block">
                <Cover
                  workId={work.id}
                  title={work.name}
                  className="transition group-hover:ring-2 group-hover:ring-accent"
                />
                <p className="mt-2 line-clamp-2 text-sm leading-snug">{work.name}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
