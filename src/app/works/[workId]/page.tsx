import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Cover } from '@/components/Cover';
import { Loading } from '@/components/Loading';
import { SiteHeader } from '@/components/SiteHeader';
import { requireUser } from '@/lib/auth';
import { getWork, isDriveId } from '@/lib/drive';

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
  await requireUser();
  const { workId } = await params;
  const result = isDriveId(workId) ? await getWork(workId) : null;
  if (!result) {
    notFound();
  }
  const { work, episodes } = result;
  const first = episodes[0];
  const digits = String(episodes.length).length;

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
          <Cover workId={work.id} title={work.name} className="w-28 shrink-0 sm:w-36 md:w-full" />
          <div className="flex min-w-0 flex-col justify-end gap-3 md:justify-start">
            <h1 className="font-serif text-2xl leading-snug font-bold break-keep sm:text-3xl">
              {work.name}
            </h1>
            <p className="text-sm text-ink-soft">총 {episodes.length}화</p>
            {first && (
              <Link
                href={`/works/${work.id}/${first.id}`}
                className="mt-1 self-start bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-stamp md:self-stretch md:text-center"
              >
                첫 화 보기
              </Link>
            )}
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <h2 className="border-b border-ink pb-2 font-serif text-lg font-bold">목차</h2>
          {episodes.length === 0 ? (
            <p className="py-20 text-center font-serif text-ink-soft">회차가 없습니다.</p>
          ) : (
            <ol className="lg:columns-2 lg:gap-10">
              {episodes.map((episode, index) => (
                <li key={episode.id} className="break-inside-avoid border-b border-rule">
                  <Link
                    href={`/works/${work.id}/${episode.id}`}
                    className="group flex items-baseline gap-4 py-3 text-sm"
                  >
                    <span className="w-8 shrink-0 font-serif text-ink-soft tabular-nums">
                      {String(index + 1).padStart(Math.max(2, digits), '0')}
                    </span>
                    <span className="min-w-0 flex-1 truncate group-hover:text-stamp group-hover:underline group-hover:underline-offset-4">
                      {episode.name}
                    </span>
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
