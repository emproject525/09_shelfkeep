import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/session-token';

/**
 * 1차(낙관적) 로그인 확인. 실제 권한 검증은 각 페이지/Route Handler 에서 다시 한다.
 */
export async function proxy(request: NextRequest) {
  const session = await verifySession(
    request.cookies.get(SESSION_COOKIE)?.value,
    process.env.AUTH_SECRET,
  );
  if (session) {
    return NextResponse.next();
  }
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  // 로그인 화면, 인증 API, 정적 파일은 제외
  matcher: [
    '/((?!login|api/auth|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|robots.txt).*)',
  ],
};
