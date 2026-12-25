import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { ProgressTracker } from '@/components/ProgressTracker';
import { ReaderSettingsButton } from '@/components/ReaderSettingsButton';
import { requireUser } from '@/lib/auth';
import { accessibleRoots, getEpisodeContent, getWork, isDriveId } from '@/lib/drive';
import type { Episode } from '@/lib/types';
import { formatCount } from '@/lib/format';
import { getWorkProgress, isProgressEnabled } from '@/lib/progress-store';

type Params = PageProps<'/works/[workId]/[episodeId]'>['params'];

export default function EpisodePage({ params }: PageProps<'/works/[workId]/[episodeId]'>) {
  return (
    <Suspense fallback={<Loading />}>
      <Viewer params={params} />
    </Suspense>
  );
}

async function Viewer({ params }: { params: Params }) {
  const user = await requireUser();
  const roots = accessibleRoots(user.email);
  const { workId, episodeId } = await params;
  if (!isDriveId(workId) || !isDriveId(episodeId)) {
    notFound();
  }
  const [work, episodeResult, progress] = await Promise.all([
    getWork(workId, roots),
    getEpisodeContent(workId, episodeId, roots),
    getWorkProgress(user.email, workId),
  ]);
  if (!work || !episodeResult) {
    notFound();
  }

  const { episode, images, text } = episodeResult;
  const index = work.episodes.findIndex((item) => item.id === episodeId);
  const prev = work.episodes[index - 1];
  const next = work.episodes[index + 1];
  // 이 회차를 읽다가 나갔으면 그 자리로. 끝까지 읽은 회차는 처음부터.
  const restore =
    progress && progress.episodeId === episodeId && !progress.done
      ? { index: progress.index, offset: progress.offset }
      : null;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-ink bg-paper">
        <div className="mx-auto flex h-12 max-w-3xl items-center gap-3 px-3 sm:h-14 sm:px-4">
          <Link
            href={`/works/${workId}`}
            aria-label="회차 목록"
            className="shrink-0 px-1 text-lg text-ink-soft hover:text-ink"
          >
            ←
          </Link>
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <p className="truncate font-bold">{episode.name}</p>
            <p className="hidden truncate text-xs text-ink-soft sm:block">{work.work.name}</p>
          </div>
          {episode.type === 'text' && <ReaderSettingsButton />}
          <p className="shrink-0 text-xs text-ink-soft tabular-nums">
            {formatCount(index + 1)} / {formatCount(work.episodes.length)}
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 bg-white">
        {episode.type === 'text' ? (
          <TextBody text={text} />
        ) : images.length === 0 ? (
          <p className="py-24 text-center text-ink-soft">이미지가 없습니다.</p>
        ) : (
          // 세로 스크롤 웹툰처럼 이미지 사이 여백 없이 붙여서 보여준다.
          <div className="flex flex-col">
            {images.map((image, i) => (
              // 인증 쿠키가 필요한 이미지라 next/image 최적화 대신 일반 img 를 쓴다.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={image.id}
                data-anchor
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
      {isProgressEnabled() && (
        <ProgressTracker
          workId={workId}
          episodeId={episodeId}
          episodeName={episode.name}
          restore={restore}
        />
      )}
      {next?.type === 'images' && (
        <Suspense fallback={null}>
          <PrefetchEpisode workId={workId} episodeId={next.id} roots={roots} />
        </Suspense>
      )}
    </>
  );
}

/**
 * 텍스트 회차 본문. 줄마다 <p> 로 나누고(원문은 한 줄 = 한 문단), 빈 줄은 한 줄 높이로 남긴다.
 * 글자 크기·줄 간격·문단 간격·글자색은 보기 설정의 CSS 변수(--reader-*)를 따른다.
 */
function TextBody({ text }: { text: string | null }) {
  if (text === null) {
    return <p className="py-24 text-center text-ink-soft">본문을 불러오지 못했습니다.</p>;
  }
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  if (lines.every((line) => !line.trim())) {
    return <p className="py-24 text-center text-ink-soft">내용이 없습니다.</p>;
  }
  return (
    <article className="mx-auto max-w-2xl px-5 py-10 text-[length:var(--reader-size,17px)] leading-[var(--reader-leading,1.9)] break-keep text-[color:var(--reader-color,var(--ink))] wrap-anywhere sm:px-8 sm:py-14 [&>p+p]:mt-[var(--reader-gap,0.6em)]">
      {lines.map((line, i) =>
        // 줄 순서가 바뀌지 않는 정적 본문이라 index 를 key 로 쓴다.
        line.trim() ? (
          <p key={i} data-anchor className="whitespace-pre-wrap">
            {line}
          </p>
        ) : (
          <p key={i} data-anchor aria-hidden="true">
            <br />
          </p>
        ),
      )}
    </article>
  );
}

/** 다음 화 앞부분 이미지를 남는 시간에 미리 받아 브라우저 캐시에 넣어둔다. */
const PREFETCH_COUNT = 3;

async function PrefetchEpisode({
  workId,
  episodeId,
  roots,
}: {
  workId: string;
  episodeId: string;
  roots: string[];
}) {
  const result = await getEpisodeContent(workId, episodeId, roots);
  return result?.images
    .slice(0, PREFETCH_COUNT)
    .map((image) => (
      <link key={image.id} rel="prefetch" as="image" href={`/api/image/${image.id}`} />
    ));
}

function EpisodeNav({ workId, prev, next }: { workId: string; prev?: Episode; next?: Episode }) {
  const cell = 'flex flex-1 items-center justify-center py-3 text-sm transition-colors';
  return (
    <nav className="sticky bottom-0 z-20 border-t border-ink bg-paper pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-3xl divide-x divide-rule">
        {prev ? (
          <Link href={`/works/${workId}/${prev.id}`} className={`${cell} hover:bg-paper-deep`}>
            ← 이전화
          </Link>
        ) : (
          <span className={`${cell} text-ink-soft/50`}>← 이전화</span>
        )}
        <Link
          href={`/works/${workId}`}
          className={`${cell} max-w-24 text-ink-soft hover:bg-paper-deep hover:text-ink`}
        >
          목록
        </Link>
        {next ? (
          <Link
            href={`/works/${workId}/${next.id}`}
            className={`${cell} font-medium hover:bg-paper-deep`}
          >
            다음화 →
          </Link>
        ) : (
          <span className={`${cell} text-ink-soft/50`}>다음화 →</span>
        )}
      </div>
    </nav>
  );
}
