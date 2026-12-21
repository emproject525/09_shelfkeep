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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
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

  return (
    <div className="flex flex-col gap-6 md:flex-row md:gap-10">
      <aside className="flex gap-4 md:w-60 md:shrink-0 md:flex-col">
        <Cover workId={work.id} title={work.name} className="w-28 shrink-0 sm:w-36 md:w-full" />
        <div className="flex min-w-0 flex-col justify-end gap-3 md:justify-start">
          <h1 className="text-xl font-bold leading-snug break-keep sm:text-2xl">{work.name}</h1>
          <p className="text-sm text-muted">총 {episodes.length}화</p>
          {first && (
            <Link
              href={`/works/${work.id}/${first.id}`}
              className="rounded-lg bg-accent px-4 py-2.5 text-center text-sm font-semibold text-neutral-950 transition hover:opacity-90"
            >
              첫 화 보기
            </Link>
          )}
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <Link href="/" className="mb-4 inline-block text-sm text-muted hover:text-foreground">
          ← 서재로
        </Link>
        {episodes.length === 0 ? (
          <p className="py-20 text-center text-muted">회차가 없습니다.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {episodes.map((episode) => (
              <li key={episode.id}>
                <Link
                  href={`/works/${work.id}/${episode.id}`}
                  className="block truncate rounded-lg border border-border bg-surface px-4 py-3 text-sm transition hover:border-accent"
                >
                  {episode.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
