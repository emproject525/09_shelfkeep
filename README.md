# shelfkeep

내가 산 작품을 지키는 개인 서재. Google Drive 에 올려둔 이미지(png / jpg / jpeg / webp)를 본인 계정으로만 볼 수 있는 웹사이트.

- 이미지 원본은 **본인 Google Drive 에 비공개**로 저장된다 (드라이브 = 백업 저장소)
- 사이트는 서비스 계정으로 드라이브를 읽어서, **허용된 구글 계정으로 로그인한 경우에만** 이미지를 보여준다
- DB 없음

> ⚠️ 개인 소장 목적 전용. 드라이브 폴더나 사이트를 다른 사람과 공유하면 사적 복제 범위를 벗어난다.

## 드라이브 폴더 구조

```
shelfkeep/                  ← DRIVE_ROOT_FOLDER_ID
├── 작품A/
│   ├── cover.jpg           ← (선택) 표지. 없으면 첫 회차 첫 이미지
│   ├── 001화/
│   │   ├── 01.png
│   │   └── 02.png
│   └── 002화/ ...
└── 단편B/
    ├── 01.webp             ← 작품 폴더에 이미지를 바로 넣으면 '본문' 회차 하나로 표시
    └── 02.webp
```

- 회차·이미지 정렬은 이름 기준 자연 정렬 (`2화` < `10화`)
- 목록은 몇 분간 캐시되므로 새로 올린 파일은 잠시 후 반영된다

## Google Cloud Console 설정 (최초 1회)

1. [console.cloud.google.com](https://console.cloud.google.com) 에서 프로젝트 생성
2. **API 및 서비스 > 라이브러리** → `Google Drive API` 사용 설정
3. **서비스 계정** (드라이브 읽기용)
   1. IAM 및 관리자 > 서비스 계정 > 서비스 계정 만들기 (역할 부여는 건너뛰어도 됨)
   2. 만든 계정 > 키 > 키 추가 > JSON → 파일 다운로드
   3. `base64 -i 다운받은파일.json | tr -d '\n'` 결과를 `GOOGLE_SERVICE_ACCOUNT_KEY` 에 넣기
   4. 다운받은 JSON 파일은 안전한 곳에 보관하고 저장소에 넣지 않기
4. **드라이브 폴더 공유**
   1. 드라이브에서 루트 폴더(`shelfkeep`) 만들기
   2. 공유 → 서비스 계정 이메일(`xxx@프로젝트.iam.gserviceaccount.com`)을 **뷰어**로 추가
   3. "링크가 있는 모든 사용자" 공유는 **켜지 않는다**
   4. 폴더 URL `drive.google.com/drive/folders/<여기>` 값을 `DRIVE_ROOT_FOLDER_ID` 에 넣기
5. **OAuth 동의 화면** (구글 로그인용)
   1. 사용자 유형: 외부 → 앱 이름, 이메일 입력
   2. 범위는 추가하지 않아도 됨 (openid, email, profile 기본)
   3. 게시 상태를 **테스트**로 두고, **테스트 사용자에 본인 이메일만 추가** → 다른 계정은 로그인 자체가 막힘
6. **OAuth 클라이언트 ID**
   1. 사용자 인증 정보 > 사용자 인증 정보 만들기 > OAuth 클라이언트 ID > 웹 애플리케이션
   2. 승인된 리디렉션 URI:
      - `http://localhost:3090/api/auth/callback`
      - `https://<배포도메인>/api/auth/callback`
   3. 클라이언트 ID/보안 비밀번호를 `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` 에 넣기

> 테스트 모드라 로그인 시 "Google에서 확인하지 않은 앱" 경고가 뜬다. 본인 앱이므로 '계속'을 누르면 된다.

## 로컬 실행

```bash
cp .env.example .env.local   # 값 채우기
openssl rand -base64 32      # AUTH_SECRET 생성
pnpm install
pnpm dev                     # http://localhost:3090
```

## Vercel 배포

1. Vercel 에서 이 저장소 Import
2. Settings > Environment Variables 에 `.env.example` 항목 전부 입력 (`APP_URL` 은 배포 도메인)
3. Console 의 OAuth 클라이언트에 `https://<배포도메인>/api/auth/callback` 리디렉션 URI 추가
4. 배포

참고

- 이미지는 Vercel 함수를 거쳐 스트리밍되므로 Vercel 대역폭을 사용한다 (Hobby 플랜 월 한도 확인)
- 응답 캐시는 `private` 로 설정해 CDN 에 이미지가 남지 않게 했다

## 보안 구조

| 계층 | 내용 |
|---|---|
| Google OAuth (테스트 모드) | 테스트 사용자로 등록된 계정만 로그인 가능 |
| `ALLOWED_EMAILS` | 서버에서 이메일 한 번 더 검사 (세션이 남아 있어도 목록에서 빠지면 차단) |
| 세션 | HS256 서명 JWT, httpOnly 쿠키, 30일 |
| 이미지 API | 로그인 확인 + 루트 폴더 하위 이미지만 반환 |
| 드라이브 | 서비스 계정 읽기 전용, 공개 링크 없음 |

## 구조

```
src/
├── proxy.ts                         비로그인 요청 1차 차단
├── lib/
│   ├── env.ts                       환경 변수
│   ├── session-token.ts             세션 JWT 서명/검증
│   ├── auth.ts                      세션 확인 (허용 목록 포함)
│   ├── oauth.ts                     구글 OAuth 클라이언트
│   └── drive.ts                     드라이브 조회/이미지 스트림
├── app/
│   ├── login/                       로그인 화면
│   ├── page.tsx                     작품 목록
│   ├── works/[workId]/              회차 목록
│   ├── works/[workId]/[episodeId]/  세로 스크롤 뷰어
│   └── api/
│       ├── auth/{login,callback,logout}
│       ├── image/[fileId]           이미지 스트리밍
│       └── cover/[workId]           표지
└── components/
```
