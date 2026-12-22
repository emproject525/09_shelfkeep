# 개발 가이드

## 요구 사항

- Node.js 24+, pnpm 10+
- E2E 최초 1회: `pnpm exec playwright install chromium`

## 스크립트

| 명령                                         | 설명                                              |
| -------------------------------------------- | ------------------------------------------------- |
| `pnpm dev`                                   | 개발 서버 (포트 3090)                             |
| `pnpm build` / `pnpm start`                  | 프로덕션 빌드 / 실행                              |
| `pnpm lint`                                  | ESLint                                            |
| `pnpm format` / `pnpm format:check`          | Prettier 적용 / 검사                              |
| `pnpm typecheck`                             | 라우트 타입 생성(`next typegen`) + `tsc --noEmit` |
| `pnpm test` / `test:watch` / `test:coverage` | Vitest 단위 테스트                                |
| `pnpm test:e2e` / `test:e2e:ui`              | Playwright E2E (포트 3091, 빌드 후 실행)          |
| `pnpm audit:high`                            | high 이상 취약점 검사                             |

## Git 훅 (하네스)

husky 로 관리한다. `pnpm install` 시 `prepare` 스크립트가 자동 설치한다.

| 훅           | 검사                                                                                               | 실패 시                                 |
| ------------ | -------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `pre-commit` | lint-staged: 스테이징된 파일 Prettier 검사 + ESLint(경고 0개), 이후 프로젝트 전체 `pnpm typecheck` | 커밋 중단                               |
| `pre-push`   | `pnpm audit --audit-level high`                                                                    | high/critical 취약점이 있으면 push 중단 |

- Prettier 는 **검사만** 한다 (자동 수정 안 함). 실패하면 `pnpm format` 후 다시 `git add`.
- 훅 정의: `.husky/pre-commit`, `.husky/pre-push`, `package.json` 의 `lint-staged`
- 취약점으로 막히면 `pnpm audit` 로 확인 → `pnpm update <패키지>` 또는 `pnpm.overrides` 로 해결한다.
  훅을 건너뛰는 `--no-verify` 는 쓰지 않는다.

## 코드 스타일

