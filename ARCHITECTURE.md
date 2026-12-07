# 구조와 인터페이스

정적 HTML/CSS/JavaScript ES 모듈, 서버 및 빌드 의존성 없음. 해시 경로 `#/games/<id>`는 정적 배포와 새로고침을 지원한다. 포털은 `games/<id>/index.js`를 불러 `mount(root, ctx)`를 호출하고, 떠날 때 반환된 정리 함수를 실행한다. `ctx`는 `lang`, `t(ko,en)`, `getBest(id)`, `setBest(id,value,mode)`, `onHome()`을 제공한다. 기록은 `multigame.best.<id>`에 저장하고 기존 `guess100.best`를 이관한다. 각 게임의 스타일은 해당 디렉터리에 두며 필요 시 포털이 로드한다.

운영 전환: main은 기존 사이트를 유지하며, 별도 개발 브랜치와 Vercel 프리뷰에서 검증 후 사용자 승인 시에만 main에 반영한다.
