# 환경 변수

`.env.example` 은 이 문서와 항상 일치해야 한다.
로컬은 `.env.local`, 배포는 Vercel Environment Variables 에 넣는다. 실제 값은 저장소에 올리지 않는다.

## 앱

| 이름                         | 필수 | 설명                                                                                                          |
| ---------------------------- | ---- | ------------------------------------------------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID`           | ✅   | OAuth 클라이언트 ID (`...apps.googleusercontent.com`)                                                         |
| `GOOGLE_CLIENT_SECRET`       | ✅   | OAuth 클라이언트 보안 비밀번호 (`GOCSPX-...`)                                                                 |
| `ALLOWED_EMAILS`             | ✅   | 로그인 허용 이메일, 쉼표 구분, 대소문자 무시. 비우면 서버 에러 → 아무도 못 들어옴                             |
| `AUTH_SECRET`                | ✅   | 세션 서명 키. `openssl rand -base64 32`. 바꾸면 전체 로그아웃                                                 |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | ✅   | 서비스 계정 키 JSON **파일 전체**를 base64 인코딩한 값 (JSON 원문도 허용). `base64 -i key.json \| tr -d '\n'` |
| `DRIVE_ROOT_FOLDER_ID`       | ✅   | 루트 폴더 id (폴더 URL `/folders/` 뒤)                                                                        |
| `SECRET_FOLDER_ID`           |      | 따로 모은 폴더 id. `SECRET_EMAILS` 계정에만 기본 루트와 합쳐 한 목록으로 보인다                               |
| `UPSTASH_REDIS_REST_URL`     |      | 읽은 위치 저장소 주소. Vercel 마켓플레이스 연결 시 들어오는 `KV_REST_API_URL` 도 받는다                       |
| `UPSTASH_REDIS_REST_TOKEN`   |      | 읽은 위치 저장소 토큰 (`KV_REST_API_TOKEN` 도 받음). 둘 다 없으면 기록 기능만 꺼진다                          |
| `SECRET_EMAILS`              |      | 따로 모은 폴더를 볼 계정, 쉼표 구분. `ALLOWED_EMAILS` 에도 있어야 로그인할 수 있다                            |
| `APP_URL`                    |      | 배포 주소. OAuth 리디렉션 URI 계산에 사용. 비우면 요청 origin                                                 |

필수값은 사용 시점에 읽고, 없으면 즉시 에러를 낸다 (`src/lib/env.ts`).

## 테스트 / 빌드 전용

| 이름             | 설명                                                                         |
| ---------------- | ---------------------------------------------------------------------------- |
| `E2E_FAKE_DRIVE` | `1` 이면 가짜 드라이브 사용. **Vercel 환경(`VERCEL` 설정됨)에서는 무시된다** |
| `NEXT_DIST_DIR`  | 빌드 출력 폴더 (기본 `.next`). E2E 는 `.next-e2e`                            |

E2E 서버용 값은 `e2e/fixtures.ts` 의 `E2E_ENV` 에 정의돼 있다 (실제 키 아님).
