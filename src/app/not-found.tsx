import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <h1 className="text-xl font-bold">찾을 수 없는 페이지예요</h1>
      <p className="text-sm text-muted">
        작품이나 회차가 드라이브에서 옮겨졌거나 삭제됐을 수 있어요.
      </p>
      <Link
        href="/"
        className="rounded-lg border border-border px-4 py-2 text-sm transition hover:border-accent"
      >
        서재로 돌아가기
      </Link>
    </main>
  );
}
