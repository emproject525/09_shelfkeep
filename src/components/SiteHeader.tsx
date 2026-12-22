import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="border-b border-ink">
      <div className="mx-auto flex h-14 max-w-6xl items-baseline justify-between gap-4 px-4 pt-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="inline-block text-xl font-mono font-bold tracking-tight text-deep first-letter:uppercase">
            shelfkeep
          </span>
          <span className="hidden text-xs text-ink-soft sm:inline">개인 서재</span>
        </Link>
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            로그아웃
          </button>
        </form>
      </div>
    </header>
  );
}
