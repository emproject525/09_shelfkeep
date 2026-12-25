# 인증과 접근 제한

## 원칙

접근 제한은 **두 겹**이다. 둘 중 하나만 뚫려도 들어올 수 없어야 한다.

| 계층 | 위치                    | 내용                                                                               |
| ---- | ----------------------- | ---------------------------------------------------------------------------------- |
| 1    | Google Cloud Console    | OAuth 앱 **테스트 모드** + 테스트 사용자에 등록된 계정만 구글 로그인 통과          |
| 2    | 서버 (`ALLOWED_EMAILS`) | 이메일 허용 목록. **필수값**이며 비어 있으면 서버가 에러를 내고 아무도 못 들어온다 |

- OAuth 앱은 테스트 모드로 운영한다. 프로덕션으로 게시하면 1번 계층이 사라진다 (외부 앱은 모든 구글 계정 허용). → [decisions.md](./decisions.md) ADR-004
- 계정을 추가할 때는 **콘솔 테스트 사용자와 `ALLOWED_EMAILS` 두 곳 모두** 추가한다.
- 허용 계정은 모두 **본인 소유 계정**이어야 한다 (Gmail 여러 개). 다른 사람에게 주면 배포가 된다 ([product.md](./product.md#이용-원칙)).

## 폴더 권한

| 계정                                    | 볼 수 있는 루트                                 |
| --------------------------------------- | ----------------------------------------------- |
| `ALLOWED_EMAILS`                        | 기본 루트 (`DRIVE_ROOT_FOLDER_ID`)              |
| `ALLOWED_EMAILS` 이면서 `SECRET_EMAILS` | 기본 루트 + 따로 모은 폴더 (`SECRET_FOLDER_ID`) |

- 두 루트의 작품은 한 목록에 합쳐 이름순으로 보인다 (별도 탭 없음).
- 서버가 세션 이메일로 `accessibleRoots(email)` 를 만들어 모든 조회(목록·작품·회차·표지·이미지)에 넘긴다. 클라이언트 입력으로 루트를 받지 않는다.
- 권한 없는 계정이 따로 모은 작품·이미지 주소를 열면 **404** (존재 자체를 드러내지 않는다).
- 따로 모은 폴더의 작품은 표지 왼쪽 위에 `PRIVATE` 표시가 붙는다 (볼 수 있는 계정에게만 보이므로 다른 계정에는 드러나지 않는다).

## 로그인 흐름

1. `/login` → "Google 계정으로 로그인" → `GET /api/auth/login`
2. 랜덤 `state` 를 `sk_oauth_state` 쿠키(httpOnly, 10분, path `/api/auth`)에 저장하고 Google 로 리디렉트
   - scope: `openid email profile`, `prompt=select_account`
3. Google → `GET /api/auth/callback?code&state`
4. 콜백 검증 순서
   1. `state` 와 쿠키 일치 (불일치 → `/login?error=state`)
   2. code 로 토큰 교환 → `id_token` 서명/audience 검증
   3. `email_verified` 이고 `ALLOWED_EMAILS` 에 있음 (아니면 → `/login?error=denied`)
5. 세션 쿠키 발급 후 `/` 로 이동

구글 access/refresh token 은 저장하지 않는다. 로그인 시점에 이메일만 확인한다.
(테스트 모드의 refresh token 7일 만료와 무관)

## 세션

| 항목 | 값                                                                |
| ---- | ----------------------------------------------------------------- |
| 쿠키 | `sk_session`, httpOnly, SameSite=Lax, HTTPS 에서 Secure, path `/` |
| 형식 | HS256 서명 JWT `{ email, name }` (`AUTH_SECRET`)                  |
| 만료 | 30일                                                              |
| 검증 | 매 요청마다 서명·만료 + `ALLOWED_EMAILS` 포함 여부                |

- `ALLOWED_EMAILS` 에서 빼면 기존 세션도 즉시 무효가 된다.
- `AUTH_SECRET` 을 바꾸면 모든 세션이 무효가 된다 (전체 로그아웃).
- 로그아웃: `POST /api/auth/logout` → 쿠키 삭제 후 `/login` (303)

## 보호 대상

| 대상                                                                                             | 비로그인 시            |
| ------------------------------------------------------------------------------------------------ | ---------------------- |
| 페이지 (`/`, `/works/**`)                                                                        | `/login` 으로 리디렉트 |
| `/api/image/*`, `/api/cover/*`                                                                   | 401                    |
| `/login`, `/api/auth/*`, `/_next/static/*`, `robots.txt`, 파비콘(`/icon.svg`, `/apple-icon.png`) | 공개                   |

## 보안 헤더

모든 응답에 `next.config.ts` 의 헤더를 붙인다.

| 헤더                                                   | 목적                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| `X-Frame-Options: DENY`, `CSP: frame-ancestors 'none'` | 다른 사이트의 iframe 삽입(clickjacking) 차단               |
| `X-Content-Type-Options: nosniff`                      | 응답 형식 추측 금지                                        |
| `Referrer-Policy: same-origin`                         | 외부 링크로 나갈 때 작품·회차 주소(Drive id)를 넘기지 않음 |
| `Permissions-Policy`                                   | 카메라·마이크·위치 사용 안 함                              |

전체 CSP(script-src)는 보기 설정의 첫 페인트 전 인라인 스크립트 때문에 걸지 않는다.

공개 경로는 `src/proxy.ts` 의 `matcher` 가 정한다. `public/` 에 새 파일을 넣어도 기본은 로그인 필요이므로,
로그인 화면에서 쓸 자원은 인라인으로 넣거나 matcher 에 추가한다.

검색엔진 노출 차단: `robots.txt` 전체 Disallow + 메타 `noindex, nofollow`.
