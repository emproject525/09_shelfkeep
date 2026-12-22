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

## Next.js 16 주의

- 이 프로젝트의 Next.js 는 학습 데이터와 다를 수 있다. 코드를 쓰기 전에 `node_modules/next/dist/docs/` 를 확인한다 (`AGENTS.md`).
- Middleware 는 `proxy.ts` 로 이름이 바뀌었다.
- `params` / `searchParams` / `cookies()` 는 비동기이고, Cache Components 때문에 `<Suspense>` 안에서 읽어야 한다.
