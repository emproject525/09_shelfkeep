# 테스트

## 구성

| 종류 | 도구                     | 위치                                 | 대상                             |
| ---- | ------------------------ | ------------------------------------ | -------------------------------- |
| 단위 | Vitest + Testing Library | `src/**/*.test.ts(x)` (대상 파일 옆) | 순수 함수, 도메인 규칙, 컴포넌트 |
| E2E  | Playwright               | `e2e/*.spec.ts`                      | 실제 빌드된 앱의 사용자 흐름     |

## 단위 테스트 (Vitest)

- 설정: `vitest.config.mts`. 기본 환경은 `node`.
- 컴포넌트 테스트는 파일 첫 줄에 `// @vitest-environment jsdom`
- `server-only` 는 테스트에서 빈 모듈로 대체된다 (`test/server-only-stub.ts`).
- `next/cache` 를 쓰는 모듈은 `vi.mock('next/cache', () => ({ cacheLife: () => {} }))` 로 막는다.
- 드라이브 도메인 테스트는 `E2E_FAKE_DRIVE=1` 로 가짜 드라이브를 쓴다 (`src/lib/drive.test.ts` 참고).

현재 테스트

| 파일                        | 내용                                                            |
| --------------------------- | --------------------------------------------------------------- |
| `lib/drive-utils.test.ts`   | id 검증(쿼리 주입 차단), 자연 정렬, 회차/본문 판정, 이미지 필터 |
| `lib/drive.test.ts`         | 작품 판정, 회차 소속 검사, 표지 선택, 루트 밖 이미지 차단       |
| `lib/session-token.test.ts` | 서명/검증, 다른 키·만료·email 없음 거부                         |
| `components/Cover.test.tsx` | 표지 표시, 실패 시 대체 표지                                    |

## E2E (Playwright)

실제 구글 로그인과 드라이브는 쓰지 않는다.

- **가짜 드라이브**: `E2E_FAKE_DRIVE=1` → `src/lib/fake-drive.ts` 의 고정 데이터.
  id 와 구조는 `e2e/fixtures.ts` 의 `FAKE` 와 맞춘다.
- **로그인**: `e2e/fixtures.ts` 의 테스트 전용 `AUTH_SECRET` 으로 서명한 `sk_session` 쿠키를 넣는다.
  로그인된 테스트는 `fixtures.ts` 의 `test` 를, 비로그인 테스트는 `@playwright/test` 의 `test` 를 쓴다.
- **구글 리디렉트**는 `page.route('https://accounts.google.com/**')` 로 가로채서 외부로 나가지 않는다.
- **서버**: `next build && next start -p 3091`, 빌드 폴더 `.next-e2e` → `pnpm dev` 와 동시에 실행 가능.
- **프로젝트**: `desktop` (Desktop Chrome), `mobile` (Pixel 7) → 모든 테스트가 반응형 두 크기에서 돈다.

현재 시나리오

| 파일              | 내용                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.spec.ts`    | 비로그인 차단(페이지/이미지 API), 구글 리디렉트 파라미터, state 검증, 허용 외 계정 세션 무시, 에러 메시지                                                                                         |
| `library.spec.ts` | 작품 목록·검색, 반응형 열 수, 회차 자연 정렬, not-found, 뷰어 이미지 로드·이전/다음화·다음 화 미리 받기·우클릭/드래그 차단, 본문 회차, 이미지 API 캐시 헤더(1년 immutable)·루트 밖 차단, 로그아웃 |

## 작성 규칙

- 새 도메인 규칙은 `drive-utils.ts` 같은 순수 함수로 빼서 단위 테스트한다.
- 보안 규칙(접근 차단, id 검증)을 바꾸면 단위 + E2E 둘 다 테스트를 추가한다.
- not-found 는 HTTP 상태가 아닌 **화면**으로 확인한다 (스트리밍 렌더링이라 200 일 수 있음).
- 가짜 드라이브 데이터를 바꾸면 `fake-drive.ts` 주석의 트리와 `e2e/fixtures.ts` 를 함께 고친다.
- 셀렉터는 역할/텍스트 기반(`getByRole`, `getByText`)을 쓴다.