- Prettier: 작은따옴표, 세미콜론, trailing comma all, printWidth 100 (`.prettierrc.json`)
- ESLint: `eslint-config-next` (core-web-vitals + typescript) + `eslint-config-prettier`
- 서버 전용 모듈은 맨 위에 `import 'server-only'`
- 클라이언트 컴포넌트에서 쓸 타입은 `src/lib/types.ts` 에 둔다 (서버 모듈 import 금지)
- 외부 입력(id 등)은 Drive 호출 전에 반드시 검증한다 ([drive.md](./drive.md#접근-범위))
- 주석은 한국어로, "왜"를 적는다

## 디자인 원칙

컨셉은 **흰 바탕에 바다 톤**(로그인 화면 사진의 깊은 청록·모래색에서 따옴). 흔한 AI 템플릿처럼 보이지 않게 한다.

| 토큰 (Tailwind) | 값        | 용도                                     |
| --------------- | --------- | ---------------------------------------- |
| `paper`         | `#ffffff` | 배경 (흰색)                              |
| `paper-deep`    | `#eef2f1` | 표지 자리, hover 배경                    |
| `ink`           | `#0f2a30` | 본문, 굵은 구분선, 주 버튼 (깊은 바다색) |
| `ink-soft`      | `#5b6f73` | 보조 텍스트                              |
| `rule`          | `#d9e2e1` | 얇은 구분선                              |
| `accent`        | `#0e7c86` | 유일한 강조색 (청록)                     |
| `deep`          | `#0b4f5c` | 워드마크 `shelfkeep` 전용 (깊은 물 색)   |

- 토큰 정의: `src/app/globals.css`. 색은 토큰으로만 쓴다 (임의 hex 금지).
- 글꼴: **Pretendard 고정** (`pretendard` 패키지의 가변 폰트를 `next/font/local` 로 로드). 다른 글꼴·`font-serif` 를 쓰지 않는다.
  - 예외: 워드마크 `Shelfkeep` 만 `font-mono` (Consolas → 없으면 Inconsolata). Consolas 는 재배포 불가라 Windows 외에선 Inconsolata 로 보인다.
- **쓰지 않는 것**: 그라데이션, 큰 라운드(`rounded-2xl` 등), 블러/글래스 효과, 보라색·형광 계열 포인트색, 이모지 장식, 카드 그림자 남발.
- 구분은 선(`border-ink`, `border-rule`)과 여백으로 한다. 모서리는 0 ~ 2px.
- 회차 목록은 카드가 아니라 책의 **목차**처럼 순번 + 제목 + 구분선.
- 배경은 흰색이라 원본 이미지 색이 그대로 보인다.
- 표지가 없는 작품은 표지 자리에 제목을 크게(표지 폭의 15%, `cqw`) bold 로 찍는다.
- 서재 목록 상단은 제목 없이 종류 탭(왼쪽) + 검색(오른쪽) 한 줄. `h1` 은 스크린리더용(`sr-only`)으로만 둔다.
- 모든 이미지는 우클릭·드래그·선택·iOS 롱프레스 저장 메뉴를 막는다 (`src/components/ImageGuard.tsx` + `globals.css` 의 `img` 규칙). 실수로 끌거나 저장하는 걸 막는 용도이고, 개발자 도구·스크린샷까지 막는 보호 수단은 아니다.
- 텍스트 회차 보기 설정(헤더의 `가` 버튼): 글자 크기 14~28px, 줄 간격 좁게/보통/넓게, 문단 간격 없음/보통/넓게, 글자색 5가지(`--reader-ink|gray|sepia|sea|black`).
  - 저장: `localStorage['shelfkeep:reader']`. 적용: `<html>` 의 CSS 변수 `--reader-size|leading|gap|color` 를 본문이 읽는다.
  - 새로고침 깜빡임 방지: 루트 레이아웃의 `beforeInteractive` 인라인 스크립트(`READER_INIT_SCRIPT`)가 첫 페인트 전에 변수를 건다. 그래서 `parseReaderSettings`/`readerCssVars` 는 바깥 변수를 쓰지 않는 순수 함수로 유지한다 (`src/lib/reader-settings.ts`).
- 화면의 개수(필터 개수, 총 N화, 뷰어 i / n)는 `formatCount` (`src/lib/format.ts`)로 천 단위 쉼표를 찍는다.
- 로그인 화면: 데스크톱은 오른쪽 절반, 모바일은 아래 띠에 바다 사진(`src/assets/login-bg.jpg`, 1600px 로 줄인 것). `next/image` 정적 import 라 `/_next/*` 로 서빙되어 proxy 로그인 검사에 걸리지 않는다. 서재/뷰어 화면에는 배경 사진을 넣지 않는다.
- 워드마크는 소스에 소문자 `shelfkeep` 로 두고 CSS `first-letter:uppercase` 로 첫 글자만 대문자로 보여준다 (헤더는 `inline-block` 이어야 적용됨).
- 로그인 화면 문구는 "shelfkeep / 개인 라이브러리" 만 둔다. 플랫폼·구매·백업을 암시하는 문구는 쓰지 않는다.
- 파비콘: `src/app/icon.svg` (책 세 권, 한 권만 청록), `src/app/apple-icon.png` 는 같은 그림을 180px 로 렌더링한 것.

## Next.js 16 주의

- 이 프로젝트의 Next.js 는 학습 데이터와 다를 수 있다. 코드를 쓰기 전에 `node_modules/next/dist/docs/` 를 확인한다 (`AGENTS.md`).
- Middleware 는 `proxy.ts` 로 이름이 바뀌었다.
- `params` / `searchParams` / `cookies()` 는 비동기이고, Cache Components 때문에 `<Suspense>` 안에서 읽어야 한다.
