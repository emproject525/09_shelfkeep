import 'server-only';
import type { NextRequest } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { env } from './env';

export const OAUTH_STATE_COOKIE = 'sk_oauth_state';

export function getRedirectUri(request: NextRequest): string {
  const origin = env.appUrl ?? request.nextUrl.origin;
  return `${origin.replace(/\/$/, '')}/api/auth/callback`;
}

export function createOAuthClient(request: NextRequest): OAuth2Client {
  return new OAuth2Client({
    clientId: env.googleClientId,
    clientSecret: env.googleClientSecret,
    redirectUri: getRedirectUri(request),
  });
}
