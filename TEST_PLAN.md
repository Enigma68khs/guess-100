# 테스트 결과

## 자동 검사 (2026-12-07)

- PASS — `node tests/qa.mjs`: 저장소 기록 이관/고저 기록/차단 처리, Number Guess 입력/힌트/정답/재시작, Snake 벽 충돌/일시정지/리스너 정리, Tic-Tac-Toe 컴퓨터 차례/승패/재시작 시 예약 취소, 2048 병합·점수·종료 판정, Reaction Time 조기 클릭·5회 평균·기록·정리, Whack-a-Mole 점수·30초 종료·정리, Memory Match 불일치·8쌍 완성·정리. 가상 DOM 테스트이며 실기기 테스트는 아니다.
- PASS — 모든 게임과 공통 JavaScript 구문 검사, `git diff --check`, `node scripts/build.mjs` 정적 배포 파일 생성.

## 로컬 브라우저

- PASS — 7개 게임 진입, 한영 전환, 최근 게임, 기존 Number Guess 최고 기록 이관, 숫자 오류/UP, 두더지 시작, 카드 뒤집기/시도, 틱택토 컴퓨터 응수, Snake 시작, 2048 방향키, Reaction Time 조기 클릭.
- PASS — 375px 뷰포트의 문서 너비 확인(가로 넘침 없음), 브라우저 콘솔 오류 없음.
- NOT TESTED — 실물 모바일 터치/스와이프, 모든 게임의 완주 및 점수 저장을 실제 브라우저에서 각각 확인, 모든 게임의 한영 번역, 장시간 타이머. 자동 테스트와 구분한다.

## 배포

- PASS — Vercel Preview READY, 로그인된 Chrome에서 7개 게임 진입 및 카드 뒤집기·스네이크 시작·반응속도 조기 클릭 확인. 브라우저 오류 로그 없음. 기존 운영 URL은 GUESS 100으로 응답.
- NOT TESTED — Preview에서 7개 게임 완주, 실물 모바일 터치와 Production 전환 및 전환 후 URL. Production은 명시적 사용자 승인 후에만 수행.
