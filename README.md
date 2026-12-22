# shelfkeep

내가 산 작품을 지키는 개인 서재.
Google Drive 에 비공개로 올려둔 이미지(png / jpg / jpeg / webp)를 **본인 구글 계정으로만** 볼 수 있는 반응형 웹사이트.

> 개인 소장 목적 전용. 콘텐츠 수집(크롤링·보호조치 우회) 기능은 없고 만들지 않는다. → [docs/product.md](./docs/product.md)

## 빠른 시작

```bash
pnpm install
cp .env.example .env.local   # 값 채우기 → docs/env.md
pnpm dev                     # http://localhost:3090
```

Google Cloud Console 설정과 Vercel 배포는 [docs/setup.md](./docs/setup.md) 를 따른다.

## 문서

모든 사양의 원본(SSOT)은 [`docs/`](./docs/README.md) 에 있다.

- [제품 정의](./docs/product.md) · [아키텍처](./docs/architecture.md) · [인증](./docs/auth.md) · [드라이브 규칙](./docs/drive.md)
- [환경 변수](./docs/env.md) · [설정/배포](./docs/setup.md) · [개발 가이드](./docs/development.md) · [테스트](./docs/testing.md) · [결정 기록](./docs/decisions.md)

## 주요 명령

| 명령                                           | 설명               |
| ---------------------------------------------- | ------------------ |
| `pnpm dev`                                     | 개발 서버          |
| `pnpm test`                                    | 단위 테스트        |
| `pnpm test:e2e`                                | E2E 테스트         |
| `pnpm typecheck` / `pnpm lint` / `pnpm format` | 타입 / 린트 / 포맷 |

커밋 시 Prettier·ESLint·타입 검사, push 시 `pnpm audit`(high 이상 차단)가 자동 실행된다. → [docs/development.md](./docs/development.md#git-훅-하네스)
