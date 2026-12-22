import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { signSession, verifySession } from './session-token';

const SECRET = 'unit-test-secret';

describe('session-token', () => {
  it('서명한 세션을 검증하면 내용이 그대로 나온다', async () => {
    const token = await signSession({ email: 'me@example.com', name: '나' }, SECRET);
    await expect(verifySession(token, SECRET)).resolves.toEqual({
      email: 'me@example.com',
      name: '나',
    });
  });

  it('다른 키로 서명된 토큰은 거부한다', async () => {
    const token = await signSession({ email: 'me@example.com' }, 'other-secret');
    await expect(verifySession(token, SECRET)).resolves.toBeNull();
  });

  it('만료된 토큰은 거부한다', async () => {
    const token = await new SignJWT({ email: 'me@example.com' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(SECRET));
    await expect(verifySession(token, SECRET)).resolves.toBeNull();
  });

  it('email 이 없는 토큰은 거부한다', async () => {
    const token = await new SignJWT({ sub: 'x' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));
    await expect(verifySession(token, SECRET)).resolves.toBeNull();
  });

  it('토큰이나 키가 없으면 null', async () => {
    await expect(verifySession(undefined, SECRET)).resolves.toBeNull();
    await expect(verifySession('abc', undefined)).resolves.toBeNull();
    await expect(verifySession('not-a-jwt', SECRET)).resolves.toBeNull();
  });
});
