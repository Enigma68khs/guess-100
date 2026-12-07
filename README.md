# MultiGame Hub – Free Game Collection

BNC AX Team의 Agentic Development 교육 프로젝트. Number Guess, Whack-a-Mole, Memory Match, Tic-Tac-Toe, Snake, 2048, Reaction Time, Breakout을 한국어 또는 영어로 즐길 수 있습니다. 최고 기록과 최근 플레이는 브라우저에 저장되며, 기록은 주소별로 저장되므로 새 주소에서는 기존 주소의 기록이 자동 이전되지 않습니다. 저장소가 차단되거나 브라우저 데이터를 삭제하면 기록은 유지되지 않습니다.

## 로컬 실행

```sh
python3 -m http.server 8000
```

브라우저에서 http://localhost:8000/ 을 엽니다. ES 모듈을 사용하므로 파일을 직접 여는 대신 HTTP 서버로 실행하세요. 외부 데이터베이스, API 키, 패키지 설치는 필요하지 않습니다.

## 검사와 빌드

```sh
node tests/qa.mjs
node tests/breakout.mjs
node tests/breakout_sound.mjs
node games/breakout/test.mjs
node scripts/build.mjs
```

빌드는 정적 파일을 `dist/`에 복사합니다. Vercel은 원본 정적 파일을 직접 배포합니다. 게임별 주소는 `#/games/number-guess`와 같은 해시 경로입니다.

## 배포

운영 주소는 https://multigame-bnc.vercel.app 이며, 기존 주소는 새 주소로 자동 이동합니다. `feature/multigame-hub`에서 개발 및 Preview 검증을 수행합니다. 현재 운영 사이트는 `main`에 연결되어 있으므로 운영 브랜치 병합과 Production 배포는 사용자 승인 후 수행합니다. 기존 사이트의 마지막 단독 게임 버전은 Git 커밋 `312fc75`에서 복구할 수 있습니다.
