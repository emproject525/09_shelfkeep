import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/lib/env';
import { createOAuthClient, OAUTH_STATE_COOKIE } from '@/lib/oauth';
import { SESSION_COOKIE, SESSION_MAX_AGE_SEC, signSession } from '@/lib/session-token';

function fail(request: NextRequest, reason: 'state' | 'denied' | 'error') {
  const response = NextResponse.redirect(new URL(`/login?error=${reason}`, request.url));
  response.cookies.delete({ name: OAUTH_STATE_COOKIE, path: '/api/auth' });
  return response;
}

/** 구글에서 돌아온 code 를 검증하고, 허용된 이메일이면 세션 쿠키를 발급한다. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const savedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return fail(request, 'state');
  }

  try {
    const client = createOAuthClient(request);
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) {
      return fail(request, 'error');
    }
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();
    const email = payload?.email?.toLowerCase();

    if (!email || !payload?.email_verified || !env.allowedEmails.includes(email)) {
      return fail(request, 'denied');
    }

    const token = await signSession({ email, name: payload.name }, env.authSecret);
    const response = NextResponse.redirect(new URL('/', request.url));
    response.cookies.delete({ name: OAUTH_STATE_COOKIE, path: '/api/auth' });
    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SEC,
    });
    return response;
  } catch (error) {
    console.error('[auth/callback] 로그인 처리 실패', error);
    return fail(request, 'error');
  }
}
