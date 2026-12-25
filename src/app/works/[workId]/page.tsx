import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { Cover } from '@/components/Cover';
import { Loading } from '@/components/Loading';
import { SiteHeader } from '@/components/SiteHeader';
import { requireUser } from '@/lib/auth';
import { accessibleRoots, getWork, isDriveId } from '@/lib/drive';
import type { WorkInfo } from '@/lib/types';
import { twitterHandle } from '@/lib/work-info';
import { formatCount } from '@/lib/format';
import { progressLabel } from '@/lib/progress';
import { getWorkProgress } from '@/lib/progress-store';

export default function WorkPage({ params }: PageProps<'/works/[workId]'>) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Suspense fallback={<Loading />}>
          <WorkDetail params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function WorkDetail({ params }: Pick<PageProps<'/works/[workId]'>, 'params'>) {
  const user = await requireUser();
  const { workId } = await params;
  if (!isDriveId(workId)) {
    notFound();
  }
  const [result, progress] = await Promise.all([
    getWork(workId, accessibleRoots(user.email)),
    getWorkProgress(user.email, workId),
  ]);
  if (!result) {
    notFound();
  }
  const { work, info, episodes } = result;
  const digits = String(episodes.length).length;

  // 읽은 위치: 읽는 중이면 그 회차를 이어서, 끝까지 읽었으면 다음 회차로.
  const readIndex = progress ? episodes.findIndex((item) => item.id === progress.episodeId) : -1;
  const reading = readIndex >= 0 ? episodes[readIndex] : undefined;
  const nextAfterRead = progress?.done ? episodes[readIndex + 1] : undefined;
  const target = nextAfterRead ?? reading ?? episodes[0];
  const targetLabel = nextAfterRead
    ? `${nextAfterRead.name} 보기`
    : reading
      ? `${reading.name} 이어 보기`
      : '첫 화 보기';
  /** 이 순번보다 앞의 회차는 읽은 것으로 흐리게 표시 */
  const readUntil = readIndex < 0 ? 0 : progress?.done ? readIndex + 1 : readIndex;

  return (
    <>
      <Link
        href="/"
        className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline"
      >
        ← 서재
      </Link>

      <div className="mt-6 flex flex-col gap-8 md:flex-row md:gap-12">
        <aside className="flex gap-5 md:w-56 md:shrink-0 md:flex-col">
          <Cover
            workId={work.id}
            title={work.name}
            isPrivate={work.private}
            className="w-28 shrink-0 sm:w-36 md:w-full"
          />
          <div className="flex min-w-0 flex-col justify-end gap-3 md:justify-start">
            <div>
              {info.kind && <p className="mb-1 text-xs font-semibold text-accent">{info.kind}</p>}
              <h1 className="text-2xl leading-snug font-bold break-keep sm:text-3xl">
                {work.name}
              </h1>
            </div>
            <WorkInfoList info={info} />
            <p className="text-sm text-ink-soft">
              총 {formatCount(episodes.length)}화
              {progress && reading && (
                <span className="text-accent"> · {progressLabel(progress)}</span>
              )}
            </p>
            {target && (
              <Link
                href={`/works/${work.id}/${target.id}`}
                className="mt-1 self-start bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent md:self-stretch md:text-center"
              >
                {targetLabel}
              </Link>
            )}
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <h2 className="border-b border-ink pb-2 text-lg font-bold">목차</h2>
          {episodes.length === 0 ? (
            <p className="py-20 text-center text-ink-soft">회차가 없습니다.</p>
          ) : (
            <ol className="lg:columns-2 lg:gap-10">
              {episodes.map((episode, index) => (
                <li key={episode.id} className="break-inside-avoid border-b border-rule">
                  <Link
                    href={`/works/${work.id}/${episode.id}`}
                    className="group flex items-baseline gap-4 py-3 text-sm"
                  >
                    <span className="w-8 shrink-0 text-ink-soft tabular-nums">
                      {String(index + 1).padStart(Math.max(2, digits), '0')}
                    </span>
                    <span
                      className={`min-w-0 flex-1 truncate group-hover:text-accent group-hover:underline group-hover:underline-offset-4 ${index < readUntil ? 'text-ink-soft/70' : ''}`}
                    >
                      {episode.name}
                    </span>
                    {index === readIndex && !progress?.done && (
                      <span className="shrink-0 text-xs text-accent">읽는 중</span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

/** 작가, 작가 트위터, 플랫폼. 값이 있는 항목만 보여준다. */
function WorkInfoList({ info }: { info: WorkInfo }) {
  const rows: [string, ReactNode][] = [];
  if (info.author) {
    rows.push(['작가', info.author]);
  }
  if (info.authorTwitter) {
    rows.push(['트위터', <TwitterLink key="twitter" value={info.authorTwitter} />]);
  }
  if (info.platform) {
    rows.push(['플랫폼', info.platform]);
  }
  if (rows.length === 0) {
    return null;
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-y border-rule py-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-ink-soft">{label}</dt>
          <dd className="min-w-0 break-all">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 핸들을 알아볼 수 있을 때만 X 프로필 링크를 만든다. 그 외는 글자 그대로. */
function TwitterLink({ value }: { value: string }) {
  const handle = twitterHandle(value);
  if (!handle) {
    return value;
  }
  return (
    <a
      href={`https://x.com/${handle}`}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-4 hover:text-accent"
    >
      @{handle}
    </a>
  );
}
