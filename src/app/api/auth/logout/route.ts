import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session-token';

/** 세션 쿠키를 지우고 로그인 화면으로 보낸다. (POST 만 허용해 링크 클릭 등으로 로그아웃되지 않게 함) */
export function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/login', request.url), 303);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
