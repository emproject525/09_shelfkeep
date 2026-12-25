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
  /** (선택) 따로 모은 작품 폴더 id. SECRET_EMAILS 의 계정에만 기본 루트와 합쳐 보인다. */
  get secretFolderId(): string | undefined {
    return process.env.SECRET_FOLDER_ID || undefined;
  },
  /** (선택) 따로 모은 폴더를 볼 수 있는 계정. ALLOWED_EMAILS 에도 있어야 로그인할 수 있다. */
  get secretEmails(): string[] {
    return (process.env.SECRET_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
  },
  /**
   * (선택) 읽은 위치 저장소 (Upstash Redis REST). 없으면 기록 기능만 꺼진다.
   * Vercel 마켓플레이스 연결 시 들어오는 KV_REST_API_* 이름과 Upstash 기본 이름을 모두 받는다.
   */
  get progressStore(): { url: string; token: string } | undefined {
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    return url && token ? { url, token } : undefined;
  },
  /** 배포 주소. 비우면 요청 origin 을 사용한다. */
  get appUrl(): string | undefined {
    return process.env.APP_URL || undefined;
  },
};
