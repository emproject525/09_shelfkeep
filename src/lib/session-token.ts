import { SignJWT, jwtVerify } from 'jose';

/**
 * 세션 토큰 서명/검증. proxy(엣지)와 서버 양쪽에서 쓰므로 server-only 를 붙이지 않는다.
 */

export const SESSION_COOKIE = 'sk_session';
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30;

export type SessionPayload = {
  email: string;
  name?: string;
};

function secretKey(secret: string) {
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload, secret: string): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SEC}s`)
    .sign(secretKey(secret));
}

export async function verifySession(
  token: string | undefined,
  secret: string | undefined,
): Promise<SessionPayload | null> {
  if (!token || !secret) {
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, secretKey(secret), { algorithms: ['HS256'] });
    if (typeof payload.email !== 'string') {
      return null;
    }
    return {
      email: payload.email,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}
