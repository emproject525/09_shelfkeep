import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { SiteHeader } from '@/components/SiteHeader';
import { WorkList } from '@/components/WorkList';
import { requireUser } from '@/lib/auth';
import { accessibleRoots, listWorks } from '@/lib/drive';
import { progressLabel } from '@/lib/progress';
import { getAllProgress } from '@/lib/progress-store';

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<Loading />}>
          <Library />
        </Suspense>
      </main>
    </>
  );
}

async function Library() {
  const user = await requireUser();
  const [works, progress] = await Promise.all([
    listWorks(accessibleRoots(user.email)),
    getAllProgress(user.email),
  ]);
  // 카드에는 문구만 넘긴다 (workId → '12화 읽는 중')
  const readingLabels = Object.fromEntries(
    Object.entries(progress).map(([workId, item]) => [workId, progressLabel(item)]),
  );
  return <WorkList works={works} readingLabels={readingLabels} />;
}
