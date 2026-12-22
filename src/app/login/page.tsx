import { Suspense } from 'react';

const ERROR_MESSAGES: Record<string, string> = {
  denied: '허용되지 않은 계정입니다.',
  state: '로그인 요청이 만료되었습니다. 다시 시도해 주세요.',
  error: '로그인 중 오류가 발생했습니다.',
};

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-6 py-10 sm:px-10 sm:py-16">
      <p className="text-xs tracking-[0.2em] text-ink-soft uppercase">Private Library</p>

      <section className="max-w-md py-16">
        <h1 className="font-serif text-5xl font-bold tracking-tight sm:text-6xl">shelfkeep</h1>
        <p className="mt-5 font-serif text-lg leading-relaxed text-ink-soft">
          산 책은 내 책장에.
          <br />
          플랫폼이 사라져도 남는 나만의 서재.
        </p>

        <Suspense>
          <LoginError searchParams={searchParams} />
        </Suspense>

        <a
          href="/api/auth/login"
          className="mt-10 inline-flex items-center gap-3 border border-ink bg-paper px-5 py-3 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
        >
          <GoogleIcon />
          Google 계정으로 로그인
        </a>
      </section>

      <p className="border-t border-rule pt-4 text-xs text-ink-soft">
        개인 소장 전용 서재입니다. 허용된 계정만 들어올 수 있어요.
      </p>
    </main>
  );
}

async function LoginError({ searchParams }: Pick<PageProps<'/login'>, 'searchParams'>) {
  const { error } = await searchParams;
  const message = typeof error === 'string' ? ERROR_MESSAGES[error] : undefined;
  if (!message) {
    return null;
  }
  return <p className="mt-8 border-l-2 border-stamp pl-3 text-sm text-stamp">{message}</p>;
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
