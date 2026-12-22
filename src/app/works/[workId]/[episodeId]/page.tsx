import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { requireUser } from '@/lib/auth';
import { getEpisodeImages, getWork, isDriveId } from '@/lib/drive';
import type { Episode } from '@/lib/types';

type Params = PageProps<'/works/[workId]/[episodeId]'>['params'];

export default function EpisodePage({ params }: PageProps<'/works/[workId]/[episodeId]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Viewer params={params} />
    </Suspense>
  );
}

async function Viewer({ params }: { params: Params }) {
  await requireUser();
  const { workId, episodeId } = await params;
  if (!isDriveId(workId) || !isDriveId(episodeId)) {
    notFound();
  }
  const [work, episodeResult] = await Promise.all([
    getWork(workId),
    getEpisodeImages(workId, episodeId),
  ]);
  if (!work || !episodeResult) {
    notFound();
  }

  const { episode, images } = episodeResult;
  const index = work.episodes.findIndex((item) => item.id === episodeId);
  const prev = work.episodes[index - 1];
  const next = work.episodes[index + 1];

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-3xl items-center gap-3 px-3 sm:h-14 sm:px-4">
          <Link
            href={`/works/${workId}`}
            aria-label="회차 목록"
            className="shrink-0 rounded-md px-2 py-1 text-muted hover:bg-surface hover:text-foreground"
          >
            ←
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted">{work.work.name}</p>
            <p className="truncate text-sm font-medium">{episode.name}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1">
        {images.length === 0 ? (
          <p className="py-20 text-center text-muted">이미지가 없습니다.</p>
        ) : (
          // 세로 스크롤 웹툰처럼 이미지 사이 여백 없이 붙여서 보여준다.
          <div className="flex flex-col">
            {images.map((image, i) => (
              // 인증 쿠키가 필요한 이미지라 next/image 최적화 대신 일반 img 를 쓴다.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={image.id}
                src={`/api/image/${image.id}`}
                alt={`${episode.name} ${i + 1}`}
                loading={i < 3 ? 'eager' : 'lazy'}
                decoding="async"
                className="block h-auto w-full"
              />
            ))}
          </div>
        )}
      </main>

      <EpisodeNav workId={workId} prev={prev} next={next} />
    </>
  );
}

function EpisodeNav({ workId, prev, next }: { workId: string; prev?: Episode; next?: Episode }) {
  const base =
    'flex-1 truncate rounded-lg border border-border px-3 py-2.5 text-center text-sm transition';
  return (
    <nav className="sticky bottom-0 z-20 border-t border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-3xl gap-2 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
        {prev ? (
          <Link href={`/works/${workId}/${prev.id}`} className={`${base} hover:border-accent`}>
            ← 이전화
          </Link>
        ) : (
          <span className={`${base} text-muted opacity-40`}>← 이전화</span>
        )}
        <Link href={`/works/${workId}`} className={`${base} max-w-24 hover:border-accent`}>
          목록
        </Link>
        {next ? (
          <Link href={`/works/${workId}/${next.id}`} className={`${base} hover:border-accent`}>
            다음화 →
          </Link>
        ) : (
          <span className={`${base} text-muted opacity-40`}>다음화 →</span>
        )}
      </div>
    </nav>
  );
}
