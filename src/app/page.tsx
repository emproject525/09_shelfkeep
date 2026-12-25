import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { SiteHeader } from '@/components/SiteHeader';
import { WorkList } from '@/components/WorkList';
import { requireUser } from '@/lib/auth';
import { accessibleRoots, listWorks } from '@/lib/drive';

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
  const works = await listWorks(accessibleRoots(user.email));
  return <WorkList works={works} />;
}
