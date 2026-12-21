import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { env } from './env';
import { SESSION_COOKIE, verifySession, type SessionPayload } from './session-token';

/**
 * 현재 세션을 검증해 반환한다. 허용 목록에서 빠진 이메일은 세션이 남아 있어도 거부한다.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token, env.authSecret);
  if (!session || !env.allowedEmails.includes(session.email.toLowerCase())) {
    return null;
  }
  return session;
}

/** 페이지용: 로그인되지 않았으면 /login 으로 보낸다. */
export async function requireUser(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  return session;
}
