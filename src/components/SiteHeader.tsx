import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-lg font-bold tracking-tight">
          shelf<span className="text-accent">keep</span>
        </Link>
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="rounded-md px-3 py-1.5 text-sm text-muted transition hover:bg-surface hover:text-foreground"
          >
            로그아웃
          </button>
        </form>
      </div>
    </header>
  );
}
