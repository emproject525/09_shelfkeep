# 설정과 배포

환경 변수 의미는 [env.md](./env.md), 접근 제한 구조는 [auth.md](./auth.md) 참고.

## 1. Google Cloud Console (최초 1회)

1. 프로젝트 생성
2. **API 및 서비스 > 라이브러리**: `Google Drive API` 사용 설정
3. **서비스 계정** (드라이브 읽기용)
   1. IAM 및 관리자 > 서비스 계정 > 만들기 (역할 부여 생략 가능)
   2. 키 > 키 추가 > JSON 다운로드
   3. `base64 -i key.json | tr -d '\n'` → `GOOGLE_SERVICE_ACCOUNT_KEY`
   4. JSON 파일은 안전한 곳에 보관. 저장소·채팅에 올리지 않는다 (`.gitignore` 에 `*service-account*.json` 있음)
4. **Drive 폴더 공유**
   1. 루트 폴더 생성 → 공유 → 서비스 계정 이메일을 **뷰어**로 추가
   2. "링크가 있는 모든 사용자" 공유는 켜지 않는다
   3. 폴더 URL 의 id → `DRIVE_ROOT_FOLDER_ID`
5. **OAuth 동의 화면**
   1. 사용자 유형: 외부. 앱 이름/이메일 입력, 범위 추가 불필요
   2. 게시 상태: **테스트** 유지
   3. 테스트 사용자: 본인 Gmail 추가 (→ `ALLOWED_EMAILS` 에도 추가)
6. **OAuth 클라이언트 ID** (웹 애플리케이션)
   - 승인된 리디렉션 URI
     - `http://localhost:3090/api/auth/callback`
     - `https://<배포도메인>/api/auth/callback`
   - 클라이언트 ID / 보안 비밀번호 → `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`

테스트 모드라 로그인 시 "Google에서 확인하지 않은 앱" 경고가 뜰 수 있다. '계속'을 누른다.

## 2. 로컬 실행

```bash
pnpm install          # Git 훅도 함께 설치됨 (prepare → husky)
cp .env.example .env.local
pnpm dev              # http://localhost:3090
```

## 3. Vercel 배포

1. Vercel 에서 GitHub 저장소 Import (Framework: Next.js, 패키지 매니저 pnpm 자동 인식)
2. Settings > Environment Variables 에 [env.md](./env.md) 의 앱 변수 전부 입력. `APP_URL` = 배포 도메인
3. 콘솔 OAuth 클라이언트에 `https://<배포도메인>/api/auth/callback` 추가
4. 배포 후 로그인 확인

주의

- 이미지는 Vercel 함수를 거쳐 스트리밍되므로 Vercel 대역폭을 쓴다. Hobby 플랜 월 한도를 확인한다.
- `E2E_FAKE_DRIVE` 는 Vercel 에 넣지 않는다 (넣어도 무시되지만 혼란 방지).
