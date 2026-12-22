import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-20 sm:px-10">
      <p className="font-serif text-6xl text-rule">404</p>
      <h1 className="mt-4 font-serif text-2xl font-bold">찾을 수 없는 페이지예요</h1>
      <p className="mt-2 text-sm text-ink-soft">
        작품이나 회차가 드라이브에서 옮겨졌거나 삭제됐을 수 있어요.
      </p>
      <Link
        href="/"
        className="mt-8 self-start text-sm underline underline-offset-4 hover:text-stamp"
      >
        서재로 돌아가기
      </Link>
    </main>
  );
}
