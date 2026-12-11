# 1946: 기갑 체스 — 온라인 서버 (방 코드 입장 방식)

현재 구현 범위: 방 생성(숫자 6자리 코드), 입장, 좌석, 편성 검증·저장, 준비 완료, 전투 시작(양쪽 편성 동시 공개),
끊김·재접속(유예 120초), 기권, 방 자동 삭제, 그리고 전투 전 과정(서버 판정): **이동·선회·턴 종료·독일/미국 지휘관 능력·소련 이동 주사위,
사격(구축전차 회피·관통 판정·경전차 연속 사격)·피해·격파·승패·전투 통계, 경전차 비상 회피/선회, 결과 단계 재경기·퇴장**.
(규칙 버전 `RULES_VERSION` = 2. 게임 HTML과 서버를 함께 교체해야 한다.)

## 파일
- `wrangler.toml` — Cloudflare 설정 (Worker + Durable Object `Room` + 정적 파일)
- `src/worker.js` — `POST /api/rooms`(방 생성), `GET /ws/<6자리>`(웹소켓 입장), 출처(Origin) 허용 목록·CORS
- `src/room.js` — 방 하나를 맡는 Durable Object (좌석·편성·준비·재접속·알람)
- `src/rules.js` — 공용 규칙(상수, 편성 검증, 유닛 생성)
- `src/battle.js` — 전투 규칙(이동·선회·사격·피해·격파·승패·통계·비상 회피·능력·소련 주사위). DOM 없음, 난수 주입식
- `tools/battle_test.js` — 전투 규칙 단위 테스트 (`node tools/battle_test.js`)
- `public/` — 임시 안내 페이지. 게임 HTML은 GitHub Pages에 두므로 서버에는 필요 없음
- `tools/bot_client.js` — 통합 테스트(두 클라이언트가 방 생성 → 전투 → 종료 → 재경기·퇴장까지 진행)

## 내 PC에서 테스트
1. Node.js 20 이상 설치
2. 이 폴더에서 `npm install`
3. `npx wrangler dev` (서버 실행, 기본 주소 http://127.0.0.1:8787)
4. 다른 터미널에서 `node tools/bot_client.js` → `모두 통과`가 나오면 정상

## 배포 방법 A: GitHub 연결 (폰만으로 가능, 추천)
게임 화면(HTML)은 지금처럼 GitHub Pages에 두고, 이 `online/` 폴더만 Cloudflare Worker로 올린다. (서버는 `workers.dev` 주소, 게임은 `github.io` 주소로 서로 다른 주소가 된다.)
1. **`wrangler.toml` 수정:** `ALLOWED_ORIGINS`의 `https://YOUR-ID.github.io`를 **내 GitHub Pages 주소(경로 제외, 스킴+호스트만)** 로 바꾼다. 예) 주소가 `https://abc.github.io/armor/` 이면 `https://abc.github.io`.
2. **GitHub 저장소에 `online/` 폴더 올리기:** 기존 게임 저장소의 `online/` 폴더(또는 새 저장소)에 이 폴더 내용을 그대로 업로드한다. (`node_modules`는 올리지 않는다.)
3. **Cloudflare 대시보드 → Workers & Pages → Create application → GitHub 선택** → 저장소 선택.
4. 설정에서 **Worker 이름은 `armor-chess-1946`**(wrangler.toml의 `name`과 같아야 함), **Root directory(경로)는 `online`**, **Deploy command는 `npx wrangler deploy`** (기본값). 저장 후 배포.
5. 배포가 끝나면 `https://armor-chess-1946.<내계정>.workers.dev` 주소가 생긴다. 이 주소를 게임 클라이언트의 서버 주소 설정에 넣는다. 이후 GitHub에 커밋하면 자동으로 다시 배포된다.
> 대시보드 메뉴 이름은 바뀔 수 있다. 막히면 화면 이름을 알려주면 맞춰서 안내한다.

## 배포 방법 B: PC에서 직접
1. Node.js 20 이상 설치 → 이 폴더에서 `npm install`
2. `npx wrangler login` → `npx wrangler deploy`

## 무료 한도 관련
- Durable Object 요청 하루 10만 건(웹소켓 수신 메시지는 20개 = 1건), 한도를 넘으면 그날은 실패하고 자정(UTC)에 초기화됨
- 요금·한도는 바뀔 수 있으니 배포 전 Cloudflare 문서 확인
