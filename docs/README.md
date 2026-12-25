# shelfkeep 문서 (SSOT)

이 폴더가 shelfkeep 의 **단일 진실 공급원(Single Source of Truth)** 이다.
코드와 문서가 다르면 둘 중 하나가 버그다. 어느 쪽이 맞는지 판단해서 같은 커밋에서 맞춘다.

## 문서 목록과 담당 주제

각 주제는 **한 문서에서만** 정의한다. 다른 곳(README, 코드 주석 등)에서는 요약하고 링크만 건다.

| 문서                                 | 담당 주제 (여기가 원본)                              |
| ------------------------------------ | ---------------------------------------------------- |
| [product.md](./product.md)           | 목적, 범위, 하지 않는 것, 이용 원칙                  |
| [architecture.md](./architecture.md) | 시스템 구성, 요청 흐름, 디렉터리 구조, 캐시          |
| [auth.md](./auth.md)                 | 로그인 흐름, 접근 제한, 세션                         |
| [drive.md](./drive.md)               | 드라이브 폴더 규칙, 지원 형식, 정렬, 표지, 접근 범위 |
| [progress.md](./progress.md)         | 읽은 위치 기록 (저장 시점, 복원, 표시, 장애 대응)    |
| [env.md](./env.md)                   | 환경 변수 전체 목록                                  |
| [setup.md](./setup.md)               | Google Cloud Console, 로컬 실행, Vercel 배포 절차    |
| [development.md](./development.md)   | 스크립트, Git 훅(하네스), 코드 스타일                |
| [testing.md](./testing.md)           | 단위/E2E 테스트 구조와 작성 규칙                     |
| [decisions.md](./decisions.md)       | 주요 결정 기록 (ADR)                                 |

## 갱신 규칙

1. 동작이 바뀌는 코드 변경은 **같은 커밋에서** 해당 문서를 고친다.
2. 환경 변수를 추가/삭제하면 `env.md` 와 `.env.example` 을 함께 고친다.
3. 되돌리기 어려운 선택(라이브러리, 보안 구조, 저장 방식 등)을 하면 `decisions.md` 에 기록한다.
4. 문서끼리 내용을 복사하지 않는다. 필요한 곳에서는 링크를 건다.
