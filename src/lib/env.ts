import 'server-only';

/**
 * 필수 환경 변수를 읽는다. 없으면 즉시 실패시켜 설정 누락을 빨리 드러낸다.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`환경 변수 ${name} 이(가) 설정되지 않았습니다. .env.example 을 참고하세요.`);
  }
  return value;
}

export const env = {
  get googleClientId() {
    return required('GOOGLE_CLIENT_ID');
  },
  get googleClientSecret() {
    return required('GOOGLE_CLIENT_SECRET');
  },
  get authSecret() {
    return required('AUTH_SECRET');
  },
  get allowedEmails(): string[] {
    return required('ALLOWED_EMAILS')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
  },
  get serviceAccountKey(): { client_email: string; private_key: string } {
    const raw = required('GOOGLE_SERVICE_ACCOUNT_KEY');
    // Vercel 환경 변수에 JSON 을 그대로 넣기 번거로우므로 base64 인코딩 값을 받는다.
    const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    return JSON.parse(json);
  },
  get driveRootFolderId() {
    return required('DRIVE_ROOT_FOLDER_ID');
  },
  /** 배포 주소. 비우면 요청 origin 을 사용한다. */
  get appUrl(): string | undefined {
    return process.env.APP_URL || undefined;
  },
};
