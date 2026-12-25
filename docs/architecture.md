# 아키텍처

## 구성

```
브라우저 ──(세션 쿠키)──▶ Next.js (Vercel)
                         ├─ proxy.ts           비로그인 1차 차단
                         ├─ 페이지 (RSC)        requireUser() → 드라이브 조회 → 렌더
                         └─ /api/image, /api/cover
                                 │  서비스 계정 (drive.readonly)
                                 ▼
                         Google Drive (비공개 폴더)

로그인: 브라우저 ⇄ Google OAuth ⇄ /api/auth/callback → 세션 쿠키 발급
```

- 프레임워크: Next.js 16 (App Router, Cache Components, Turbopack), React 19, Tailwind CSS 4
- 런타임: Node.js (Vercel Functions). 이미지 스트리밍 때문에 Edge 가 아닌 Node 런타임을 쓴다.
- 저장소: 작품은 Google Drive 만 사용. 읽은 위치만 Upstash Redis (선택, 없거나 장애여도 동작) → [progress.md](./progress.md)

## 요청 흐름

1. **proxy.ts**: 세션 쿠키 서명만 확인해서 없으면 `/login` (API 는 401). 낙관적 검사일 뿐이다.
2. **페이지 / Route Handler**: `getSession()` / `requireUser()` 로 서명 + `ALLOWED_EMAILS` 를 다시 확인한다. **실제 권한 검사는 여기서 한다.**
3. **drive.ts**: 도메인 규칙(작품/회차 판정, 루트 하위 검사)을 적용해 데이터를 만든다.
4. **이미지**: 브라우저는 `/api/image/<id>` 만 알고, 서버가 Drive 에서 받아 스트리밍한다. Drive 공개 URL 은 쓰지 않는다.

## 디렉터리

```
src/
├── proxy.ts                 비로그인 1차 차단
├── lib/
│   ├── env.ts               환경 변수 접근 (누락 시 즉시 에러)
│   ├── session-token.ts     세션 JWT 서명/검증 (proxy 와 서버 공용)
│   ├── auth.ts              getSession / requireUser
│   ├── oauth.ts             구글 OAuth 클라이언트
│   ├── drive.ts             서재 도메인 (작품/회차/표지/이미지)
│   ├── drive-utils.ts       순수 함수 (정렬, 회차 판정, id 검증)
│   ├── drive-source.ts      드라이브 저수준 접근 (Google API / 가짜 선택)
│   ├── fake-drive.ts        E2E 용 가짜 드라이브
│   └── types.ts             공용 타입
├── app/
│   ├── login/               로그인 화면
│   ├── page.tsx             작품 목록
│   ├── works/[workId]/      회차 목록
│   ├── works/[workId]/[episodeId]/  뷰어
│   ├── not-found.tsx
│   └── api/
│       ├── auth/{login,callback,logout}
│       ├── image/[fileId]
│       └── cover/[workId]
└── components/
e2e/                         Playwright 테스트
test/                        Vitest 설정 보조 파일
docs/                        문서 (SSOT)
```

## 렌더링과 캐시

- Cache Components 사용: 세션과 `params` 를 읽는 부분은 `<Suspense>` 안에서 스트리밍한다.
  - 그래서 `notFound()` 가 스트리밍 중에 호출되면 **HTTP 상태는 200** 이고 화면만 not-found 로 바뀐다.
- 드라이브 조회 함수는 `'use cache'` 로 서버 메모리에 캐시한다.
  - 목록/작품/회차: `cacheLife('minutes')`, 표지/부모 폴더/이미지 확인 결과(`getImageMeta`): `cacheLife('hours')`
  - 이미지 본문(바이트)은 서버에 캐시하지 않는다. 크고, 서버리스 메모리 캐시는 오래 남지 않는다.
  - 캐시 키는 폴더 id 만 쓴다 (비밀값을 넣지 않는다).
  - 서버리스에서는 인스턴스별 best-effort 캐시다.
- 이미지 응답: `Cache-Control: private` (브라우저만 캐시, CDN 저장 금지 — CDN 에 남으면 로그인 확인을 건너뛴다).
  - 이미지: `private, max-age=31536000, immutable` (1년). 캡처 이미지는 바뀌지 않는다는 전제. Drive 에서 같은 파일 id 의 내용을 바꾸면 이미 본 브라우저에는 옛 이미지가 남는다.
  - 표지: 1시간 (cover.* 추가·교체가 반영되도록).
- 이미지 주소는 항상 같은 출처의 `/api/image/<fileId>` 다. Drive 주소는 브라우저에 노출되지 않으므로 캐시 키와 기간을 이 서버가 정한다.
- 뷰어는 다음 화 앞 3장을 `<link rel="prefetch">` 로 미리 받아 브라우저 캐시에 넣는다.
- 이미지는 인증 쿠키가 필요해서 `next/image` 최적화를 쓰지 않고 `<img>` 를 쓴다.
