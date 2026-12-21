import { NextResponse, type NextRequest } from 'next/server';
import { createOAuthClient, OAUTH_STATE_COOKIE } from '@/lib/oauth';

/** 구글 로그인 화면으로 보낸다. CSRF 방지용 state 를 쿠키에 저장한다. */
export function GET(request: NextRequest) {
  const state = crypto.randomUUID();
  const url = createOAuthClient(request).generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
  });

  const response = NextResponse.redirect(url);
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: request.nextUrl.protocol === 'https:',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 600,
  });
  return response;
}
