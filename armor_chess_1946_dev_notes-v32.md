# 1946: 기갑 체스 (Armor Chess 1946) 개발 노트 v3.2

> **새 대화 세션 인계 안내:** 본 문서는 `armor_chess_1946` 프로토타입의 기획 의도, 확정된 게임 규칙, 전역 변수 및 함수 목록, UI 레이아웃 기준, 해결된 버그 이력, 그리고 향후 모바일 앱 및 웹·앱 동시 플레이 전환 로드맵을 기록합니다. **새로운 대화 세션에서 작업을 이어갈 때는 별도의 구두 설명 없이 본 개발 노트와 최신 HTML 소스 파일(`armor_chess_1946-v32.html`)만 참조하면 즉시 개발을 재개할 수 있도록 작성되었습니다.**

## 1. 파일 명명 규칙 및 작업 방식 (핸드오프 가이드)

1. **파일 명명 규칙 (엄격 준수):**
   * **HTML 게임 파일:** `armor_chess_1946-v{버전두자리}.html` (예: `armor_chess_1946-v32.html`, 다음 수정 시 `armor_chess_1946-v33.html`). 버전을 올릴 때 `<title>`과 함께 **인트로 화면 우하단 버전 표기(`.intro-version`, 현재 `v3.2`)** 도 같이 갱신한다(파일 v32 = 표기 v3.2).
   * **개발 노트 파일:** `armor_chess_1946_dev_notes-v{버전두자리}.md` (예: `armor_chess_1946_dev_notes-v32.md`, 다음 수정 시 `armor_chess_1946_dev_notes-v33.md`)
   * **브라우저/캔버스 다운로드 동기화:** HTML 내부의 `<title>` 태그도 `armor_chess_1946-v{버전두자리}`로 맞춰 다운로드 시 파일명이 자동 일치되도록 유지한다.
   * 기존 파일을 덮어쓰지 않고 수정 시마다 버전 숫자를 +1 증가시켜 누적 관리한다.

2. **단일 파일 아키텍처 (Single-File HTML):**
   * (예외: 전차 일러스트 이미지는 아래 `assets/Tank Images/` 폴더의 외부 파일을 참조한다. 이미지가 없으면 병과 SVG 마크로 자동 대체되어 단독 실행에는 문제가 없다.)
   * 외부 라이브러리나 별도 CSS/JS 파일 분리 없이, 단일 HTML 파일 안에 `<style>`과 `<script>`(Vanilla JS)를 통합 유지하여 모바일/PC 반응형 및 오프라인 단독 실행이 가능하게 한다.

3. **전차 일러스트 에셋 규칙 (v18):**
   * 폴더: HTML 파일과 같은 위치의 `assets/Tank Images/` (상수 `TANK_IMG_DIR`). **v27부터 국가별 하위 폴더로 분리**: 독일 `DE/`, 미국 `US/`, 소련 `RU/`. 파일은 `TANK_DB`의 `illust`에 `TANK_IMG_DIR + '국가폴더/파일명'` 형태로 연결한다(예: `TANK_IMG_DIR + 'US/M4A3_Sherman.png'`).
   * 연결된 이미지 파일명(12종. 소환 T-34 일러스트는 **v2.5에서 소환 능력이 제거되며 폐지**): 
     * 독일 (`assets/Tank Images/DE/`): `Panzer_Ⅱ.png`(2호전차), `Panther_Ausf_D.png`(판터D), `Tiger_Ⅰ.png`(티거I), `Jagdpanther.png`(야크트판터)
     * 미국 (`assets/Tank Images/US/`): `M5A1_Stuart.png`(M5 스튜어트), `M4A3_Sherman.png`(M4 셔먼), `M26_Pershing.png`(M26 퍼싱), `M18_Hellcat.png`(M18 헬캣) — v27에서 스튜어트 `M3_Stuart.png` → `M5A1_Stuart.png`, 셔먼 `M4_Sherman.png` → `M4A3_Sherman.png`로 파일명 변경
     * 소련 (`assets/Tank Images/RU/`): `BT-7.png`, `T-34-85.png`(T-34/85), `IS-2.png`, `SU-100.png`, ~~소환 T-34 `T-34.png`~~ (v2.5에서 소환 T-34 유닛이 사라져 일러스트도 없음, 코드에서 연결 제거됨 — `T-34.png` 파일은 더 이상 사용하지 않으므로 삭제해도 무방)
     * 파일명의 `Ⅱ`(U+2161)·`Ⅰ`(U+2160)는 로마숫자 한 글자이며 알파벳 `II`·`I`가 아님.
   * 표시 위치: 전투 화면 상세 카드 일러스트 칸, 전투 통계 화면 전차 카드. 이미지는 **잘리지 않도록 `object-fit: contain`** 으로 표시하며, 이미지가 있는 칸(`.has-img`)은 배경을 흰색(`#ffffff`)으로 맞춰 여백이 흰색으로 보이게 한다. 통계 화면 일러스트 칸은 4:3 비율(모바일 64×48px / PC 92×69px). 새 일러스트는 가로형 4:3, 흰색(`#ffffff`) 배경 기준으로 제작하면 가장 자연스럽다. 이미지 로드 실패 시 `illustFallback()`이 병과 SVG 마크(+국가·병과 태그)로 대체한다. 경로는 `encodeURI()`로 처리하므로 공백·한글·특수문자 파일명도 가능하다.
   * ~~소련 지휘전차가 소환하는 `T-34`는 `summonSovietT34()` 안에서 `T-34.png`를 직접 연결한다.~~ → **v2.5에서 소환 T-34가 폐지**되어 `summonSovietT34()`와 `T-34.png` 연결이 모두 삭제되었다. 소환 T-34 전용 일러스트는 없다(소련의 일반 전차 `T-34/85`는 `T-34-85.png`를 그대로 사용).

4. **타이틀 일러스트 에셋 (v18):** 폴더 `assets/Title Images/`, 파일 `Title_PC.png`(2754×1536), `Title_Mobile.png`(1536×2752). 로고는 PC 이미지 상단 약 4~41%, 모바일 이미지 상단 약 13~36% 구간에 있으므로 새 이미지로 교체할 때도 하단은 버튼을 둘 여백으로 비워둔다.

5. **시각 및 레이아웃 기본 원칙:**
   * 기본 브라우저 스크롤바 시각 요소는 숨김 처리(`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`)하되 마우스 휠·터치 스크롤 기능은 정상 유지한다.
   * 카드 및 패널은 선택 전/후 및 상태 전환 시 레이아웃이 흔들리지 않도록 높이를 고정한다.
   * 전장 타일 위 기물에는 글자를 쓰지 않고 병과 도형 SVG 마크와 차체 정면 방향(노란색 굵은 변)만 표시한다.

## 2. 현재 확정된 게임 규칙 및 화면 흐름 (v3.2 기준)

> **주의 (v30 정정):** 아래 2.1의 인트로 화면 설명 중 `[연습 모드]`/`[온라인 전투]` 인트로 버튼, "온라인 미구현" 안내 모달은 v23~v24 시점의 기록이다. **v28 이후 실제 구조: 인트로에는 `게임 시작` 버튼 1개, 편성 화면에는 **모드 선택 탭**(`2인 연습`/`AI 대전`/`온라인 대전`, `#modeTabRow`)이 맨 위에 있고 하단 고정 바(`#deckBottomBar`)에는 **`출격` 버튼 1개**가 있으며, 온라인 대전·AI 대전(v31) 모두 구현 완료 상태**이다(6절 v28~v30 이력 참조).

### 2.1 화면 전환 흐름 (`#screen-intro` → `#screen-deck` ↔ `#screen-battle` → `#screen-stats` → `#screen-deck`)
1. **인트로 화면 (`#screen-intro`):**
   * 상단 공통 헤더 영역 없이 **타이틀 일러스트 + `[게임 시작]` 버튼만** 있는 전체 화면으로 시작한다(v18). **v23부터 버튼은 `[연습 모드]`, `[온라인 전투]` 2개**이며 `.intro-btn-group`(세로 배치, 간격 26px — v25에서 14px→26px) 안에 같은 황동 스타일로 놓인다. 버튼이 2개가 되어 그룹 중심이 기존 위치에 오도록 `padding-top`을 PC `calc(66dvh - 72px)`, 모바일 `calc(52.5dvh - 66px)`로 조정했다. 인트로 섹션은 `<main>` 밖(body 직계)에 두고 `position: fixed; inset: 0`으로 화면 전체를 덮는다.
   * 일러스트: `assets/Title Images/Title_PC.png`(가로 화면) / `Title_Mobile.png`(세로 화면). `<picture>`의 `orientation: portrait` 조건으로 자동 선택한다. 기본은 `object-fit: cover`, 화면이 일러스트 비율(약 1.79:1)보다 더 넓으면(`min-aspect-ratio: 179/100`) `contain`으로 전환해 로고가 잘리지 않게 하며 남는 좌우는 `#1f1f1f`로 채운다.
   * **로드 후 등장 (v19):** 타이틀 이미지 로드·디코딩이 끝나야(`setupIntroReveal()`) `#screen-intro`에 `.intro-ready`가 붙으며, 그 전에는 버튼이 숨겨져(`opacity:0; pointer-events:none`) 클릭도 불가하다. 준비되면 일러스트가 0.6초간 페이드인하고 버튼이 아래에서 위로 떠오르며(`introBtnIn`, 0.75초) 나타난다. 이미지 로드 실패 시에는 대체 타이틀과 함께 버튼을 즉시 표시하고, 8초 안전 타이머로 무한 대기를 방지한다.
   * `[게임 시작]` 버튼은 일러스트 속 보드 중앙 높이에 오도록 배치한다(PC: 버튼 중심 = 화면 높이의 66%, `padding-top: calc(66dvh - 36px)` / 모바일 세로 화면: 보드 상단 바로 위인 화면 높이의 52.5%, `calc(52.5dvh - 30px)`). 상단 로고와는 겹치지 않는다. 버튼은 타이틀 로고의 황동 금속 질감에 맞춰 사선 광택 그라데이션, 입체 베벨 테두리, 양쪽 리벳(`::before/::after`), 스텐실 계열 폰트·넓은 자간, PC 글자 크기 1.65rem으로 디자인했다. 모바일(세로)에서는 로고(화면 너비의 약 70%)보다 좁은 컴팩트 버전(너비 `clamp(190px, 53vw, 260px)`, 높이 60px, 글자 1.35rem)을 쓴다. 이미지 로드 실패 시 `.no-art` 클래스로 대체 텍스트 타이틀(`.intro-fallback-title`)이 표시된다.
   * **버전 표기 (v20):** 인트로 화면 우하단에 작은 회색 글씨(`.intro-version`, 약 0.74rem, `rgba(165,165,165,.8)`)로 버전을 표시한다. PC·모바일 공통이며 이미지 로드 후 서서히 나타난다. 전투·편성 등 다른 화면에는 표시하지 않는다.
   * `[연습 모드]` 클릭 시 기존 `[게임 시작]`과 동일하게 `startGameFromIntro()`를 호출해 진형·편성 화면(`#screen-deck`)으로 전환한다.
   * `[온라인 전투]` 클릭 시 `openOnlineNotice()`가 안내 모달("아직 구현되지 않은 기능입니다.")을 띄운다. 온라인 기능은 미구현.
2. **진형·편성 화면 (`#screen-deck`):**
   * **1P/2P 편성 탭 (v23):** 첫 패널 맨 위에 `1P`/`2P` 탭(`#tabP1`, `#tabP2`)이 있어 양쪽이 각자 덱을 짠다(`switchEditingPlayer(p)`). 편성 제목은 `1P 출전 전차 편성 (n / 7대)`처럼 플레이어를 표시한다. 상태는 `playerState.decks[1|2] = { deployedUnits, commanderUid }`에 보관하고, **현재 편성 중인 덱은 `playerState.deployedUnits/commanderUid`가 원본**이다(탭 전환 시 `commitCurrentDeck()`로 반영). 1P는 전장 하단 `r=8~9`(9~10행), 2P는 상단 `r=0~1`(1~2행)에 배치하며(`deployRowsFor`), 2P 배치판은 실제 전장 방향 그대로(뒷줄 1행이 위, 앞줄 2행이 아래) 표시된다. 2P 기본 슬롯은 1P 기본 슬롯을 행만 `9 - r`로 뒤집은 것(`defaultSlotsFor`). 지휘전차 능력·시너지 목록 드롭다운은 편성 중인 플레이어 기준으로 갱신된다.
   * **전투 시작 검증 (v23):** `applyDeckToBattle()`은 1P·2P 모두 전차 1대 이상 + 지휘전차 지정을 확인한다. 미완성인 쪽 탭으로 자동 이동하고 안내 모달을 띄운다. **2P 고정 프리셋(소련 7대)은 폐지**되었고 `initBattle()`이 양쪽 덱으로 기물을 생성하며 시너지·지휘전차 HP 보너스도 각자 계산한다(2P 차체 방향 `S`).
   * **버튼 2x2 배열 + 진형 배치 저장 (v23):** `지휘전차 지정 / 선택 기물 제외 / 진형 배치 초기화 / 💾 진형 배치 저장`이 2x2 그리드(`.deploy-side-controls`)로 배열된다. PC(너비 680px 이상)에서는 컨트롤 영역이 배치판 높이에 맞춰 늘어나므로 행을 `1fr`로 두어 버튼 높이를 키우고(약 45px) 행 간격을 열 간격과 같은 6px로 맞춘다(`grid-template-rows: repeat(2, 1fr)`, 버튼 `height: auto`). 모바일은 버튼 높이 32px 고정. `saveDeployLayout()`은 **현재 편성 중인 플레이어**의 배치를 `localStorage`에 저장한다. (v23 기록 — v27부터 편대 저장 키/형식으로 대체, 위 '편대 저장 형식' 참조) 키는 `armorChess1946.deploy.p1`, `armorChess1946.deploy.p2`, 값은 `{ version:1, player, savedAt, units:[{tankId,r,c}], commanderIndex }`(`commanderIndex`는 `units` 내 지휘전차 위치, 미지정 -1). 배치가 비어 있으면 저장하지 않고 안내한다. **자동 불러오기:** 저장 후 다음 실행부터는 페이지가 열릴 때 `loadSavedDecks()`가 저장된 1P/2P 배치·지휘전차를 자동으로 편성 상태에 채운다(별도 불러오기 버튼 없음). 저장 데이터를 검증해 존재하지 않는 `tankId`, 해당 플레이어 배치 행(1P `r=8~9`, 2P `r=0~1`) 밖의 칸, 중복 칸은 건너뛰며, JSON이 손상됐거나 저장소를 쓸 수 없으면 빈 편성으로 시작한다. 불러온 뒤 수정한 내용은 `진형 배치 저장`을 다시 눌러야 반영된다.
   * **국가 선택 및 병과별 편성 한도 (v25 신규):** 각 플레이어(1P/2P)는 **한 국가만** 골라 출전한다(`playerState.nation`, 덱별 `decks[p].nation`; 기본 독일). 하단 패널의 국가 칩(`독일/미국/소련`, `setDeckNation(nation)`)으로 고르며, 목록에는 선택 국가의 전차 4종(병과별 1종)만 표시된다. 국가를 바꾸면 해당 플레이어의 배치·지휘전차가 초기화된다(배치가 있었으면 안내 모달). 병과별 최대 편성 대수는 `NATION_ROSTER`:
     * 독일: 중전차 2 / 중형전차 2 / 구축전차 2 / 경전차 1 (최대 7대)
     * 미국: 중전차 1 / 중형전차 3 / 구축전차 2 / 경전차 1 (최대 7대)
     * 소련: 중전차 3 / 중형전차 3 / 구축전차 2 / 경전차 2 (최대 10대)
     * 한도는 **상한**이라 더 적게 편성해도 되며, 배치 위치·지휘전차 지정은 자유. 한도 초과 시 `⚠️ 병과 제한`/`⚠️ 편성 제한` 모달. 전차 카드에는 `(사용/한도)`가 표시되고 한도에 도달하면 흐려진다. 편성 제목의 최대 대수(`#deckMax`)는 국가에 따라 7 또는 10. `DEFAULT_DEPLOY_SLOTS`는 10칸으로 확장.
     * (v25 기록, v27에서 편대 배열 형식 `version: 3`으로 대체됨) `saveDeployLayout()` 저장 데이터는 `version: 2`이며 `nation` 필드를 포함한다. `loadSavedDecks()`는 국가 불일치 전차·병과 한도 초과 전차를 걸러내며, `nation`이 없는 구버전(v23~24) 저장은 첫 전차의 국가로 추정한다.
   * **편대 1·2·3 (v27 신규):** `초기 진형 배치 미리보기` 제목과 `기물을 누른 상태에서 드래그 하여 위치 이동` 힌트 **아래, 배치판 바로 위**에 `편대1/편대2/편대3` 탭(글자는 flex로 세로 가운데 정렬). 탭과 배치판은 `.deploy-board-col`(너비 `100%`, 최대 `480px`) 한 열로 묶여 **탭 양 끝이 배치판 양 끝과 정확히 맞는다**. 배치판·탭·하단 버튼 묶음(`.deploy-side-controls`)은 모두 **패널 안쪽 너비(100%)** 를 쓰므로 모바일에서 국가룰/지휘전차 능력 박스·전차 카드와 좌우가 일치한다(예전 `min(92vw, 480px)`는 패널보다 넓어 튀어나왔음). **PC에서도 버튼 묶음(지휘전차 지정·선택 기물 제외·진형 배치 초기화·진형 배치 저장)은 배치판 아래 2×2**로 둔다(680px 이상에서 옆으로 빼던 가로 배치 미디어쿼리 삭제) 미리보기 제목 아래 구분선은 제거했고 제목-힌트 간격은 좁혔다(`.formation-tab`, `switchFormation(i)`)이 있다. **플레이어당 편대 3개**를 각각 국가·배치·지휘전차까지 독립적으로 구성·저장할 수 있다. 상태: `playerState.formations[p][0..2]`(각 `{nation, deployedUnits, commanderUid}`), `playerState.formationIdx[p]`(현재 선택). `playerState.decks[p]`는 **그 플레이어가 선택한 편대**를 가리키며 전투(`applyDeckToBattle`/`initBattle`)에는 각 플레이어가 선택해 둔 편대가 쓰인다. 탭 전환 시 현재 편대를 `commitCurrentDeck()`로 보관(저장 전 수정도 메모리에 유지)하고 새 편대를 편집 상태로 불러온다(`loadDeckIntoEditor`). 1P/2P 탭을 오가도 각자 선택한 편대가 유지된다.
   * **편대 저장 형식 (v27):** `localStorage` 키 `armorChess1946.formations.p1`, `armorChess1946.formations.p2`, 값은 길이 3 배열(`[편대1, 편대2, 편대3]`, 각 원소는 `{version:3, player, nation, savedAt, units:[{tankId,r,c}], commanderIndex}` 또는 `null`). `💾 진형 배치 저장`은 **현재 선택한 편대 슬롯만** 갱신하고 나머지 슬롯은 기존 저장분을 유지한다(`saveDeployLayout`, 키는 `formationStorageKey(p)`). 저장 완료 안내에 `n P 편대k`가 표시된다. **기존(v23~26) 단일 저장 `armorChess1946.deploy.p{p}`는 실행 시 `loadSavedDecks()`가 편대1로 이전**하고 새 키로 즉시 다시 저장한다(옛 키는 지우지 않음). 실행 시 각 플레이어는 편대1이 선택된 상태로 시작하며 검증은 `sanitizeSavedDeck(data, p)`가 담당(국가/병과 한도/배치 행/중복 칸 검증).
   * **국가룰 박스 (v27 신규):** 편성 설명 아래, 지휘전차 능력 박스 **위**에 `국가룰` 드롭다운(`#accRule`, 내용 `#nationRuleList`)이 있다. 지휘전차 능력과 별개로 국가 자체에 붙는 규칙을 모아 보여주며(`NATION_RULE_INFO`), **현재는 소련만** 있다: `🇷🇺 [소련] 시작할 때 더 많은 전차(최대 10대)를 배치할 수 있음` + v28에서 추가된 **이동 주사위 규칙**(아래 2.5-1 참조). 선택 국가가 소련이면 `(적용됨)` + 굵게 표시된다. **지휘전차 능력 목록(`COMMANDER_ABILITY_INFO`)에서는 소련을 뺐다**(독일·미국만 표시).
   * **선회창 문구 (v27):** 일반 선회와 비상 선회 모두 3줄로 표시한다(`#hullDirSubText`, `white-space: pre-line`): ① `[전차명] 현재 차체 정면: 방향` ② `변경할 방향을 선택하세요.` ③ `(기동 포인트 1 소모)` — 비상 선회는 `(비상 선회: 기동 포인트 소모 없음)`.
   * 앱 진입 시 배치판은 빈 상태로 시작하며, 선택 국가의 전차 카드를 클릭할 때마다 전장 최하단 2줄(`r = 8, 9`, 화면상 9~10행) 미리보기 보드에 기물이 1대씩 추가된다(동일 전차 중복 가능, 국가·병과 한도 이내).
   * **배치 이동은 드래그로만 (v25):** 배치판 기물은 **PC에서는 누른 채 원하는 칸으로 드래그**하고, **모바일에서는 꾹 눌러(약 0.32초, 진동 지원 시 짧게 진동) 기물이 살짝 작아진 뒤(`scale(0.78)`) 당겨서** 옮긴다(`deployDrag`, `onDeployPointer*`). 드래그 중에는 포인터를 따라다니는 복제본(`.deploy-drag-ghost`)이 보이고 원래 기물은 흐려지며, 놓을 칸이 금색(`.drop-target`)으로 강조된다. 빈 칸에 놓으면 이동, **다른 기물 칸에 놓으면 서로 위치 맞교환**, 배치판 밖에 놓으면 취소(원위치). 꾹 누르기 전에 손가락이 움직이면 드래그를 취소한다. 기물 위(`.deploy-unit`)에만 `touch-action: none`을 적용해 그 밖 영역에서는 화면 스크롤이 막히지 않는다. 지휘전차 지정 모드에서는 드래그하지 않는다. 드래그·롱프레스 직후의 click은 캡처 단계에서 차단해 선택 토글이 일어나지 않게 한다.
   * **선택 동작 (v25 변경):** 기물 클릭은 **선택/선택 해제(선택 기물 제외 버튼용)** 에만 쓴다. 선택 후 빈 칸을 클릭해도 아무 일도 없고(선택 유지), 다른 기물을 클릭하면 위치 변경 없이 선택 대상만 바뀌며, 같은 기물 재클릭 시 선택 해제된다. 기존 "선택 후 빈 칸/다른 기물 클릭으로 위치 이동·맞교환" 동작은 폐지됐다.
   * **안내 문구 (v25):** 기물 선택 전 `기물을 누른 상태에서 드래그 하여 위치 이동`, 기물 선택 시 `[전차이름] 선택됨`(이동 안내 문구 제거). 문구 줄(`#deployHint`, 클래스 `.deploy-hint`)은 **높이·줄 높이를 18px로 고정**(한 줄, 넘치면 말줄임)한다. 문구가 한글만 있는 경우와 `[2호전차]`처럼 영문·숫자·괄호가 섞인 경우 모바일에서 폰트 대체에 따라 줄 높이(`line-height: normal`)가 달라져 문구가 바뀔 때 패널 간격이 미세하게 늘어나던 현상을 막기 위함이다.
   * 배치판 우측의 **`👑 지휘전차 지정`** 버튼을 누른 뒤 배치된 기물을 클릭해 지휘전차로 지정한다.
   * **`선택 기물 제외`** 버튼으로 선택 기물 1대를 삭제하고, **`진형 배치 초기화`** 버튼(`clearAllDeployments()`)으로 배치된 모든 기물과 지휘전차 지정을 한 번에 삭제한다.
   * **지휘전차 능력·시너지 드롭다운 (v21 신규):** 편성 패널 상단의 정보 박스를 접이식 박스로 교체했다(v28: 시너지 박스 삭제, 현재 국가룰·지휘전차 능력 2개). 기본은 닫힌 상태이며 `지휘전차 능력 ▼`, `시너지 목록 ▼` 헤더를 클릭하면 펼쳐진다(`toggleAcc(id)`, 열림 시 삼각형 180° 회전). 지휘전차 능력 박스는 3개국 능력을 모두 나열하고 현재 지정된 지휘전차 국가의 항목에 `(적용됨)`과 굵은 글씨를 적용한다. 시너지 박스는 4종 시너지(`SYNERGY_LIST`)를 모두 나열하고 충족한 항목에 같은 방식으로 표시한다. 내용은 `updateDeploySummary()`가 갱신하며 열림 상태는 유지된다.
   * 지휘전차 미지정 상태로 `전투 시작` 클릭 시 `지휘 전차를 지정해주세요` 안내가 출력된다.
3. **전투 종료 → 결과 모달 → 통계 화면 (v18 신규):**
   * 승패가 결정되면(`checkVictory()` / `judgeTurnLimit()`) 기본 `alert` 대신 화면 중앙 **결과 모달(`#resultModal`)** 이 뜬다. 버튼은 `[게임 종료]`, `[재경기]` 두 개.
   * `[재경기]` → `rematchBattle()` → `initBattle()` 재호출. 1P는 직전 편성(`playerState`) 그대로, 2P는 편성한 덱 그대로 처음 상태에서 재시작하며 통계도 초기화된다.
   * `[게임 종료]` → `endGameToStats()` → 전투 통계 화면(`#screen-stats`). 좌측 1P(나), 우측 2P(상대) 전차 카드(일러스트 칸+이름)별로 **입힌 피해 / 사격 시도 / 사격 성공률 / 도탄 방어 / 격파 / 받은 피해**를 표시한다. 하단 `[확인]` → `confirmStats()` → 진형·편성 화면.
   * 통계 정의: **사격 성공** = 피해량이 1 이상인 사격(도탄은 실패). **입힌 피해** = 실제 차감된 HP(남은 HP 초과분 제외). **도탄 방어** = 해당 전차가 적 사격을 도탄시킨 횟수. 격파된 전차도 카드에 남고 `격파됨`으로 표시된다. (v2.5 이전에는 소련 T-34 재소환분이 별도 카드로 집계되었으나, 소환 능력이 제거되어 현재는 해당 없음.)
4. **전투 포기 확인 및 복귀 (`#abortConfirmModal`):**
   * 전투 중 `[전투 포기]` 버튼을 누르면 `openAbortModal()`을 통해 화면 중앙에 **`전투를 중지하시겠습니까?`** 확인 모달이 뜬다.
   * `[확인]` 클릭 시 `confirmAbortBattle()`로 전투를 중지하고 진형·편성 화면(`#screen-deck`)으로 돌아가며, `[취소]` 클릭 시 `closeAbortModal()`로 전투를 이어간다.

4. **화면 전환 페이드 (v19 신규):** 모든 화면 전환은 `showScreen()` 한 곳을 거치며, 현재 화면이 0.22초간 페이드아웃(`.leaving`)된 뒤 다음 화면이 아래에서 살짝 올라오며 0.38초간 페이드인(`.entering`)된다. 연속 호출 시 마지막 요청만 반영(`screenSwitchToken`)하고, 전환 중에는 이전 화면의 클릭이 막힌다. `prefers-reduced-motion` 환경에서는 애니메이션을 끈다. 주의: 전환 시작 직후 약 0.2초 동안은 다음 화면이 아직 `display:none`이므로, `showScreen()` 직후 대상 화면의 레이아웃 크기를 측정하는 코드는 쓰지 않는다(상태 갱신·렌더링은 숨은 상태에서도 정상 동작).

### 2.2 병과별 고정 능력치 (`CLASS_STATS`)
*(국가별 능력치 차이는 없으며, 4개 병과별로 동일 스펙이 적용됨)*

| 병과 | SVG 마크 | HP | 기동력(MOV) | 사거리(RNG) | 관통력(PEN) | 전면 장갑 | 측면 장갑 | 후면 장갑 | 사격 가능 방향 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **경전차** (사격 2회·사격 후 비상 회피 가능) | 채워진 마름모 (`◆`) | 5 | 3 | 2 | 3 | 7 | 5 | 3 | 상하좌우 4방향 |
| **중형전차** | 가로선 마름모 | 7 | 2 | 2 | 5 | 8 | 7 | 5 | 상하좌우 4방향 |
| **중전차** | 이중선 마름모 | 8 | 1 | 3 | 6 | 10 | 9 | 7 | 상하좌우 4방향 |
| **구축전차** | 역삼각형 (`▽`) | 4 | 1 | 4 | 7 | 6 | 4 | 3 | **차체 정면 방향만** |

### 2.3 조합 시너지 (v28에서 전면 폐지)
* 중전차 편대 / 기동 주력 / 대전차 방어선 / 단일 국가 편제 4종 시너지는 **v28에서 삭제**되었다. 편성 화면의 `시너지 목록` 드롭다운과 전투 시 능력치 보너스(HP·기동력·관통력·지휘전차 HP)가 모두 사라졌고, 전차는 `CLASS_STATS` 기본 능력치 그대로 생성된다. `SYNERGY_LIST`, `calculateSynergies()`도 코드에서 제거됨.

### 2.3-1 경전차 2연속 사격 묶음 (v26 개편 — 아래 v22 설명보다 우선)
* 경전차의 기본 사격은 **2연속 사격 1묶음**이다(`getBurstSize(unit)` = 2, 그 외 병과 1). 묶음의 첫 발만 사격 포인트 1을 소모하고 둘째 발은 무료이며, 둘째 발은 **같은 대상**에게만 가능(`🔫 연속 사격` 버튼으로 바로 이어짐).
* **독일 버프를 받은 경전차는 2연속 사격을 2번**(총 4발) 할 수 있다. 첫 묶음 뒤 목표가 살아 있으면 버튼이 둘로 나뉜다: `🔫 같은 대상 연속 사격 (2발 더)` → 한 대상에게 **4연속**, `결과 확인 (다른 대상 선택 가능)`(`#btnDiceSecondary`) → 첫 묶음을 끊고 이후 `사격 조준`으로 **다른 대상(또는 같은 대상)에게 2연속**을 따로 쏜다. 두 번째 묶음은 독일 (+1) 보너스를 소모한다.
* 묶음 도중 목표가 격파되면 그 묶음의 남은 발은 소멸하고(`forfeitBurstRemainder`), 독일 버프 보너스 묶음은 그대로 남아 새 대상에게 쓸 수 있다.
* 구현: `canUnitAttack`/`consumeAttackPointForUnit`/`canChainShot`는 `attacksUsedThisTurn`을 묶음 크기로 나눈 값(묶음 번호)과 나머지(묶음 내 위치)로 판정하고, `canExtendBurst`, `configureShotButtons`가 사격 후 버튼을 구성한다. `getBaseShots`는 삭제됨. `getRawAttackTargets`의 같은 대상 제한은 묶음 안 둘째 발(`attacksUsedThisTurn % 2 === 1`)에만 적용된다.

### (참고) 2.3-1 경전차 2회 사격 (v22 신규, v26에서 위 내용으로 대체)
* 경전차는 한 턴에 **2회 사격**할 수 있다(`getBaseShots(unit)`). 첫 사격만 팀 사격 포인트(`remAttack`)를 1 소모하고, 두 번째 사격은 포인트를 소모하지 않는다. 사격 후에는 `사격 조준`을 다시 눌러야 한다.
* 독일 지휘전차 버프(`(+1)`)를 받은 경전차는 **총 3회** 사격 가능(3번째 사격에서 `(+1)` 소모, 기동·사격 `(+1)` 동시 소멸은 기존과 동일). 버프 받은 일반 전차는 기존대로 2회.
* **같은 전차에게만 연속 사격 (v22):** 경전차의 2번째·3번째 사격은 직전에 사격한 전차(`unit.lastTargetId`)에게만 가능하다. 그 전차가 격파되었거나 사선·사거리 밖이면 추가 사격 불가. `getRawAttackTargets(unit)`(사격 가능 여부 검사 없이 대상 계산)이 이 필터를 적용하고 `getValidAttackTargets`/`canUnitAttack`이 사용한다. `lastTargetId`는 턴 시작 시 초기화.
* **연속 사격 버튼 (v22):** 경전차의 사격 판정(관통 판정 또는 구축전차 회피 판정) 결과가 나온 뒤, 목표가 살아 있고 사격 기회가 남아 있으면(`canChainShot`) `결과 확인` 대신 **`🔫 연속 사격`** 버튼이 표시된다. 누르면 이번 사격 결과(피해·통계)를 반영하고 같은 모달에서 **같은 목표에 대한 다음 판정 주사위를 바로 굴린다**(`continueChainShot`; 구축전차면 회피 주사위부터). 중간 사격에서는 안내 모달·승패 판정·비상 회피 제안을 하지 않으며, 마지막 사격(또는 목표 격파 시)은 `결과 확인`으로 마무리한다. **첫 사격에서 목표가 격파되면 `결과 확인`으로 넘어가며 연속 사격 기회는 사라진다.** 독일 버프를 받은 경전차는 최대 3연속. 일반 전차의 독일 보너스 2번째 사격은 기존처럼 `결과 확인` 후 다시 조준한다. 비상 회피 기동은 연속 사격이 모두 끝난 뒤 제안된다.
* 사격 로직: `canUnitAttack` / `consumeAttackPointForUnit`이 `attacksUsedThisTurn`(k)과 기본 횟수(base)로 판정 — k=0 포인트 소모 사격, 0<k<base 무료 고유 사격, k=base 독일 보너스 사격.

### 2.3-1b 구축전차 회피 판정 (v22 신규)
* 구축전차가 사격 **대상**이 되면(조준 후 구축전차 클릭, 소유자 무관) 관통 판정 전에 **회피 판정 주사위(1d6)** 모달이 먼저 뜬다(`openTdDodgeModal` → `rollTdDodgeDice`, `pendingDice.mode = 'TD_DODGE'`).
* **5 또는 6:** 사격이 자동으로 빗나간다. `[결과 확인]` 후 사격 1회가 소모되고 피해 없이 종료되며(`finalizeMiss`), `💨 사격 빗나감` 안내 모달이 표시된다. 통계에는 사격 시도만 +1(명중 아님, 도탄 방어로 집계하지 않음).
* **1~4:** `[관통 판정으로]` 버튼으로 기존 관통 판정 주사위(`startPenetrationRoll`)로 이어지며 피해량이 결정된다.
* 빗나감도 경전차 사격 횟수·같은 대상 연속 사격(`lastTargetId`) 규칙에 포함되며, 경전차가 쐈다면 이후 비상 회피 기동이 제안된다(`afterShot`).

### 2.3-2 경전차 비상 회피 기동 (v21 신규, v22 보완)
* 경전차는 **사격을 마친 직후** 상하좌우 최단 경로 **2칸 이내의 빈 칸**으로 비상 회피 이동을 할 수 있다(`getEvasionCells(unit)`, `startEvasion(unit)`).
* **턴당 1회만** 사용 가능(`unit.evadedThisTurn`). 건너뛴 경우는 사용한 것으로 치지 않아 다음 사격 후 다시 제안된다. 2회 사격 중 어느 사격 뒤에 쓸지 선택할 수 있다.
* **기동 포인트를 소모하지 않으며** 전차당 기동 1회 제한(`movesUsedThisTurn`)에도 포함되지 않는다. 이동 방향에 맞춰 자동 선회한다(2.4절 "차체 방향 및 선회" 참조).
* 사격 결과 처리(`finalizeAttack`) 직후 승패가 갈리지 않았을 때 발동하며, 이동 가능 칸은 파란 점 타일로 표시된다. 이 단계에서는 조작 패널이 지휘전차 발동 때와 같은 메시지 박스 + `건너뛰기` 버튼으로 바뀌고(`battle.evasionUnitId`), 이동 칸 클릭 또는 건너뛰기로만 진행된다. 갈 수 있는 칸이 없으면 자동으로 생략된다. 턴 종료·새 턴 시작 시 초기화된다.

* **비상 선회 (v26 신규):** 경전차가 비상 회피(비상 후퇴) 이동을 **마친 직후** 차체 선회창이 **자동으로 열린다**(`openHullDirModal(true)`, `battle.evasionRotateUnitId`). 원하는 방향을 고르면 **기동 포인트 소모 없이** 선회하고(`confirmHullRotate`의 `freeRotate`), `선회하지 않음` 버튼으로 닫으면 선회 없이 넘어간다(`closeHullDirModal`이 로그 기록). 비상 회피와 마찬가지로 **턴당 1회**이며 비상 회피가 없으면 발생하지 않는다. 비상 선회창은 일반 선회창 UI를 재사용하되 안내 문구와 취소 버튼 문구가 달라진다.

### 2.4 턴 진행, 기동, 사선 및 전투 판정
1. **기본 행동 포인트 (v26 개편):** 턴당 **기동 포인트(`remMove`) = 12**, 사격 포인트(`remAttack`) = 2.
   * **이동 코스트(`MOVE_COST`, `getMoveCost(unit)`):** 한 번 이동할 때 소모하는 기동 포인트 — 중전차 6 / 중형전차 4 / 구축전차 3 / 경전차 3. 남은 기동 포인트가 코스트보다 적으면 그 전차는 이동할 수 없다(`canUnitMove`). 차체 선회는 병과와 무관하게 **기동 포인트 1**이며 이동 전·후 언제든 가능(`canUnitRotateBasic`, `canRotateHullNow`). 경전차 비상 회피는 포인트 소모 없음(기존과 동일).
   * **이동 횟수 제한 없음:** 기동 포인트가 남아 있으면 한 전차가 여러 번 이동·선회할 수 있고, 여러 전차가 자유롭게 나눠 쓸 수 있다(예: 경전차 1대가 4번, 또는 3대가 각 1번). `movesUsedThisTurn`은 기록용으로만 남고 판정에 쓰지 않으며, `postMoveRotateAvailable`은 폐지됐다.
   * **HUD 표기(v26):** 행동 영역에는 `기동 포인트`·`사격 포인트` 값만 표시한다(옆 괄호 설명 문구 삭제). 규칙 설명은 추후 튜토리얼/게임 방식 설명 옵션에서 다룬다(아래 5-0).
   * **사격은 기존대로** 사격 포인트 2 → 팀 전체에서 최대 두 대(묶음)까지.
   * 이동 상세 표시: 전투 로그에 `기동 -N`, 상세 카드에 `이동 코스트 N` 표시(v27에서 `차체 방향` 칸을 없애고 `이동 코스트` 칸만 남김).
2. **차체 방향 및 선회:**
   * **자동 선회 (v22 부활):** 이동하면 차체가 진행 방향으로 자동 선회한다(추가 포인트 소모 없음). 최종 `hullDir`은 마지막 구간의 진행 방향. 예) 오른쪽 이동 → 우측 정면, ㄱ자 이동(위 1칸 → 오른쪽) → 위로 1칸 전진 → 제자리 선회 → 오른쪽 이동.
   * **선회 (v26 개정):** 수동 선회(`차체 선회(-1)`)는 **기동 포인트 1**을 소모하며 이동 전·후 횟수 제한 없이 가능하다(`canRotateHullNow` = `canUnitRotateBasic`). 기존의 '이동 후 선회 1회'(`postMoveRotateAvailable`)는 폐지되었다. 경전차 비상 회피 직후의 **비상 선회**는 별도로 무료(아래 2.3-2).
   * **선회 모션 (v22):** 이동 시작 전(첫 구간 방향이 현재와 다르면)과 꺾임 지점마다 제자리 회전 모션이 재생된다(90° 약 0.22초, 180° 약 0.34초). 차체 정면 표시(노란 변)는 `.turn-edge` 오버레이로 대체되어 회전하고, 병과 마크(`.mark-rot`)도 함께 회전한다. 수동 `차체 선회`도 같은 제자리 회전 모션을 쓴다(`animateHullTurn`).
   * **이동 경로 직접 그리기 (v23 신규):** 기물을 선택하면 기존처럼 이동 가능 범위 타일(파란 점)이 표시된다. 이때 **기물 바로 옆 빈 칸(상·하·좌·우, 앞·옆·뒤 모두 가능) 또는 기물 자신에서 드래그를 시작**해 칸을 이어 경로를 그리고 손(마우스)을 떼면 **그린 경로 그대로** 이동한다(`pathDraw`, `getDrawContext`, `onPathPointer*`). 마지막 구간의 진행 방향이 최종 차체 방향이 되므로 `좌→상`과 `상→좌`의 결과 방향이 다르다. 규칙: 상하좌우로 인접한 빈 칸만 이어 붙이며 대각선 건너뛰기는 무시, 이미 지난 칸(직전 칸 포함)으로 돌아오면 그 칸까지 되감기. 그리는 동안 경로 칸에 단계 번호가 표시되고(마지막 칸은 방향 화살표 포함, `.path-cell`) 기동 가능 거리를 넘는 칸은 붉게(`.path-over`) 표시된다. **기동 가능 거리(`unit.mov`, 시너지 반영)를 초과해 그리고 손을 떼면 이동하지 않고 `🚫 기동 거리 초과` 안내 모달**을 띄운다. 비상 회피 기동은 최대 2칸. 시작 가능 칸(`.draw-start`)에만 `touch-action: none`을 적용해 그 밖에서는 화면 스크롤이 막히지 않는다. 드래그 없이 기물만 눌렀다 떼면 기존 클릭(선택/해제)으로 처리하고, **도착 지점만 탭해서 이동하던 기존 방식은 폐지**했다(이동 가능 타일을 탭해도 이동·선택 해제 없이 무시하며, 비상 회피 기동도 동일). 단, 기물 바로 옆 칸을 탭하면 그 칸에서 시작한 1칸짜리 경로로 이동한다. `getMovePath`(자동 최단 경로)는 현재 직접 그린 경로가 없을 때의 폴백으로만 남아 있다. 경로 이동 직후 발생하는 click은 캡처 단계에서 차단한다.
   * **병과 마크 방향:** 전장 기물의 마크는 `rotate(차체각도 − 180°)`로 표시된다(S 기준 0°). 구축전차 역삼각형은 차체 정면을 향하므로 1P(N)는 △, 2P(S)는 ▽로 보인다.
   * 수동 선회: `차체 선회(-1)` 버튼 클릭 시 `openHullDirModal()`로 십자 방향 패드 모달(`#hullDirModal`)이 열리며, 상·하·좌·우 중 원하는 방향으로 한 번에 전환 가능(기동 포인트 1 소모, `closeHullDirModal()` 취소 시 포인트 소모 없음).
3. **사격 및 사선(Line of Sight) 차단:**
   * 포탑 보유 전차(`hasTurret: true`: 경전·중형·중전)는 차체 방향과 무관하게 상하좌우 4방향 사거리 내 적을 조준 가능.
   * 구축전차(`hasTurret: false`)는 차체 정면(`hullDir`) 직선상 적만 조준 가능.
   * 사격 전차와 목표 사이에 아군 또는 적군 전차가 있으면 그 뒤쪽 적은 사거리 내라도 사격 불가(각 방향에서 가장 먼저 만나는 기물이 적군일 때만 조준 가능).
   * **사격 범위 표시 (v20 신규):** `사격 조준` 모드가 켜지면 선택한 전차의 사격 가능 거리를 **십자 형태의 붉은 반투명 타일**(`.cell.attack-range::after`, 지휘전차 초록 범위 타일과 같은 오버레이 방식)로 표시한다. 포탑 전차는 4방향, 구축전차는 차체 정면 한 방향만. 사선이 막히므로 적 전차 칸까지만 포함하고 아군 전차 칸부터는 제외한다(`getAttackRangeCells(unit)`). 사격 가능 대상 칸의 빨간 점선 테두리는 제거했으며 같은 반투명 타일만 남는다(`.cell.attack-valid`는 커서 스타일만 유지).
4. **피해 계산 및 주사위 판정:**
   * **v20 변경:** 관통력이 장갑 이상이어도 **항상 주사위 모달(`#diceModal`)을 거친다.** 확정 피해(주사위 없는 고정 피해)는 폐지.
   * **`피해량 = 관통력 + 주사위값(1~6) + 1 - 장갑수치`**. 결과가 `1` 이상이면 해당 수치만큼 HP 차감, `0` 이하면 **도탄(피해 0)**. 관통력이 장갑보다 충분히 높으면 주사위 눈과 무관하게 항상 관통하며 한 번에 격파될 수도 있다. 주사위 모달에는 관통력·장갑 비교(`>`/`=`/`<`), 관통 성공 조건, 예상 피해 범위(주사위 1~6일 때)가 표시된다.
5. **승리 조건:** 상대 지휘전차(`👑`) 격파 또는 상대 전차 전멸 시 즉시 승리. 최대 `25`턴 종료 시 지휘전차 잔여 HP → 잔존 전차 수 순으로 판정.

5. **모달 배경 터치 차단 (v22):** 모달(`.modal-overlay`)이 하나라도 열려 있으면 `main`과 `#screen-intro`에 `inert`를 걸고 `body.modal-open`으로 스크롤을 잠근다(`setupModalLock()`이 모달 `style` 변화를 `MutationObserver`로 감지). 오버레이에는 `touch-action: none`, `overscroll-behavior: contain` 적용. 모든 모달(전투 포기·차체 선회·주사위·안내·결과)에 공통 적용.
6. **안내 모달 (v18 신규, `#infoModal`):** 브라우저 기본 `alert`는 전부 제거되고 화면 중앙 모달로 대체됨.
   * 전차 HP 0 시 `🔥 전차 파괴` 모달: `{전차명}이/가 파괴되었습니다` (괄호 없이 이름만, 조사는 `josaIGa()`가 받침 유무로 자동 선택).
   * 편성 화면 경고(7대 초과, 지휘전차 미지정, 배치 기물 없음 등)도 동일 모달 사용.
   * 미국 지휘전차 힐 단계에서 **이미 내구도가 가득 찬 아군 전차**를 클릭하면 `🔧 수리 불필요` 모달("내구도가 충분합니다")이 뜨고, 모달을 닫으면 능력 선택 단계가 그대로 유지된다(다른 전차 선택 또는 건너뛰기 가능).
   * 모달은 **큐(`uiQueue`)** 로 순차 표시: 전차 파괴 → 결과 모달 순(v20부터 `확정 피해` 모달은 없음).
6. **기물 이동 애니메이션 (v18 신규):**
   * `executeMove()`가 `getMovePath()`로 꺾임 최소 최단 경로(ㄱ/ㄴ자 포함)를 구한 뒤 `animateUnitAlongPath()`가 `requestAnimationFrame`으로 경로를 따라 부드럽게 이동시킨다(칸당 약 180ms). **v19:** 경로를 직선 구간(run)으로 나눠, 꺾이는 칸에서 구간을 끊고 약 120ms 정지한 뒤 다음 구간을 진행한다(곡선 없이 직각으로 꺾임). 구간마다 시작·끝 25%에서만 가·감속하고 중간은 등속이다(구간 시간 = 180ms × 칸 수 + 120ms). 기물 이동 transform에는 `translate`만 사용하며 `scale`을 넣지 않는다.
   * 이동 중(`battle.animating = true`)에는 칸 클릭, 사격 조준, 차체 선회, 전투 포기, 턴 종료, 건너뛰기 버튼이 모두 비활성화되며 종료 시 자동 복구된다. 기동 포인트는 이동 시작 시점에 차감, 기물 좌표(`unit.r/c`)는 애니메이션 종료 시 확정.

### 2.4-1 소련 국가룰: 이동 주사위 (v28 신규)
* 소련 전차(`unit.nation === '소련'`)가 **일반 이동**을 할 때마다 이동 주사위(1d6)를 굴린다(`executeMove` → `openSovietMoveDice` → `rollSovietMoveDice`, `pendingDice.mode = 'SOV_MOVE'`). 경로 확정 후, 이동 시작 전에 굴린다.
  * **3 이상:** 패널티 없이 이동(기동 포인트만 소모).
  * **2 이하:** 내구도 -1과 기동 포인트를 소모하고 이동하거나(선택), `이동 포기`. 내구도가 1이면 패널티 이동 선택 불가(포기만 가능 — 이동으로 전차가 파괴되는 일은 없음). 내구도 감소는 통계 `dmgTaken`에 +1 기록.
  * 같은 전차가 같은 턴에 다시 이동하면 **매번 다시 굴린다**.
* **주사위 면제:** ① 경로에 **아군 진영 방향 구간**이 하나라도 있으면(1P는 아래=행 증가, 2P는 위=행 감소, `pathHasHomewardStep`; 꺾어 이동해도 동일) 굴리지 않고 기동 포인트만 소모. ② **차체 선회**(기동 1)는 주사위 없음. ③ **경전차 비상 회피**(소련 BT-7 포함)는 일반 이동이 아니므로 주사위 없음(기획 확인 필요).
* **주사위 실패 상태 (`unit.sovFailed`):** 2 이하가 나오면 그 전차는 이번 턴 '주사위 실패' 상태가 된다. `이동 포기`를 골라도 이 상태는 유지되어, **같은 전차가 다시 전진(주사위가 필요한 이동)하려 하면 주사위를 다시 굴리지 않고 `내구도 -1과 기동 포인트를 감수하고 이동하시겠습니까?` 안내**(`openSovietRetryPrompt`)가 뜬다(`이동 포기` 가능). **아군 진영 방향으로 후퇴한 뒤 다시 전진해도 동일**하게 안내가 뜬다(후퇴는 주사위 없이 가능하며 상태를 해제하지 않음). 내구도 -1 이동을 실제로 수행하면 상태가 해제되어 그다음 이동은 다시 주사위를 굴린다. 턴 시작 시 초기화. 버튼 구성은 `showSovietPenaltyButtons`.
* 구현: 기존 `executeMove` 본문은 `executeMoveNow(unit, r, c, isEvasion, path, logNote)`로 이름을 바꾸고, `executeMove`는 주사위 필요 여부를 판정하는 진입점이 되었다. 이동 로그에 `🎲N 패널티 없음` / `🎲N 내구도 -1` 표시.

### 2.5 국가별 지휘전차 특수능력 (턴 시작 시 자동 발동)
* **발동 UI 흐름 (`updateActionAreaUI`):**
  * 턴 시작 시 지휘전차 특수능력이 활성화되면 조작 패널(`.action-bar`) 상단 영역에 **지휘전차** 메시지 박스(`.cmd-ability-box`) + `건너뛰기` **버튼**이 표시되고 일반 기동·사격 UI(`.normal-action-controls`)는 숨겨진다.
  * 능력을 사용하거나 `건너뛰기`를 누르면 즉시 **기동 포인트, 사격 포인트, `사격 조준`, `차체 선회(-1)`** UI로 전환된다.
* **범위 타일 하이라이트 (`.cell.ability-range::after`):**
  * 기물(`.unit`, `z-index: 2`)보다 위(`z-index: 5`)에 덮이는 **반투명 초록색 타일**로 표시된다.
* **🇩🇪 독일 지휘전차 (`GER_BUFF` — `(+1)` 보너스 포인트 시스템):** *(v26: 기동 포인트가 12·이동 코스트제로 바뀌어, 버프 전차의 보너스 이동은 포인트를 쓰지 않는다. 기본 포인트가 코스트보다 적을 때 한 번 보너스(무료)로 이동·선회할 수 있다(이동 횟수 제한 폐지로 '두 번째 행동' 개념은 이동에서 사라짐). 경전차는 사격 2연속 ×2, 아래 2.3-1 참조.)*
  * 지휘전차 주변 3칸(대각선 포함 체비쇼프 거리 `<= 3`, 자신 제외) 전체 타일이 반투명 초록색으로 표시된다.
  * 초록색 타일 위의 아군 전차를 클릭하면 해당 전차에 버프(`⚡`)가 부여되고 `battle.germanBonusActive = true`가 되어 `기동 포인트: 2(+1)`, `사격 포인트: 2(+1)`로 표시된다.
  * **(+1) 보너스는 버프를 받은 전차 전용 포인트다 (v19 수정).** 기본 포인트(`remMove`/`remAttack`)가 0이어도 `(+1)`이 남아 있다면 오직 버프 전차(`battle.buffedUnitId`)만 이를 사용해 행동할 수 있고, 다른 전차(같은 이름의 전차 포함)는 기본 포인트가 있고 이번 턴 해당 행동을 하지 않았을 때만 행동할 수 있다. 판정은 `isBonusUnit(unit)`로 한다.
  * 버프를 받은 전차가 1번 이동하거나 사격할 때까지는 `(+1)`이 유지되며, 같은 전차가 연속으로 2번째 이동 또는 2번째 사격을 수행하는 순간 `(+1)` 보너스가 소모되어 양쪽 `(+1)`이 동시에 사라진다.
  * 기본 포인트(`remMove`, `remAttack`)는 별도로 유지되므로, 버프 전차가 2회 행동한 뒤에도 다른 전차들은 남은 기본 포인트 내에서 각각 이동 및 사격할 수 있다.
* **🇷🇺 소련 (v25 변경):** 지휘전차 특수능력이 **없다**. 기존 T-34 소환(`USSR_SUMMON`, `summonSovietT34`, `sovietSpawnState`, `getSovietBackRowEmptyCells`)은 모두 제거되었다. 대신 최대 10대(중전 3·중형 3·구축 2·경전 2)를 편성할 수 있다. **소환 T-34가 더 이상 존재하지 않으므로 소환 T-34 일러스트(`T-34.png`)도 없다.** v27부터 이 문구는 지휘전차 능력 목록이 아니라 **국가룰** 박스에 표시된다.
* **🇺🇸 미국 지휘전차 (`USA_HEAL`):**
  * 반경 2칸(대각선 포함 체비쇼프 거리 `<= 2`) 전체 타일이 반투명 초록색으로 표시된다.
  * 범위 내 아군 전차를 클릭하면 `D3` 주사위(`1, 1, 2, 2, 3, 3`)를 굴려 나온 수치만큼 내구도를 회복한다.

## 3. 전역 상수, 변수 및 함수 명세 (`armor_chess_1946-v29.html`)

### 3.1 상수 및 마스터 데이터
* `CLASS_STATS`: 병과별 기본 능력치(`hp`, `mov`, `rng`, `pen`, `armF`, `armS`, `armR`, `hasTurret`).
* `TANK_IMG_DIR`: 전차 일러스트 폴더 경로(`'assets/Tank Images/'`, v18).
* `TANK_DB`: 대표 전차 12종 배열 (`id`, `name`, `nation`, `type`, `illust`). `illust`는 이미지 파일 경로이며 12종 모두 연결됨.
  * 독일: `ger_pz2`('2호전차'), `ger_pantherD`('판터D'), `ger_tiger1`('티거I'), `ger_jpanther`('야크트판터')
  * 미국: `usa_stuart`('M5 스튜어트'), `usa_sherman`('M4 셔먼'), `usa_pershing`('M26 퍼싱'), `usa_hellcat`('M18 헬캣') — v27에서 표기명 변경(기존 '스튜어트', 'M4A3E8 셔먼', '퍼싱', '헬캣')
  * 소련: `ussr_bt7`('BT-7'), `ussr_t3485`('T-34/85'), `ussr_is2`('IS-2'), `ussr_su100`('SU-100')
* `COMMANDER_ABILITY_INFO`: 국가별 지휘전차 특수능력 설명 맵(소련은 '능력 없음' 문구).
* `NATION_ROSTER` (v25): 국가별 병과 최대 편성 대수. `CLASS_ORDER`: 카드 표시 순서 `['중전차','중형전차','구축전차','경전차']`.
* `SYNERGY_LIST` (v21): 시너지 4종의 표시 문구와 활성 키(`heavy`/`med`/`td`/`nation`). `calculateSynergies()`가 반환하는 `active`와 대응한다. 반환값의 `armHeavy`는 `hpHeavy`로 변경됨.
* `DIR_ORDER` / `DIR_LABEL`: `['N', 'E', 'S', 'W']` 및 `{ N: '상', E: '우', S: '하', W: '좌' }`.
* `DICE_FACES`: `['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']`.
* `DEFAULT_DEPLOY_SLOTS`: 최하단 2줄(`r: 8, 9`) 기본 배치 좌표 배열.

### 3.2 전역 상태 변수
* `playerState`:
  * `nation`: `'독일' | '미국' | '소련'` (v25, 현재 편성 중인 플레이어의 국가. `filterNation`은 폐지)
  * `deployedUnits`: `Array<{ uid: string, tankId: string, r: number, c: number }>` (최대 7대)
  * `commanderUid`: `string | null`
  * `selectedDeployUid`: `string | null`
  * `commanderAssignMode`: `boolean`
* `deployUidCounter`: 편성 기물 고유 ID 생성용 숫자 카운터.
* `battle`:
  * `turn`: 현재 라운드 번호(`1` ~ `maxTurns: 25`)
  * `playerTurnCount`: `{ 1: number, 2: number }` (각 진영별 누적 턴 수)
  * `maxTurns`: `25`
  * `currentPlayer`: `1 | 2`
  * `remMove`: 잔여 기본 기동 포인트(v26: 기본 `12`)
  * `remAttack`: 잔여 기본 사격 포인트(기본 `2`)
  * `selectedUnitId`: 선택된 전장 유닛 ID(`string | null`)
  * `attackMode`: 사격 조준 모드 활성 여부(`boolean`)
  * `units`: 전장 유닛 배열
  * `gameOver`: 전투 종료 여부(`boolean`)
  * `pendingDice`: 주사위 판정 모달 대기 상태(`null | Object`)
  * `abilityPhase`: 턴 시작 지휘관 특수능력 단계(`null | 'GER_BUFF' | 'USA_HEAL'`)
  * `buffedUnitId`: 독일 버프를 받은 전차 ID(`string | null`)
  * `germanBonusActive`: 독일 `(+1)` 보너스 포인트 활성 여부(`boolean`)
  * `animating`: 이동 애니메이션 진행 중 여부(`boolean`, v18)
  * `evasionUnitId`: 비상 회피 기동 대기 중인 경전차 ID(`string | null`, v21)
  * `evasionRotateUnitId`: 비상 선회 선택 대기 중인 경전차 ID(`string | null`, v26)
  * `stats`: `{ [unitId]: { id, owner, name, nation, type, illust, isCommander, dmgDealt, shots, hits, kills, bounces, dmgTaken } }` (v18, 전투 시작 시 `registerUnitStats`로 전 기물 등록)
  * `result`: `{ title, plain } | null` 전투 결과(통계 화면 상단 표시용, v18)
* **모달 큐 전역 (v18):** `uiQueue`(배열), `uiBusy`(boolean)

### 3.3 주요 함수 목록
* **화면 및 시너지:** `showScreen(screenId)`, `startGameFromIntro()`, `openAbortModal()`, `closeAbortModal()`, `confirmAbortBattle()`, `calculateSynergies(deckTemplates)`.
* **편성 및 배치:** `addTankToDeploy(tankId)`, `toggleCommanderAssignMode()`, `removeSelectedDeployUnit()`, `clearAllDeployments()`, `updateDeploySummary()`, `renderDeployBoard()`, `onDeployCellClick(r, c, occupant)`, `setDeckNation(nation)`, `countDeployedOfType(type)`, `nationMaxUnits(nation)`, `renderGarage()`, `applyDeckToBattle()`.
* **전투 초기화 및 지휘관 능력:** `initBattle()`, `startPlayerTurn(player)`, `getGermanRangeCells(cmd)`, `getUsaRangeCells(cmd)`, `skipCommanderAbility()`, `updateActionAreaUI()`, .
* **기동·선회·사격 판정:** `getTotalAvailableMovePoints()`, `getTotalAvailableAttackPoints()`, `canUnitMoveOrRotateHull(unit)`, `canUnitAttack(unit)`, `getUnitAt(r, c)`, `getValidMoveCells(unit)`, `getValidAttackTargets(unit)`, `getHitAspect(attacker, target)`, `consumeMovePointForUnit(unit)`, `consumeAttackPointForUnit(unit)`, `executeMove(unit, r, c)`.
* **모달 및 주사위:** `openHullDirModal()`, `closeHullDirModal()`, `confirmHullRotate(newDir)`, `openUsaHealDiceModal(targetUnit)`, `initiateAttack(attacker, target)`, `rollBattleDice()`, `finalizeAttack(attacker, target, aspect, finalDmg, detailLog)` (v18: 통계 기록·확정 피해/파괴 모달 큐잉).
* **v25 신규:** `deployDrag`, `deployCellFromPoint(x,y)`, `resetDeployDrag()`, `blockDeployClickBriefly()`, `onDeployPointerMove/Up/Cancel`, `setupDeployDrag()`. `onDeployCellClick`은 선택 토글만 수행(위치 이동 제거).
* **v23 신규:** `deployRowsFor(p)`, `defaultSlotsFor(p)`, `commitCurrentDeck()`, `switchEditingPlayer(p)`, `updateDeployOwnerUI()`, `saveDeployLayout()`, `openOnlineNotice()`, `loadSavedDecks()`, `getDrawContext()`, `boardCellFromEvent(e)`, `updatePathVisual()`, `onPathPointerMove/Up/Cancel`, `setupPathDrawing()`. `executeMove(unit, r, c, isEvasion, pathOverride)`는 직접 그린 경로를 받을 수 있다. `playerState`에 `editingPlayer`, `decks` 추가. `initBattle()`은 양쪽 덱으로 기물 생성.
* **v22 신규:** `HULL_ANGLE`, `turnDelta(from,to)`, `stepDir(a,b)`, `getBaseShots(unit)`, `prepareTurnVisual(el,dir)`, `animateHullTurn(unit,from,to,onDone)`, `turnDuration`, `easeInOut`. `animateUnitAlongPath(path, onDone, startDir)`는 `startDir`가 주어지면 제자리 선회 위상을 포함한다. `executeMove`는 최종 방향 `finalDir`을 계산해 애니메이션 종료 시 `unit.hullDir`에 반영한다.
* **v22 추가:** `canChainShot`, `continueChainShot`, `getRawAttackTargets`, `openTdDodgeModal`, `rollTdDodgeDice`, `finalizeMiss`, `afterShot`, `startPenetrationRoll`(기존 `initiateAttack` 본문), `canRotateHullNow`, `setupModalLock`. 유닛 필드 `lastTargetId`, `postMoveRotateAvailable` 추가. `finalizeAttack`/`finalizeMiss`는 `chain` 인자를 받는다.
* **v27 신규/변경:** `NATION_RULE_INFO`, `emptyDeck()`, `loadDeckIntoEditor(deck)`, `switchFormation(i)`, `formationStorageKey(p)`, `sanitizeSavedDeck(data, p)`. 변경: `commitCurrentDeck`(편대 슬롯 반영), `switchEditingPlayer`, `saveDeployLayout`(편대 배열 저장), `loadSavedDecks`(편대 3개 로드·구 저장 이전), `openHullDirModal`(3줄 문구). `playerState`에 `formations`, `formationIdx` 추가.
* **v26 신규/변경:** `MOVE_COST`, `getMoveCost(unit)`, `getBurstSize(unit)`, `canUnitMove(unit)`, `canUnitRotateBasic(unit)`, `canExtendBurst`, `configureShotButtons`, `forfeitBurstRemainder`. `consumeMovePointForUnit(unit, cost = 1)`. 삭제: `canUnitMoveOrRotateHull`, `getBaseShots`.
* **v21 신규:** `toggleAcc(id)`, `getEvasionCells(unit)`, `startEvasion(unit)`. `executeMove(unit, r, c, isEvasion=false)`는 회피일 때 기동 포인트를 소모하지 않는다. `skipCommanderAbility()`는 회피 대기 중이면 회피 건너뛰기로 동작한다. `updateDeploySummary()`는 드롭다운 목록을 렌더링한다.
* **v20 신규:** `getAttackRangeCells(unit)`(사격 범위 십자 칸 목록, `renderBoard()`가 `attack-range` 클래스 부여). `initiateAttack()`은 항상 주사위 모달을 연다(확정 피해 분기 삭제). `finalizeAttack()`의 `isConfirmed` 인자와 `확정 피해` 모달 삭제.
* **v19 신규:** `isBonusUnit(unit)`(독일 보너스 사용 가능 전차 판정), `setupIntroReveal()`(인트로 이미지 로드 후 표시), `showScreen()` 페이드 전환(`screenSwitchToken`). `getTotalAvailableMovePoints()` / `getTotalAvailableAttackPoints()`는 HUD 합계 용도로만 남아 있고 행동 가능 판정에는 쓰지 않는다.
* **모달·통계·애니메이션 (v18 신규):** `enqueueModal(item)`, `pumpModalQueue()`, `showInfoModal(title, html)`, `showResultModal(title, html)`, `closeInfoModal()`, `resetModalQueue()`, `endGameToStats()`, `rematchBattle()`, `confirmStats()`, `hasBatchim(word)`, `josaIGa(name)`, `setActionLock(locked)`, `registerUnitStats(unit)`, `renderStats()`, `getMovePath(unit, tr, tc)`, `animateUnitAlongPath(path, onDone)`, `illustImgHtml(u, mode, markSize, style)`, `illustFallback(img)`.
* **턴·승패·UI 갱신:** `toggleAttackMode()`, `endTurn()`, `checkVictory()`, `judgeTurnLimit()`, `updateHud()`, `updateDetailPanel()`, `addLog(msg)`, `getClassMarkSvg(type, sizePx)`.

## 4. 해결된 주요 버그 및 UI 이슈 이력 (Troubleshooting Log)

1. **파일 다운로드 명칭 불일치 문제 (v06~v07 해결)**
   * **원인:** 파일 저장 시 HTML `<title>` 태그 내용을 기준으로 파일명이 생성됨.
   * **해결:** `<title>`을 버전별 파일명(`armor_chess_1946-v25`)과 동일하게 동기화.
2. **기물 선회/이동 시 타 기물 행동 잠금 버그 (v09~v10 해결)**
   * **원인:** 초기에 한 기물이 행동하면 다른 기물의 행동을 잠그던 잔여 제약.
   * **해결:** 유닛별 `movesUsedThisTurn`/`attacksUsedThisTurn`와 `battle.remMove`/`battle.remAttack`을 분리 검증하도록 수정.
3. **이동 시 차체 방향 자동 회전 오류 (v11 해결, v22에서 요청에 따라 자동 선회를 의도된 기능으로 부활)**
   * **원인:** `executeMove` 내부에서 이동 방향으로 `hullDir`을 변경함.
   * **해결:** 이동 시 차체 방향을 유지하고 `confirmHullRotate`를 통해서만 선회하도록 수정.
4. **지휘전차 메시지 해제 시 조작 버튼 박스 영역 이탈 버그 (v17 해결)**
   * **원인:** `.action-top-area` 높이가 고정되지 않아 지휘전차 메시지가 사라지고 버튼이 나타날 때 컨테이너 영역을 벗어남.
   * **해결:** `.action-top-area` 높이를 `모바일 84px` / `PC 102px`로 고정하고 `.action-bar`에 `overflow: hidden` 적용.
5. **모바일 능력치 박스 높이 변동 및 차체 방향 하단 여백 부족 (v16~v17 해결)**
   * **원인:** 모바일에서 전차 선택 전/후 능력치 칸 높이가 달라지고, `차체 방향` 칸 아래 여백이 부족함.
   * **해결:** 능력치 및 차체 방향 박스 높이를 고정(`모바일 41px` / `PC 34px`), 열 비율을 `0.76fr 1.24fr`로 조정, 상세 카드 하단 여백 확보 및 일러스트·능력치 간격 축소.

6. **이동 중 기물이 뒤쪽 칸에 가려질 가능성 대응 (v18)**
   * **원인:** 이동 중인 기물(출발 칸 안의 `.unit`)이 DOM상 뒤쪽 칸의 배경 아래로 가려질 수 있음.
   * **해결:** 이동 중 출발 칸에 `z-index: 30`을 부여하고 `.unit.moving`에 `z-index: 30`과 그림자를 줌. 이동 거리는 칸의 화면 배율(`getBoundingClientRect` / `offsetWidth`)로 보정. **정정(v19):** v18 작성 당시 "전역 `* { transform: scale(0.98) }` 규칙이 있다"고 기록했으나 사실이 아니다. `scale(0.98)`은 `.intro-start-btn:active`, `.tank-card:active` 눌림 효과와 주사위 흔들림 키프레임에만 쓰이며 전역 규칙은 없다.

7. **독일 (+1) 보너스를 버프 받지 않은 전차가 사용하던 버그 (v19 해결)**
   * **원인:** `getTotalAvailableMovePoints()`가 `(+1)`을 전체 공용 포인트로 합산했고, 기본 포인트가 0이어도 보너스가 남아 있으면 버프 받지 않은 전차가 행동 가능 판정을 통과함(같은 이름의 전차에서 발견됐으나 이름과는 무관하며 전차 ID 기준 버프 부여 자체는 정상).
   * **해결:** `canUnitMoveOrRotateHull` / `canUnitAttack`을 `isBonusUnit` 기준으로 재작성, 보너스 소모 로직(`consumeMovePointForUnit` / `consumeAttackPointForUnit`)도 동일 기준으로 수정.
8. **이동 중 꺾는 지점에서 속도가 급격히 빨라져 보이던 문제 (v19 해결)**
   * **원인:** 경로 전체에 easeInOutSine을 적용해 경로 중간 부근에서 최고 속도(평균의 약 1.57배)가 나왔고, 직각 꺾임이 바로 그 구간과 겹쳐 가속처럼 보임.
   * **해결:** 처음에는 코너를 곡선으로 깎아 개선했으나, 최종적으로 요청에 따라 직선 구간 + 꺾임 지점 짧은 정지 방식으로 변경(v19). 구간별 사다리꼴 속도 프로파일로 최고 속도가 평균의 약 1.3배 이내.
9. **타이틀 이미지 로드 전 버튼이 먼저 보이던 문제 (v19 해결)**
   * **해결:** 버튼·일러스트를 기본 투명 상태로 두고 이미지 `load`/`decode` 완료 후 `.intro-ready`로 페이드인.

10. **애니메이션 끝에서 크기가 툭 튀며 끊기는 문제 (v19 해결)**
   * **원인:** 인트로 버튼(`introBtnIn`)과 화면 전환(`screenIn`) 키프레임 끝값을 `scale(0.98)`로 적었으나 평상시 transform은 `none`(= scale 1)이라, 애니메이션이 끝나는 순간 98% → 100%로 점프함. 이동 기물 inline transform의 `scale(0.98)`도 같은 원인으로 제거.
   * **해결:** 모든 애니메이션 끝값을 평상시 값과 동일하게(`translateY(0)` / `transform: none` 상당) 수정. **규칙:** 키프레임의 `to` 값은 반드시 해당 요소의 평상시 CSS 값과 같게 쓴다.
11. **미국 지휘전차 힐: 같은 이름 전차 중복 회복 여부 점검 (v19, 이상 없음)**
   * 회복 대상은 클릭한 칸의 전차 객체(`clickedUnit` → `pendingDice.target`) 한 대에만 적용된다. 셔먼 3대(이름 동일, 모두 HP 1)를 반경 안에 두고 한 대만 선택해 회복했을 때 해당 전차만 HP가 올라가고 나머지 둘은 변화 없음을 확인함.

## 5-0. 예정 기능: 튜토리얼 및 게임 방식 설명 옵션 (v26 기록, 미구현)
* **게임 방식 설명 옵션:** 설정/메뉴에서 언제든 열 수 있는 규칙 설명 화면. 화면 하단 행동 영역의 설명 문구를 걷어낸 대신, 아래 내용을 여기서 안내할 예정: 턴당 기동 포인트 12와 병과별 이동 코스트(중6/중형4/구축3/경3), 선회 기동 1, 사격 포인트 2(팀 전체 최대 두 대), 경전차 2연속 사격·비상 회피·비상 선회, 국가별 편성 한도, 지휘전차 능력(독일/미국)과 소련의 대량 편성, 승리 조건·25턴 판정, 관통/장갑 판정 공식.
* **튜토리얼:** 처음 접속 시 또는 옵션에서 선택해 진행하는 단계별 안내(편성 → 이동·선회 → 사격 → 경전차 연속 사격·비상 회피/선회 → 지휘전차 능력). 완료 여부는 localStorage에 저장하는 방안을 검토.
* 구현 시 규칙 수치(`MOVE_COST`, `NATION_ROSTER` 등)를 상수에서 읽어 문구를 생성하면 밸런스 수정 때 설명이 어긋나지 않는다.

## 5. 향후 확장 로드맵: 모바일 앱 패키징 및 웹·앱 동시 플레이 설계

* **모바일 앱 패키징:** 단일 HTML/CSS/JS 구조를 유지한 채 **Capacitor**로 Android(APK/AAB)·iOS(IPA) 래핑 배포.
* **웹·앱 동시 플레이 아키텍처:** WebSocket 또는 실시간 BaaS 기반 권위 있는 서버(Server-Authoritative)에서 턴 검증, 주사위 난수(`1d6`, `D3`) 확정, HP 차감 및 승패 판정을 수행해 웹·앱 클라이언트에 동일 상태를 동기화함.
* **상세 설계:** 방 코드 입장 방식의 구체 설계는 아래 5-1절 참조.
* **핵심 이벤트 프로토콜:** `ROOM_CREATE`, `ROOM_JOIN`, `MATCH_READY`, `ABILITY_SELECT`, `ABILITY_SKIP`, `UNIT_MOVE`, `UNIT_ROTATE`, `UNIT_ATTACK`, `DICE_ROLL_REQ`, `TURN_END`, `STATE_SYNC`.

## 5-1. 온라인 1대1 대전 설계: 방 코드 입장 방식 (v28 기록 — 서버·클라이언트 구현됨, 구현 현황은 6절 최신 이력 참조)

> 범위: **방 코드로 입장하는 친구 대전만** 먼저 만든다. 랜덤 매칭·랭킹·관전·채팅은 범위 밖. 랜덤 매칭은 나중에 "대기열이 두 명을 묶어 방 코드를 자동 발급"하는 형태로 같은 방 시스템에 얹는다. 목표: 서버 비용 0원(무료 플랜 한도 내), 주사위 조작 불가.

### A. 전체 구조
* **호스팅:** Cloudflare 한 곳. 게임 HTML은 정적 파일(Workers static assets, 무료·무제한), 서버는 **Worker 1개 + Durable Object(`Room`) 클래스 1개**. 방 하나 = Durable Object 인스턴스 하나(`getByName(방코드)`). 무료 플랜은 SQLite 저장소 방식의 Durable Object만 가능하므로 처음부터 SQLite 방식으로 만든다.
* **통신:** 클라이언트 ↔ `wss://<도메인>/ws/<방코드>` 웹소켓 1개. 서버 권위(Server-Authoritative): 클라이언트는 **행동 요청만** 보내고 서버가 규칙 검증·주사위·HP·승패를 확정한 뒤 결과를 양쪽에 전송.
* **무료 한도 절약 규칙:** ① 웹소켓 **Hibernation API** 사용(`ctx.acceptWebSocket`, 메시지 핸들러 방식) ② 생존 확인은 `setWebSocketAutoResponse`(자동 ping/pong)로 처리해 코드 실행·과금을 피함 ③ 서버→클라이언트는 전체 상태가 아니라 **이벤트(변화분)** 위주로 전송(재접속·불일치 때만 `STATE_SYNC` 전체 전송) ④ 방은 `alarm`으로 **종료/방치 후 자동 삭제**.

### B. 화면 흐름 (기존 화면에 추가)
`#screen-intro` → `[온라인 전투]` (현재 "미구현" 안내 모달을 대체) → **`#screen-online-lobby`**(신규) → **`#screen-online-room`**(신규, 대기실) → `#screen-deck`(온라인 모드) → `#screen-battle` → 결과 모달 → `#screen-stats`.
1. **로비:** `[방 만들기]`, 코드 입력칸 + `[입장]`, `[뒤로]`. 입력 오류(없는 방·가득 찬 방·버전 불일치)는 기존 안내 모달(`showInfoModal`)로 표시.
2. **대기실:** 큰 글씨 방 코드 + `[코드 복사]`(모바일은 공유 시트 가능하면 사용), 좌석 표시(1P 방장 / 2P 상대), 상대 입장 시 `편성하러 가기`. 방장이 나가면 방 폐쇄.
3. **편성(온라인 모드):** 자신의 좌석 하나만 편집(1P/2P 탭 숨김·고정, 편대 1~3 탭은 유지해 그중 하나를 선택). `전투 시작` 대신 **`준비 완료`** 버튼(누르면 편성 잠금, 다시 누르면 해제). **상대 편성은 비공개**이며 양쪽이 준비 완료되면 서버가 동시에 공개하며 전투 시작.
4. **전투:** 내 턴에만 조작 가능(상대 턴에는 입력 잠금 + `상대 턴` 표시). **2P는 화면을 180° 돌려서 본다**(아래 B-1절): 내 전차가 항상 화면 아래쪽, 정면이 위쪽이라 1P와 똑같은 모습으로 보인다. `전투 포기`는 `FORFEIT`(기권패)로 변경.
5. **종료:** 결과 모달의 `재경기`는 **양쪽이 모두 눌러야** 같은 편성으로 재시작, `게임 종료`는 통계 화면 후 로비로 복귀(방 폐쇄).

### B-1. 2P 화면 180° 회전 (온라인 모드 전용)
* **목적:** 양쪽 플레이어 모두 자기 전차를 **화면 아래쪽에서 위쪽(적)을 보고** 진행한다. 2P가 보는 화면은 1P가 보는 화면과 같은 모양이다. 서버·규칙·저장 데이터의 좌표는 **항상 기준 좌표(1P 하단 `r=8~9`, 2P 상단 `r=0~1`)** 그대로이며, 회전은 **클라이언트 화면 표시·입력 처리에서만** 한다(프로토콜 변경 없음).
* **변환:** `seat === 2`일 때 화면 좌표 `(vr, vc) = (9 - r, 9 - c)`, 역변환도 동일(`toView`, `toModel`). 방향은 `N↔S`, `E↔W`로 바뀐다(`viewDir`). 1P는 변환 없음.
* **적용 범위(모두 변환 함수를 거치도록 한다):** 보드 칸 그리기, 기물 위치·이동 애니메이션 경로, 병과 마크·차체 정면 변/마크 회전 각도(화면 방향 기준), 포인터 → 칸 변환(`boardCellFromEvent`)과 경로 그리기(`pathDraw`) 좌표, 이동 가능 칸·사격 범위·지휘전차 능력 범위·비상 회피 칸 하이라이트, 선회창 십자 패드(눌린 화면 방향을 기준 방향으로 되돌려 `UNIT_ROTATE`로 전송), `DIR_LABEL` 표기(`상/하/좌/우`는 항상 내 화면 기준), 전투 로그의 `(n행, m열)` 좌표, 편성 화면의 초기 배치 미리보기 판(2P도 1P와 같은 모양: 앞줄 위·뒷줄 아래, 드래그 좌표 변환 포함).
* **서버 통신은 기준 좌표만 사용:** `UNIT_MOVE`의 경로·`ATTACK` 등은 `toModel`로 바꿔 보내고, 받은 `EVENTS`는 `toView`로 바꿔 표시한다.
* **소련 국가룰 표기:** 아군 진영 방향은 기준 좌표로는 1P 행 증가·2P 행 감소지만, 회전 덕분에 **양쪽 모두 화면에서 항상 "아래쪽"** 이다. 온라인 모드의 국가룰 설명 문구는 "아군 진영 방향(화면 아래쪽)"으로 표시한다(연습 모드는 기존 `1P는 아래, 2P는 위` 문구 유지).
* **이름 표시는 유지:** 화면 모양만 같게 보일 뿐 플레이어 이름은 그대로 `1P`/`2P`이며, 내 쪽에는 `(나)`를 덧붙여 구분한다(HUD·통계 화면의 좌우 배치는 `나`가 왼쪽 또는 아래쪽이 되도록 정리 — 구현 시 확정). 로그·결과 문구도 `1P`/`2P`를 유지해 서로 대화로 상황을 공유하기 쉽게 한다.
* **연습 모드(한 기기 2인)는 회전하지 않는다**(현재 동작 유지).
* 구현 방식 권장: CSS `rotate(180deg)`로 보드 전체를 돌리면 글자·번호·화살표를 모두 다시 뒤집어야 해서 오류가 많으므로, **좌표 변환 함수(`toView`/`toModel`/`viewDir`)를 렌더링·입력 코드에 끼우는 방식**으로 구현한다.

### C. 방 코드
* **숫자 6자리만 사용**(`000000`~`999999`, 문자 없음, 앞자리 0 허용이라 코드는 문자열로 다룬다). 입력칸은 숫자 키패드(`inputmode="numeric"`, `maxlength=6`)를 띄우고 숫자 외 입력은 무시한다. 조합이 100만 개로 적어 추측 위험이 있으므로 **활성 방 코드만 유효**하고(방이 만료되면 코드는 즉시 재사용 가능), 입장 시도 속도 제한을 엄격히 둔다(아래 보안 항목).
* 방 생성: Worker가 무작위 코드를 만들고 해당 Durable Object에 `create`를 요청. 이미 사용 중이면 재발급(최대 몇 회). 방 상태 `LOBBY → FORMATION → BATTLE → RESULT → CLOSED`.
* 보안: 코드 추측 방지를 위해 IP/연결당 **입장 시도 속도 제한**(예: 1분 5회, 연속 실패 시 일정 시간 차단). 코드가 없는 방·가득 찬 방·만료된 방은 모두 같은 `ROOM_NOT_FOUND`로 응답해 존재 여부를 알려 주지 않는다. 대기실에 오래 머무는 방은 짧게 만료시켜 동시 활성 방 수를 작게 유지한다. 방은 2명만(3번째 접속은 `ROOM_FULL`).
* 수명: 생성 후 30분 안에 상대가 없거나, 전투 종료·양쪽 이탈 후 10분이 지나면 `alarm`으로 삭제.

### D. 신원·재접속
* 클라이언트가 최초 1회 무작위 `playerToken`을 만들어 `localStorage`(`armorChess1946.online.token`)에 저장. `JOIN`에 포함하면 서버가 **토큰 → 좌석**을 기억한다. 같은 토큰의 재접속은 같은 좌석으로 복귀하고 `STATE_SYNC`(현재 방 상태·전투 전체 상태)를 받는다. (로그인/계정 없음, 닉네임 없음 — 화면에는 `1P`/`2P`만 표시.)
* **끊김 처리(유예 시간):** 폰 화면이 꺼지거나 네트워크가 잠깐 끊겨도 바로 기권패로 하지 않고, **돌아올 때까지 기다려 주는 시간**이 유예 시간이다. 상대에게 `OPPONENT_DISCONNECTED` 알림, 전투 중이면 **120초 유예** 후에도 돌아오지 않으면 끊긴 쪽 기권패(`reason: 'disconnect'`). 돌아오면 `OPPONENT_RECONNECTED`. 유예 시간 동안 해당 턴은 진행하지 않고 대기.
* **턴 제한 시간**은 v1에서 넣지 않는다(후속 과제: 상태 머신에 `turnDeadline`과 `alarm` 추가).

### E. 서버가 가지는 상태
```
room = {
  code, status,                 // LOBBY | FORMATION | BATTLE | RESULT | CLOSED
  seats: { 1: {token, connected, formation, ready}, 2: {...} },
  rulesVersion,
  battle: {                     // 기존 클라이언트 battle 객체에서 UI 필드를 뺀 순수 상태
    turn, currentPlayer, remMove, remAttack, units[],
    phase,                      // 아래 F절 상태 머신
    buffedUnitId, germanBonusActive, evasionUnitId, evasionRotateUnitId,
    stats{}, gameOver, result
  },
  rematch: { 1:false, 2:false }
}
```
`pendingDice`는 클라이언트 모달 상태이므로 서버는 `phase`와 `pending`(대기 중인 판정 종류·대상)으로 대체한다.

### F. 서버 상태 머신 (`battle.phase`)
서버는 **현재 phase에서 현재 플레이어가 보낼 수 있는 메시지만** 수락하고 나머지는 `ERROR { code: 'INVALID_PHASE' }`로 거절한다.
| phase | 의미 | 수락하는 메시지 |
| :--- | :--- | :--- |
| `ABILITY` | 턴 시작 지휘전차 능력 선택(독일 버프/미국 수리) | `ABILITY_USE`, `ABILITY_SKIP` |
| `ABILITY_HEAL_ROLL` | 미국 D3 굴림 대기 | `DICE_ROLL_REQ` |
| `ACTION` | 일반 행동 | `UNIT_MOVE`, `UNIT_ROTATE`, `ATTACK`, `END_TURN` |
| `SOV_MOVE_ROLL` | 소련 이동 주사위 굴림 대기(이동 경로는 서버가 보관) | `DICE_ROLL_REQ` |
| `SOV_MOVE_CHOICE` | 2 이하: 내구도 -1 이동/포기 선택(재시도 안내 포함) | `MOVE_CHOICE { pay: boolean }` |
| `TD_DODGE_ROLL` | 구축전차 회피 굴림 대기 | `DICE_ROLL_REQ` |
| `PEN_ROLL` | 관통 주사위 굴림 대기 | `DICE_ROLL_REQ` |
| `SHOT_CHOICE` | 사격 후 `연속 사격`/`같은 대상 연속`/`결과 확인` 선택 | `SHOT_CHOICE { action }` |
| `EVASION` | 경전차 비상 회피 이동 선택 | `EVASION_MOVE`, `EVASION_SKIP` |
| `EVASION_ROTATE` | 비상 선회 선택 | `UNIT_ROTATE`, `EVASION_ROTATE_SKIP` |
| `GAME_OVER` | 종료 | `REMATCH_REQUEST`, `LEAVE` |
* **주사위는 서버에서 굴린다.** 화면 연출은 유지: 클라이언트는 기존처럼 주사위 모달을 열고 사용자가 `굴리기`를 누르면 `DICE_ROLL_REQ`를 보내며, 서버 응답의 값으로 굴림 애니메이션을 끝내고 결과를 표시한다(기존 UX 그대로, 난수만 서버). 난수는 `crypto.getRandomValues`.
* 유닛 ID는 현재 규칙(`u{owner}_{idx}`)을 그대로 사용한다.

### G. 메시지 프로토콜 (JSON, 모든 메시지에 `t` 필드)
**클라이언트 → 서버**
| `t` | 내용 |
| :--- | :--- |
| `JOIN` | `{ code, token, rulesVersion }` (방 만들기는 HTTP `POST /api/rooms` → `{ code }` 후 JOIN) |
| `SET_FORMATION` | `{ nation, units:[{tankId,r,c}], commanderIndex }` (편성 화면 저장 형식 `version:3`과 동일 구조) |
| `READY` | `{ ready: boolean }` |
| `UNIT_MOVE` | `{ unitId, path:[{r,c}...] }` (경로 전체, 시작 칸 포함 — 기존 `executeMove`의 `pathOverride`와 동일) |
| `UNIT_ROTATE` | `{ unitId, dir }` |
| `ATTACK` | `{ attackerId, targetId }` |
| `DICE_ROLL_REQ` | `{}` (현재 phase의 판정을 굴림) |
| `MOVE_CHOICE` / `SHOT_CHOICE` | `{ pay }` / `{ action: 'chain' \| 'end' }` |
| `ABILITY_USE` / `ABILITY_SKIP` | `{ targetId }` / `{}` |
| `EVASION_MOVE` / `EVASION_SKIP` / `EVASION_ROTATE_SKIP` | `{ path }` / `{}` / `{}` |
| `END_TURN`, `FORFEIT`, `REMATCH_REQUEST`, `LEAVE` | `{}` |

**서버 → 클라이언트**
| `t` | 내용 |
| :--- | :--- |
| `JOINED` | `{ seat, room }` (방 상태 요약) |
| `ROOM_UPDATE` | 좌석·준비 상태 변화 |
| `OPPONENT_JOINED` / `OPPONENT_LEFT` / `OPPONENT_DISCONNECTED` / `OPPONENT_RECONNECTED` | 상대 상태 알림 |
| `MATCH_START` | `{ units[], firstPlayer: 1, rulesVersion }` (양쪽 편성 공개) |
| `EVENTS` | `{ seq, events:[...] }` — 이동·선회·사격 결과(주사위 값·피해)·HP 변화·격파·능력 사용·턴 전환·phase 변경 등 **순서 있는 변화분**. 클라이언트는 이를 받아 기존 렌더링/모달 큐/애니메이션으로 재생 |
| `STATE_SYNC` | 전체 전투 상태(재접속·`seq` 불일치 시) |
| `GAME_OVER` | `{ result, stats }` |
| `ERROR` | `{ code, message }` — `ROOM_NOT_FOUND`, `ROOM_FULL`, `VERSION_MISMATCH`, `INVALID_PHASE`, `NOT_YOUR_TURN`, `ILLEGAL_ACTION`, `RATE_LIMITED`, `BAD_FORMATION` |
* 모든 서버 이벤트에 증가하는 `seq`를 붙여 순서 누락을 감지한다. 클라이언트는 `UNIT_MOVE` 같은 요청을 **낙관적으로 적용하지 않고** 서버 이벤트가 올 때까지 입력을 잠근다(턴제라 지연 영향이 작음).

### H. 서버 검증 항목 (클라이언트를 믿지 않는다)
* 공통: 좌석/현재 플레이어/phase 일치, 유닛 소유자, 메시지 크기·형식·속도 제한(예: 초당 20개 초과 시 `RATE_LIMITED`).
* 편성: 국가 1개, `NATION_ROSTER` 병과 한도, 배치 행(1P `r=8~9`, 2P `r=0~1`), 중복 칸 없음, 지휘전차 지정, 1대 이상(`sanitizeSavedDeck`와 같은 규칙).
* 이동: 경로가 상하좌우 인접·빈 칸·중복 없음, 길이 ≤ `mov`(시너지 삭제 후 기본값), 기동 포인트 ≥ 이동 코스트(독일 버프 예외 `isBonusUnit`), 소련 규칙(`pathHasHomewardStep`, `sovFailed`, 내구도 1이면 패널티 불가), 경전차 비상 회피는 2칸 이내·턴당 1회.
* 선회: 기동 포인트 1(비상 선회 제외), 방향 변경.
* 사격: 사거리·사선(차단)·구축전차 정면 제한·경전차 묶음 규칙(`attacksUsedThisTurn`, 같은 대상 제한)·사격 포인트·독일 버프.
* 판정은 모두 서버 계산: 구축전차 회피, 관통 피해(`관통+주사위+1-장갑`), 미국 D3, 소련 이동 주사위, 격파·승패(`checkVictory`, 25턴 `judgeTurnLimit`).

### I. 코드 구조 변경 (가장 큰 선행 작업)
현재 규칙 코드는 `battle`을 직접 바꾸면서 DOM 갱신·모달·애니메이션을 함께 호출한다. 서버에서 같은 규칙을 돌리려면 **순수 규칙 모듈**이 필요하다.
1. **`rules` 모듈 분리(DOM 의존 없음):** 상수(`CLASS_STATS`, `TANK_DB`의 id·국가·병과, `NATION_ROSTER`, `MOVE_COST`), `createBattle(decks)`, `getValidMoveCells`, `getAttackTargets`/`getAttackRangeCells`, `validatePath`, `applyAction(state, action, rng) → { state, events }`. 난수는 `rng` 함수를 주입(서버=crypto, 로컬 테스트=시드 고정).
2. **단일 파일 유지:** HTML 안에 `/* ==RULES-BEGIN== */ … /* ==RULES-END== */` 구획으로 두고, **빌드 스크립트가 이 구획을 서버용 파일로 복사**한다(한 곳만 고치면 되도록). 클라이언트가 `rulesVersion`을 서버와 비교해 불일치 시 `VERSION_MISMATCH`.
3. **연습 모드도 같은 `applyAction`을 사용**하게 바꾸면 규칙이 한 곳에만 존재하고 온라인/로컬이 어긋나지 않는다. UI 쪽 함수(`executeMove` 등)는 "입력 → 액션 생성 → (로컬은 즉시 적용 / 온라인은 서버 전송) → `events` 재생"으로 얇게 만든다.
4. **이벤트 재생기:** 서버의 `events`를 받아 기존 `animateUnitAlongPath`, `animateHullTurn`, 주사위 모달 큐, `addLog`, `renderBoard`로 표현하는 `playEvents(events)` 신설. 통계(`battle.stats`)는 이벤트에서 클라이언트가 계산하거나 `GAME_OVER`로 받는다.

### J. 서버 파일 구성 (예정)
```
online/
  wrangler.toml          // Worker + Durable Object(Room, SQLite) + 정적 파일 설정
  src/worker.js          // 라우팅: POST /api/rooms, GET /ws/:code (Room으로 전달), 정적 파일
  src/room.js            // Room Durable Object: 좌석·준비·재접속·phase 머신·alarm 정리
  src/rules.js           // HTML의 RULES 구획에서 빌드로 복사(직접 수정 금지)
  tools/extract_rules.js // 구획 추출 스크립트
  tools/bot_client.js    // 테스트용 자동 클라이언트(두 접속으로 한 판 진행)
```

### K. 구현 단계
1. **P0 규칙 분리:** 순수 `rules` 구획 + `applyAction`, 연습 모드가 이를 사용하도록 이전. 기존 동작이 그대로인지 확인(회귀 점검: 이동·선회·사선·경전차 연속 사격·비상 회피·독일/미국 능력·소련 이동 주사위).
2. **P1 방/좌석:** Worker + Room, 방 생성·코드 입장·대기실·좌석·상대 입장/퇴장 알림. `wrangler dev`로 로컬 확인.
3. **P2 편성/시작:** `SET_FORMATION`·`READY`·검증·`MATCH_START`(양쪽 편성 동시 공개). 온라인 편성 화면(좌석 고정, 준비 완료 버튼).
4. **P3 기본 전투:** 이동·선회·사격·주사위·턴 종료·승패. `playEvents` 연결, 상대 턴 입력 잠금.
5. **P4 특수 규칙:** 독일 버프, 미국 수리, 경전차 묶음·비상 회피·비상 선회, 소련 이동 주사위·재시도 안내.
6. **P5 안정화:** 재접속·유예 시간 기권, 재경기, 방 자동 삭제, 속도 제한, `VERSION_MISMATCH`.
7. **P6 배포:** Cloudflare 배포 후 실제 휴대폰 2대로 테스트, 무료 한도 사용량 확인.

### L. 테스트 방법
* `bot_client.js`로 두 클라이언트가 임의의 합법 행동을 수천 번 수행해 서버 예외·상태 불일치(HP 음수, 겹친 칸 등)가 없는지 확인. 시드 고정 난수로 같은 시나리오 재현.
* 불법 요청(남의 턴, 사선 막힌 사격, 기동 초과 경로, 포인트 부족, 한도 초과 편성)이 모두 `ERROR`로 거절되는지 확인.
* 재접속(새로고침·네트워크 끊김) 후 상태가 이전과 동일한지, 유예 시간 초과 시 기권 처리되는지 확인.

### M. 확정이 필요한 항목 (기본값 제안)
1. 방장 = 1P(선공) 고정 → 기본값. 선공 무작위는 후속.
0. 방 코드 = 숫자 6자리 → **확정**.
2. 닉네임 없이 `1P`/`2P` 표기 → 기본값.
3. 끊김 유예 120초 → 기본값.
4. 2P 화면 180° 회전 → **v1에 포함(확정)**, B-1절 참조.
5. 턴 제한 시간 → v1 제외.

## 6. 버전별 작업 이력 (v0.1 ~ v2.0)

> 프로젝트 개요: 10×10 격자 기반 1v1 턴제 기갑 전술 보드게임 / 외부 라이브러리 없는 단일 HTML·CSS·JS(PC·모바일 반응형, 오프라인 실행) / 핵심 컨셉은 차체 장갑 방향(정면·측면·후면), 사선(Line of Sight) 차단, 관통·주사위 판정, 국가별 지휘전차 특수능력 중심의 순수 기갑 수싸움.

**■ v0.1 — 초기 프로토타입**
* 7×7 격자 보드 기반 기본 턴제 기동·전투 루프 최초 구축.

**■ v0.2 — 전장 확장 및 핵심 기갑 메커니즘 도입**
* 전장을 10×10으로 확장하고 상하좌우 직선 이동·사격 체계 확립.
* 4개 병과(경전차·중형전차·중전차·구축전차)별 고정 능력치(HP, 기동, 사거리, 관통, 전/측/후 장갑) 도입.
* 본부(HQ) 파괴 대신 부대 내 `지휘전차(👑)` 지정 및 격파 승리 조건 도입.
* 관통력 < 장갑수치 시 1d6 주사위 판정 도입.

**■ v0.3 — 순수 전술 집중 개편**
* 보급품 상자·전술 명령 카드 등 부가 랜덤 요소 전면 삭제, 기갑 기동·장갑 심리전에 집중.

**■ v0.4 — 차체/포탑 방향 분리 및 주사위 연출**
* 차체 정면 방향(노란색 굵은 변)과 사격 방향 분리, 구축전차는 무포탑(차체 정면 고정)으로 차별화.
* 플레이어가 직접 클릭해 굴리는 인터랙티브 주사위 판정 모달 구현.

**■ v0.5 — 피해량 공식 개편 및 반응형 상세 패널**
* 피해량 공식을 `관통력 + 주사위값(1~6) + 1 - 장갑수치`로 확정(0 이하면 도탄).
* 중전차 기본 사거리 3칸으로 상향.
* 타일 위 정보 표시 단순화, PC(우측)/모바일(하단) 반응형 전차 상세·일러스트 패널 도입.

**■ v0.6 — 병과 SVG 마크화 및 즉시 편성 진입**
* 타일 위 기물 텍스트('경전', '중형' 등)를 제거하고 병과별 SVG 도형 마크(마름모 계열/역삼각형)로 교체.
* 국가 선택 모달 및 뽑기(가챠) 시스템 폐지, 진형·편성 화면에서 자유 편성.
* 보드에서 선택된 기물 재클릭 시 선택 해제 토글 추가.

**■ v0.7 — 배치 미리보기 도입 및 UI 고정**
* 기본 브라우저 스크롤바 시각 요소 숨김 처리.
* 편성 화면에 초기 진형 배치 미리보기 보드 추가(기물 이동 및 타 기물과 위치 맞교환 지원).
* 상세 카드 내 병과 마크·전차 이름 크기 고정, 방향 표기를 '상·하·좌·우'로 간소화.
* HTML `<title>`과 저장 파일명(`armor_chess_1946-vXX.html`) 동기화 규칙 확립.

**■ v0.8 — 카드 높이 고정 및 PC 전폭 로그**
* 편성 카드·상세 패널 높이 고정으로 기물 선택 전·후 레이아웃 흔들림 제거.
* 모바일 상세 패널을 좌측 일러스트·우측 능력치 2단 구조로 배치.
* PC 최하단 전투 로그 창을 보드와 우측 패널 양쪽 끝에 맞닿는 전폭 그리드로 확장.

**■ v0.9 — 차체 선회 방향 모달 및 중복 편성**
* 90도 순차 회전 대신 십자 방향 패드 모달에서 상·하·좌·우 즉시 선택(취소 가능).
* 국가별 대표 전차 12종(독일·미국·소련 각 4종)으로 라인업 정예화.
* 동일 전차 중복 배치(최대 7대) 지원, 배치판 우측 `👑 지휘전차 지정` 버튼 분리.

**■ v1.0 — 규칙 정교화 및 국가별 지휘전차 특수능력 구현**
* 배치 미리보기를 전장 최하단 2줄(9~10행)로 축소.
* 사선 장애물 차단 적용: 사격 전차와 목표 사이에 전차(아군·적군)가 있으면 뒤쪽 적 사격 불가.
* 수풀·언덕 등 특수 지형 제거, 10×10 전체를 일반 타일로 통일.
* 턴당 한 전차당 기동 1회·사격 1회 제한 적용.
* 국가별 지휘전차 특수능력(턴 시작 시 발동) 추가: 독일(반경 3칸 내 아군 1대 버프) / 소련(시작 시 및 파괴 후 3번째 돌아오는 내 턴에 맨 뒷줄 T-34 소환 — **v2.5에서 폐지**) / 미국(반경 2칸 내 아군 1대 D3 내구도 회복).

**■ v1.1 — 포탑 표시 제거 및 차체 방향 고정 이동**
* 기물 위 포탑 화살표·포탑 회전 버튼 제거. 일반 전차는 4방향 사거리 내 조준, 구축전차는 차체 정면 방향만 조준.
* 이동 시 차체 방향 자동 회전 제거, 오직 `차체 선회(-1)`로만 방향 변경.
* 모바일 전차 목록 2열 정렬, 배치 미리보기 헤더 상하 분리, 'BT-7'·'T-34' 표기 통일.

**■ v1.2 — 코드 주석화 및 개발 노트·멀티플랫폼 로드맵 체계화**
* 새 대화 세션 인계를 위해 HTML 전체 섹션별 주석·함수 설명 보강.
* 개발 노트에 전역 변수·함수 명세, 버그 해결 이력, Capacitor 모바일 앱 및 웹·앱 동시 플레이(Server-Authoritative) 로드맵 정리.

**■ v1.3 — 조작 패널 통합 및 지휘관 범위 오버레이 개선**
* 지휘전차 발동 메시지를 조작 패널 내부로 통합(발동 완료·건너뛰기 시 일반 기동·사격 UI로 전환).
* 하단 '전투 초기화'와 '턴 종료' 버튼 가로 너비 1:1 통일.
* 모바일에서 맵 바로 아래에 행동 옵션 창, 그 아래에 상세 카드가 오도록 순서 반전.
* 지휘전차 특수능력 범위를 기물 위에 덮이는 반투명 초록색 타일 오버레이로 통일.

**■ v1.4 — 인트로 화면 신설 및 독일 지휘관 (+1) 보너스 포인트 개편**
* 상단 헤더 제거, 타이틀 인트로 화면(`[게임 시작]`) 신설.
* 전투 중지 확인 모달('전투를 중지하시겠습니까?') 추가, 확인 시 진형·편성 화면 복귀.
* 독일 지휘전차 버프를 '기동 포인트: 2(+1), 사격 포인트: 2(+1)' 보너스 방식으로 개편(버프 전차가 2번째 동일 행동 시 양쪽 (+1) 동시 소멸, 타 전차의 기본 포인트 보존).

**■ v1.5 — 모바일 능력치 칸 비율 조정 및 진형 배치 초기화 추가**
* 모바일 상세 카드에서 내구도·관통력 칸 너비를 줄이고 기동/사거리·장갑 칸 너비 확장.
* 전투 중지 버튼 명칭을 `전투 포기`로 변경.
* 배치된 모든 기물을 삭제하는 `진형 배치 초기화` 버튼 추가, 제어 버튼 3종 높이 통일.

**■ v1.6 ~ v1.7 — 패널 높이·여백 정밀 보정 및 상태 전환 오버플로우 해결**
* 모바일 능력치 박스(내구도, 기동/사거리, 관통력, 장갑, 차체 방향) 높이 고정, 차체 방향 하단 여백 확보.
* 지휘전차 메시지 해제 후 일반 행동 버튼 전환 시 조작 패널을 벗어나던 오버플로우 버그 수정.
* 일러스트 칸과 능력치 칸 사이 간격을 좁혀 시인성·밀도 개선.

**■ v1.8 — 전투 종료 흐름·통계·모달·이동 애니메이션**
* 브라우저 기본 `alert` 전면 제거 → 화면 중앙 안내 모달(`#infoModal`) 및 결과 모달(`#resultModal`)로 대체, 모달 큐로 순차 표시.
* 전투 종료 시 `게임 종료`/`재경기` 선택. `재경기`는 동일 편성(1P·2P)으로 재시작, `게임 종료`는 전투 통계 화면(`#screen-stats`)으로 이동 후 `확인` 시 진형·편성 화면 복귀.
* 전차별 통계 기록(입힌 피해·사격 시도·사격 성공률·도탄 방어·격파·받은 피해) 및 1P(좌)/2P(우) 통계 카드 화면.
* 확정 피해 안내 모달, `{전차명}이/가 파괴되었습니다` 모달(조사 자동 선택), 편성 7대 초과 경고 모달화.
* 기물 이동 애니메이션(경로 추종·꺾임 지원, 칸당 약 180ms) 및 이동 중 조작 버튼 전체 잠금.
* 전차 일러스트 에셋 연동(`assets/Tank Images/`): 12종 + 소환 T-34 파일명 연결(소환 T-34 연결은 v2.5에서 폐지), 이미지 칸 배경·여백은 흰색, 파일 누락 시 병과 마크로 자동 대체.
* 인트로 화면을 타이틀 일러스트(PC/모바일 분리, `assets/Title Images/`) + `[게임 시작]` 버튼만 남기는 풀스크린 구성으로 교체. 버튼은 보드 중앙 높이에 황동 금속 스타일로 배치. 기존 엠블럼·타이틀 텍스트·설명 문구·`introMarks` 렌더링 코드 제거.
* 파일 버전은 v18로 유지한 채 이동 속도 완화·일러스트 연동·인트로 타이틀 화면·작업 이력 추가를 동일 파일에 반영함.

**■ v1.9 — 독일 버프 버그 수정·이동 연출·인트로 연출·화면 전환 페이드**
* 독일 지휘전차 `(+1)` 보너스를 버프 받은 전차만 사용하도록 수정(`isBonusUnit`). 기본 포인트가 0일 때 버프 받지 않은 전차(같은 이름 포함)가 이동·사격하던 버그 해결.
* 기물 이동을 직선 구간 단위로 진행하고 꺾이는 지점에서 짧게 정지한 뒤 다음 방향으로 이동(곡선 처리는 시도 후 요청에 따라 폐기). 구간별 사다리꼴 속도 프로파일 적용.
* 인트로: 타이틀 이미지 로드·디코딩 완료 후에 일러스트가 페이드인하고 `게임 시작` 버튼이 아래에서 위로 떠오르며 등장.
* 모든 화면 전환(인트로→편성→전투→통계→편성 등)에 페이드아웃 후 페이드인+슬라이드업 전환 적용.
* 인트로 버튼·화면 전환·기물 이동 애니메이션이 끝에서 크기가 튀던 문제 수정(키프레임 끝값을 평상시 값과 일치). 미국 힐의 같은 이름 전차 중복 회복 여부를 점검했고 이상 없음.
* 파일을 v19로 올림(`armor_chess_1946-v19.html`, `armor_chess_1946_dev_notes-v19.md`). v18 파일은 이전 버전으로 그대로 보존.

**■ v2.0 — 항상 주사위 판정·사격 범위 표시·인트로 버전 표기**
* 인트로 화면 우하단에 작은 회색 버전 표기(`v2.0`) 추가(PC·모바일).
* 사격 규칙 변경: 관통력이 장갑 이상이어도 항상 주사위를 굴리며 `피해 = 관통력 + 주사위 + 1 - 장갑`. 확정 피해 방식·`확정 피해` 모달 폐지. 주사위 모달에 예상 피해 범위 표시.
* 미국 지휘전차 힐 단계에서 HP가 가득 찬 전차를 클릭하면 "내구도가 충분합니다" 안내 모달 표시.
* `사격 조준` 시 사거리를 십자 형태 붉은 반투명 타일로 표시(구축전차는 정면만, 사선 차단 반영). 사격 대상의 빨간 테두리는 제거.
* 파일을 v20으로 올림(`armor_chess_1946-v20.html`, `armor_chess_1946_dev_notes-v20.md`). v19 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.1 — 중전차 시너지 개편·경전차 비상 회피·드롭다운 UI**
* 병과 능력치 조정 요청(경전차 관통 3·장갑 7/5/3, 중형 관통 5·장갑 8/7/5, 중전차 관통 6·장갑 10/9/7)은 기존 값과 동일하여 변경 없음.
* 중전차 편대 시너지를 장갑 +1에서 중전차 내구도 +1로 변경.
* 경전차 사격 후 2칸 이내 비상 회피 기동 추가(기동 포인트 소모 없음, 건너뛰기 가능).
* 편성 화면의 지휘전차 능력·시너지 박스를 `지휘전차 능력 ▼`, `시너지 목록 ▼` 드롭다운으로 교체, 적용 중인 항목은 `(적용됨)` + 굵은 글씨.
* 파일을 v21로 올림(`armor_chess_1946-v21.html`, `armor_chess_1946_dev_notes-v21.md`). v20 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.2 — 능력치 조정·경전차 2회 사격·자동 선회 부활**
* 중형전차 사거리 3→2, 경전차 내구도 4→5, 중형전차 내구도 6→7.
* 경전차 턴당 2회 사격(독일 버프 시 3회). 비상 회피 기동은 턴당 1회로 제한.
* 이동 시 진행 방향으로 자동 선회 부활(ㄱ자 이동은 꺾임 지점에서 제자리 선회). 병과 마크를 차체 방향에 맞춰 회전시키고, 이동·수동 선회 모두 제자리 회전 모션 적용.
* 경전차 연속 사격은 같은 전차만 가능. 구축전차를 대상으로 하면 먼저 회피 주사위(5·6 빗나감, 1~4는 관통 판정 진행). 모달 표시 중 배경 터치·스크롤 차단. 이동 후에도 기동 포인트 1을 소모해 수동 선회 가능. 경전차는 사격 판정 후 `🔫 연속 사격` 버튼으로 같은 목표에 바로 다음 주사위를 굴리며, 첫 사격에서 목표가 격파되면 `결과 확인`으로 종료.
* 파일을 v22로 올림(`armor_chess_1946-v22.html`, `armor_chess_1946_dev_notes-v22.md`). v21 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.3 — 연습 모드·1P/2P 편성·진형 저장·이동 경로 직접 그리기**
* 인트로 버튼을 `연습 모드` / `온라인 전투` 2개로 변경. 연습 모드는 기존 게임 시작과 동일, 온라인 전투는 미구현 안내 모달.
* 편성 화면 최상단에 1P/2P 탭 추가: 양쪽이 각자 덱·지휘전차를 편성(2P는 전장 상단 1~2행). 2P 고정 프리셋 폐지, 전투 시작 시 양쪽 편성 검증.
* 편성 버튼을 2x2로 재배열하고 `진형 배치 저장` 추가: 플레이어별 `localStorage` 저장(배치 + 지휘전차). 저장한 배치는 다음 실행 때 자동으로 불러와진다(`loadSavedDecks()`).
* 기물 선택 후 인접 칸에서 드래그해 이동 경로를 직접 그리는 기능 추가(마지막 구간 방향이 차체 방향). 기동 거리 초과 시 안내 모달로 이동 취소. 도착 지점만 탭해 자동 경로로 이동하는 기존 방식은 폐지(경로 드래그로만 이동).
* PC에서 편성 버튼 4개의 행 간격이 과하게 벌어지던 문제 수정: 버튼 높이를 키워 행 간격 = 열 간격(6px).
* `선택 기물 제외`·`진형 배치 초기화` 버튼은 활성화 상태에서만 테두리를 글자색 계열(제외: `#b4635c`, 초기화: `#8d9887`)로 칠해 다른 두 버튼과 통일. 비활성화 상태는 기존 테두리 유지.
* 파일을 v23으로 올림(`armor_chess_1946-v23.html`, `armor_chess_1946_dev_notes-v23.md`). v22 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.4 — 편성 배치판 드래그 이동**
* 배치판 기물 이동을 드래그 방식으로 변경: PC는 누른 채 드래그, 모바일은 꾹 눌러 기물이 작아진 뒤 당겨서 이동. 다른 기물 칸에 놓으면 맞교환, 판 밖에 놓으면 취소.
* 기물 선택 후 빈 칸/다른 기물을 클릭해 위치를 바꾸던 기존 동작 폐지(클릭은 선택·해제 전용).
* 안내 문구 변경: `기물을 누른 상태에서 드래그 하여 위치 이동`, 선택 시 `[전차이름] 선택됨`.
* 모바일에서 기물 선택 전후 안내 문구가 바뀔 때 패널 줄 간격이 미세하게 달라지던 문제 수정(안내 문구 줄 높이 고정, `.deploy-hint`).
* 인트로: `연습 모드`·`온라인 전투` 버튼 간격을 14px→26px로 늘림(연습 모드 위치 유지, 온라인 전투가 아래로). 버튼 등장 시점을 늦춤 — 연습 모드 0.25초→0.7초, 온라인 전투 0.42초→0.9초(`animation-delay`).
* 파일을 v25로 올림(`armor_chess_1946-v25.html`, `armor_chess_1946_dev_notes-v25.md`). v23 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.5 — 국가 선택·병과별 편성 한도·소련 지휘전차 능력 제거**
* 편성 화면에서 플레이어별로 국가를 하나 선택(`setDeckNation`). 선택 국가의 전차 4종만 목록에 표시, 국가 변경 시 배치 초기화.
* 병과별 편성 한도 도입(`NATION_ROSTER`): 독일 중2·중형2·구축2·경1(7대) / 미국 중1·중형3·구축2·경1(7대) / 소련 중3·중형3·구축2·경2(10대). 배치 위치·지휘전차 지정은 자유.
* 소련 지휘전차 T-34 소환 능력 및 관련 코드 전부 제거(보상은 10대 편성). **소환 T-34가 사라졌으므로 소환 T-34 일러스트(`T-34.png`)도 없음**(코드의 이미지 연결 제거, 파일은 미사용).
* 진형 저장 데이터에 `nation` 추가(`version: 2`), 구버전 저장은 국가 추정 후 한도 검증하며 불러옴. 전투 유닛 생성은 최대 10대까지.
* 밸런스 논의(경전차 약세): 코스트제 기동 포인트(총 10, 경전 2·중형 3·구축 4·중전 5), 편성 코스트, 경전 관통 +1, 돌파 승리 등을 제안함. **아직 미적용** — 후속 작업 후보.
* 파일을 v25로 올림(`armor_chess_1946-v25.html`, `armor_chess_1946_dev_notes-v25.md`). v24 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.6 — 기동 포인트 12·이동 코스트제·경전차 2연속 사격**
* 기동 포인트 2→12. 이동 코스트: 중전차 6 / 중형 4 / 구축·경전 3. 차체 선회는 기동 1. 코스트가 모자라면 이동 불가(선회는 가능).
* 전차당 이동 1회 제한 폐지: 포인트가 남으면 한 전차가 여러 번 이동 가능. 이동 후 선회 제한도 폐지(선회는 언제든 기동 1). 경전차 비상 회피는 턴당 1회·포인트 소모 없음 그대로. 사격은 최대 두 대까지(변경 없음).
* 소련 국가 선택 안내에서 `—` 뒤 문구 삭제(다른 국가처럼 한도만 표시).
* 전투 통계 카드 레이아웃 변경: 일러스트 칸을 **가로만** 2배로 늘리고(64×48 → 128×48, 데스크톱 92×69 → 184×69; 세로는 기존 고정) 카드 위쪽에 두며, 이름·생존/HP는 일러스트 아래 가운데 정렬로 배치(긴 이름은 줄바꿈해 전부 표시). 병과 줄은 삭제(`.stat-head`는 세로 배치, `.stat-name`의 말줄임 제거).
* HUD의 `기동 포인트`/`사격 포인트` 옆 `(전차당 각 1회 · 경전차 사격 2회)` 문구 삭제(규칙 설명은 예정된 튜토리얼/게임 방식 설명 옵션으로, 5-0 참조).
* 경전차 비상 회피 직후 **비상 선회** 추가: 선회창 자동 표시, 기동 포인트 소모 없음, 선회하지 않아도 됨. 상태 필드 `battle.evasionRotateUnitId` 신설.
* 경전차 기본 사격을 2연속 1묶음으로 정리. 독일 버프 경전차는 2연속 ×2: 한 대상에 4연속(`같은 대상 연속 사격`) 또는 서로 다른 대상에 2+2(`결과 확인` 후 재조준). 묶음 도중 격파 시 남은 발 소멸.
* 상세 카드에 이동 코스트 표시(v27: 차체 방향 제거), 이동 로그에 `기동 -N` 표시. 사격 결과 모달에 보조 버튼(`#btnDiceSecondary`) 추가.
* v25 문구 수정: 소련 설명을 "시작할 때 더 많은 전차를 배치할 수 있음"으로 변경(`지휘전차 능력 없음` 표현 삭제).
* 밸런스 미검증: 이동 코스트·편성 한도가 경전차 약세를 해소하는지는 플레이 테스트 필요. 후속 후보: 편성 코스트, 경전 관통 +1, 돌파 승리.
* 파일을 v26으로 올림(`armor_chess_1946-v26.html`, `armor_chess_1946_dev_notes-v26.md`). v25 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.7 — 편대 1~3·국가룰 박스·선회창/상세 패널 문구 정리**
* **편대 1·2·3:** 플레이어당 3개 편대를 각자 국가·배치·지휘전차까지 독립 저장. 미리보기 드래그 힌트 아래·배치판 바로 위에 탭 배치(탭 글자 세로 가운데 정렬 보정, 탭 너비를 배치판 너비와 일치). 미리보기 제목 아래 줄 제거 및 제목-힌트 간격 축소. 미리보기 영역 너비를 패널 안쪽에 맞춰 모바일 좌우 정렬 보정, PC도 버튼 묶음을 배치판 아래로 통일. 저장 키 `armorChess1946.formations.p{1|2}`(길이 3 배열). 기존 단일 저장은 자동으로 편대1로 이전.
* **국가룰 박스:** 지휘전차 능력 박스 위에 추가. 현재는 소련만(시작할 때 더 많은 전차 배치). 소련은 지휘전차 능력 목록에서 제외.
* **선회창 문구:** 일반·비상 선회 모두 3줄(현재 차체 정면 / 방향 선택 안내 / 기동 포인트 소모 여부). 비상 선회는 `(비상 선회: 기동 포인트 소모 없음)`만 표시.
* **상세 패널:** `차체 방향` 칸 제거, `이동 코스트`만 표시(차체 방향은 기물 마크의 방향으로 확인).
* **전차 일러스트 경로 변경:** `assets/Tank Images/` 아래를 국가별 폴더(`DE/`, `US/`, `RU/`)로 분리하고 `TANK_DB`의 `illust` 경로를 갱신. 미국 파일명 변경: 스튜어트 `M5A1_Stuart.png`, 셔먼 `M4A3_Sherman.png`(기존 `M3_Stuart.png`, `M4_Sherman.png`). 파일이 없으면 병과 마크로 자동 대체되는 기존 동작은 그대로.
* **전차 이름 표기 변경(미국):** 스튜어트 → `M5 스튜어트`, M4A3E8 셔먼 → `M4 셔먼`, 퍼싱 → `M26 퍼싱`, 헬캣 → `M18 헬캣`(`TANK_DB`의 `name`; 일러스트 파일명은 별개).
* **전투 HUD(지휘전차 현황) 개편:** 1P·2P 모두 **가운데 정렬**, 구성은 `👑 1P 지휘전차`(2P는 `2P 지휘전차 👑`) → 전차 이름 → 체력바 → **체력 수치(`#p1CmdHpText`/`#p2CmdHpText`, 체력바 아래)**. 모바일에서 HP 수치가 줄바꿈되던 문제 해결. 이름 옆 `(국가 · 병과)` 괄호는 삭제하고 이름만 표시(상세 카드·통계의 국가·병과 태그는 유지).
* 파일을 v27로 올림(`armor_chess_1946-v28.html`, `armor_chess_1946_dev_notes-v28.md`). v26 이하 파일은 이전 버전으로 그대로 보존.

**■ v2.8 — 시너지 시스템 삭제**
* **소련 국가룰 추가:** 소련 전차는 이동할 때마다 1d6 판정(3 이상 무패널티 / 2 이하 내구도 -1 + 기동 소모 선택), 아군 진영 방향 경로·선회는 면제. 상세는 2.4-1. 국가룰 박스(`NATION_RULE_INFO['소련']`)에 문구 추가. 신규 함수 `pathHasHomewardStep`, `openSovietMoveDice`, `rollSovietMoveDice`, `executeMoveNow`, `openSovietRetryPrompt`, `showSovietPenaltyButtons`, 유닛 필드 `sovFailed`. 밸런스 미검증.
* 편성 화면 `시너지 목록` 드롭다운(`#accSyn`, `#synergyList`)과 `.synergy-box` CSS 삭제.
* `SYNERGY_LIST`, `calculateSynergies()` 삭제. `updateDeploySummary()`·`initBattle()`에서 시너지 계산·보너스 적용 제거(`hp = st.hp`, `mov = st.mov`, `pen = st.pen`). 지휘전차 HP 보너스도 없어짐.
* 밸런스 영향: 중전차 3대 HP+1, 중형 3대 기동+1, 구축 2대 관통+1, 5대 이상 지휘전차 HP+2가 모두 사라짐 → 플레이 테스트 필요.
* 파일을 v28로 올림(`armor_chess_1946-v28.html`, `armor_chess_1946_dev_notes-v28.md`). v27 이하 파일은 이전 버전으로 그대로 보존.
* **온라인 대전 설계 기록(코드 변경 없음):** 방 코드 입장 방식의 구조·화면 흐름·프로토콜·서버 상태 머신·구현 단계를 5-1절에 정리(Cloudflare Workers + Durable Objects, 서버 권위 주사위, 규칙 모듈 분리 선행). 방 코드는 숫자 6자리, 2P는 화면을 180° 돌려 1P와 같은 모양으로 표시(B-1절).
* **온라인 서버 P1~P2 구현(`online/` 폴더, 압축 `online_server_v28.zip`):** 방 생성(숫자 6자리)·입장·좌석·편성 검증·준비 완료·전투 시작(`MATCH_START`)·끊김 유예 120초·재접속·기권·방 자동 삭제. 로컬(`wrangler dev`)에서 `tools/bot_client.js` 통합 테스트 24항목 통과. **미구현:** 클라이언트(HTML)의 로비·대기실·온라인 편성 화면, 전투 진행 규칙(이동·선회·사격·주사위·능력·소련 규칙, P3~P4), 2P 화면 회전. 진행 순서는 설계(K절)와 달리 **서버 쪽 `rules.js`를 먼저 독립 작성**하고, HTML과의 규칙 통합(P0)은 뒤로 미뤘다(기존 HTML 동작에 영향 없음).
* **배포 구조 확정:** 게임 HTML은 GitHub Pages(`github.io`), 서버는 Cloudflare Worker(`workers.dev`)로 **주소가 분리**된다. 서버는 `ALLOWED_ORIGINS`(wrangler.toml)에 등록된 출처만 방 생성·웹소켓 입장을 허용하고 CORS 응답을 준다(통합 테스트 `0) 출처 제한` 추가). 클라이언트에는 서버 주소 상수(`ONLINE_SERVER_URL`)를 두어 `https`/`wss`로 접속한다.
* **모바일 중심 대전 고려(클라이언트 구현 시 반영):** 화면 꺼짐·앱 전환으로 웹소켓이 끊기기 쉬우므로 ① `visibilitychange`/`online` 이벤트에서 자동 재접속(`JOIN` + 저장된 토큰) ② 전투 중 화면 꺼짐 방지(Screen Wake Lock API, 지원 시) ③ `끊김/재접속 중…` 표시 ④ 터치 입력 기준 UI. 유예 120초는 모바일 기준으로 시작하고 테스트 후 조정.
* **온라인 클라이언트 1단계(HTML 반영):** 인트로 `온라인 전투` → 로비(`#screen-online-lobby`: 방 만들기 / 6자리 코드 입력·입장) → 대기실(`#screen-online-room`) → 편성 화면(온라인 모드: 1P/2P 탭 숨김·내 좌석 고정, 상단 `#onlineDeckBar`에 방 코드·상대 상태, 버튼 `준비 완료`/`준비 취소`, 준비 중 편성 잠금) → 양쪽 준비 시 `MATCH_START`로 상대 편성 공개. 코드는 `online` 상태 객체와 `onlineEnter/onlineConnect/onlineHandle/onlineApplyRoom/onlineReadyToggle` 등(스크립트의 `[v28] 온라인 대전` 구획). `applyDeckToBattle()`은 온라인 모드일 때 `onlineReadyToggle()`로 분기. 서버 주소는 상수 `ONLINE_SERVER_URL`(**아직 `YOUR-SUBDOMAIN` 자리표시자** — 배포 후 실제 workers.dev 주소로 교체 필요) 또는 주소창 `?server=https://...`로 지정. 신원 토큰은 `localStorage('armorChess1946.online.token')`. 연결이 끊기면 자동 재접속(1~5초 간격, 최대 60회), 앱으로 돌아올 때(`visibilitychange`) 즉시 재접속. 서버(wrangler dev)와 가상 브라우저 2개로 방 생성→입장→편성→준비→전투 시작 알림→퇴장 흐름 스모크 테스트 통과.
* **미구현(다음 단계):** 온라인 전투 진행(이동·선회·사격·주사위·능력·소련 규칙), 2P 화면 180° 회전(현재 2P 편성 미리보기는 일반 방향), 전투 중 화면 꺼짐 방지(Wake Lock), 상대 이탈/기권 시 결과 화면·재경기. 현재는 `MATCH_START` 후 안내 모달에서 멈춘다.
* **화면 구성 변경(인트로·편성 화면):** 인트로는 `게임 시작` 버튼 하나만 남기고 곧바로 편성 화면(`#screen-deck`)으로 이동한다. 편성 화면 맨 위(1P/2P 탭 박스 위)에 좌 `연습 모드` / 우 `온라인 대전` 버튼 행(`.deck-top-row`)을 두고, 기존 `N P 출전 전차 편성 (n / m대)` 제목과 `전투 시작` 버튼은 제거했다(`deckOwnerLabel`/`deckCount`/`deckMax` 갱신 코드는 요소가 없어도 오류가 나지 않도록 null 방어 처리). `연습 모드`는 기존 `applyDeckToBattle()`(1P·2P 양쪽 편성 확인 후 전투 시작)을 그대로 호출한다.
* **온라인 참가 방식 변경(이전 "온라인 전용 편성·준비 완료 버튼" 방식 폐기):** `온라인 대전`(`openOnlineFromDeck`)은 **지금 화면에 보이는 편성(1P/2P 어느 쪽이든)** 을 참가 편성(`onlinePendingDeck`)으로 가져가 로비로 이동한다(편성이 비었거나 지휘전차가 없으면 안내 후 중단). 방 만들기/코드 입장으로 좌석(방장=1P, 참가자=2P)이 정해지고 두 명이 모이면 **편성을 자동 전송하고 자동 준비 완료**하여 곧바로 `MATCH_START`가 온다(별도 온라인 편성 화면·준비 버튼 없음). 편성한 쪽과 좌석이 다르면 배치를 **180° 회전**(`r→9-r, c→9-c`)해 변환한다(`onlineFormationFor`) — 내 진영에서 본 모양이 그대로 유지되며, 이후 구현할 2P 화면 180° 회전과 일치한다. 로비 `뒤로`는 편성 화면으로, 대기실 `방 나가기`는 로비로 돌아간다. 편성 전송 중 서버가 `BAD_FORMATION`을 돌려주면 방을 나가고 로비에 오류 문구를 표시한다.
* 위 흐름을 서버(wrangler dev)와 가상 브라우저 3개로 스모크 테스트(인트로 버튼 1개, 상단 버튼 위치/순서, 연습 모드 전투 진입, 2P 편성→1P 좌석 / 1P 편성→2P 좌석 변환 좌표, 상대 편성 공개, 나가기·뒤로) 통과.
* **서버 주소 확정:** `ONLINE_SERVER_URL = 'https://armor-chess-1946.stephen-shin.workers.dev'`로 설정(자리표시자 제거). 주소창 `?server=` 로 다른 서버를 지정해 테스트할 수도 있다.
* **방 만들기 실패 안내 개선:** `onlineCreateRoom` 실패 시 `onlineDiagnose`가 서버 도달 여부를 확인해 `서버에 닿았지만 거부됨(ALLOWED_ORIGINS 확인)` / `서버에 연결할 수 없음(주소·배포 확인)`으로 구분해 표시한다. 서버는 허용되지 않은 출처에 CORS 헤더 없이 403을 돌려주므로, 브라우저에서는 `ALLOWED_ORIGINS` 오설정도 '연결 실패'처럼 보인다(로컬 테스트에서 허용 출처 preflight 204·POST 200, 비허용 출처 403 확인).
* **방 만들기 오류 진단 강화:** 서버 `worker.js`는 방(Durable Object) 호출을 `try/catch`로 감싸 오류 시 `{ error:'ROOM_ERROR', detail }`(500, CORS 헤더 포함)을 돌려주고, `getByName` 대신 `idFromName`+`get`을 사용한다. 클라이언트는 방 생성 실패 시 `(HTTP 상태 오류코드: 상세)`를 문구 뒤에 표시한다. 계기: 현장에서 `방을 만들 수 없습니다`(서버 응답은 왔으나 비정상 상태)가 발생하여 원인 확인 필요.
* **서버 진단 기능 추가(v28.3):** `GET /api/health`(최신 Worker 동작·허용 출처·Durable Object 바인딩 여부를 JSON으로 반환), `/api/*`의 알 수 없는 경로는 JSON 404(`NOT_FOUND`, CORS 포함)를 반환. 클라이언트의 방 만들기 실패 문구에는 `(상태코드 응답 본문 일부)`를 표시한다. 계기: 현장에서 `방을 만들 수 없습니다 (404)` 발생 — 본문이 비어 있어 Worker가 아닌 정적 파일/다른 응답으로 처리됐을 가능성.
* **온라인 접속 실물 확인(현장):** Cloudflare 배포 성공(Root directory `online`, `ROOM` 바인딩 확인) 후 방 만들기·입장·편성 자동 전송·준비 완료·`MATCH_START`까지 동작 확인. `workers.dev` 루트 주소는 안내 페이지(`online/public/index.html`)가 정상이며 게임은 GitHub Pages에서 실행. 대기실에서 `MATCH_START` 후 좌석 상태가 `편성 확인 중`으로 남던 표시 오류를 수정(`MATCH_START` 처리 시 방 상태를 BATTLE/ready로 갱신).
* **온라인 전투 P3-1 구현(이동·선회·턴 종료·지휘관 능력·소련 이동 주사위):**
  * **서버:** `online/src/battle.js` 신설(DOM 없음, 난수 `rng(n)` 주입). `createBattle/beginBattle/applyAction`. 처리하는 행동: `UNIT_MOVE`(경로 검증: 출발 위치·상하좌우 인접·빈 칸·중복 없음·길이 ≤ `mov`, 기동 포인트/독일 보너스), `UNIT_ROTATE`(기동 1), `END_TURN`(25턴 초과 시 판정), `ABILITY_USE/ABILITY_SKIP`(독일 버프 반경 3 / 미국 수리 반경 2 → D3 굴림 대기), `DICE_ROLL_REQ`, `MOVE_CHOICE`. 소련은 일반 이동 시 `pending`(`SOV_ROLL` → 3 이상 즉시 이동 / 2 이하 `SOV_CHOICE`), 이미 실패(`sovFailed`)한 전차의 재전진은 주사위 없이 `SOV_CHOICE`(dv 0), 아군 진영 방향(`pathHasHomewardStep`)·선회는 주사위 없음, 내구도 1이면 패널티 이동 불가. 응답은 `EVENTS { seq, events[log|move|rotate|dice], state(전체 상태) }`를 양쪽에 전송(서버→클라이언트 메시지는 요청 수 과금이 없어 전체 상태를 같이 보냄). `MATCH_START`에도 `state`/`events`/`seq` 포함. 재접속 시 `JOINED.room.battle`(전체 상태)로 복구. `room.js`에서 `ACTIONS`를 `onAction`으로 라우팅하고 판정 오류는 `ERROR{code,message}`(`NOT_YOUR_TURN`/`INVALID_PHASE`/`ILLEGAL_ACTION`)로 응답. 테스트: `tools/battle_test.js`(고정 난수 단위 테스트 전부 통과), `tools/bot_client.js`(서버 통합 4b 단계 추가, 전부 통과).
  * **클라이언트(HTML):** `MATCH_START` 시 곧바로 전투 화면(`screen-battle`)으로 이동(연습 모드와 같은 화면·UI 재사용). 입력 가로채기: `executeMove`/`confirmHullRotate`/`endTurn`/`skipCommanderAbility`/지휘관 능력 칸 클릭(`onlineAbilityClick`)이 `online.inBattle`이면 서버로 요청만 보내고, 내 전차만 조작(`canUnitMove` 등에 소유권 검사 추가, 상대 턴엔 버튼 비활성·`내 턴/상대 턴` 표시). 서버 이벤트는 `onlineEnqueue` 작업 큐로 순서대로 재생(`animateUnitAlongPath`/`animateHullTurn`/로그/주사위 모달)한 뒤 `onlineApplySnapshot`(전체 상태 덮어쓰기)로 화면을 맞춘다. 주사위 모달은 `battle.pendingDice.mode='ONLINE'`로 재사용: `SOV_ROLL`/`HEAL_ROLL`은 굴리기 버튼(`onlineRollClick` → `DICE_ROLL_REQ`), `SOV_CHOICE`는 `내구도 -1 하고 이동`/`이동 포기`(`MOVE_CHOICE`). 상대 판정은 로그로만 표시. `전투 포기`는 `FORFEIT` 후 편성 화면으로, 결과 모달에서 온라인 `재경기` 버튼은 숨김(추후). 가상 브라우저 3개 스모크 테스트(독일/소련, 이동·선회·턴 종료·기권·주사위 분기) 통과.
  * **(P3-1 당시 미구현 → 아래 P3-2에서 구현 완료)** 사격·피해·격파·승패·통계, 경전차 비상 회피/선회, 2P 화면 180° 회전, 온라인 재경기. 남은 항목은 P3-2 항목의 "아직 안 된 것" 참조.
  * **배포 시 교체 파일:** `online/src/battle.js`(신규), `rules.js`, `room.js`, `worker.js`. 게임 HTML도 새 버전으로 교체해야 한다(규칙 버전 `RULES_VERSION=1` 동일).

* **온라인 전투 P3-2 구현(사격·피해·격파·승패·통계·경전차 비상 회피/선회·2P 화면 회전·온라인 재경기) — v28 파일에 계속 반영, 규칙 버전 `RULES_VERSION` 1 → 2:**
  * **서버 `battle.js`:** `ATTACK {attackerId,targetId}`(사선·사거리·묶음 규칙 검증: 경전차 2연속 묶음, 독일 버프 경전차 한 묶음 더) → `pending`: 구축전차 대상은 `TD_DODGE_ROLL`(5·6이면 빗나감), 그 외 `PEN_ROLL`(피해 = 관통 + D6 + 1 − 장갑, 0 이하 도탄). `DICE_ROLL_REQ`로 굴리면 결과가 `SHOT_CHOICE`(missed/dv/raw/dmg/side/armor, `opt`=`chain`·`extend`·`end`)로 **저장만** 되고, 피해·사격 포인트·통계·격파는 `SHOT_CHOICE {action:'chain'|'end'}`를 받을 때 적용한다(연습 모드의 "결과 확인" 시점과 동일). `chain`은 앞 발을 반영한 뒤 **다음 발 주사위를 서버가 바로 굴린다**. 격파 시 `destroyed` 이벤트 + 유닛 제거 → `checkVictory`(지휘전차 격파/전멸 → `result {winner,title,plain}`, `gameOver`). 사격이 끝난 경전차(생존)는 `EVASION`(2칸 이내, 턴당 1회, 건너뛰면 소모 아님) → `EVASION_MOVE {path}`/`EVASION_SKIP` → 이동 후 `EVASION_ROTATE`(무료 선회) → `UNIT_ROTATE`/`EVASION_ROTATE_SKIP`. 전차별 통계 `b.stats`(shots·hits·dmgDealt·kills·bounces·dmgTaken, 소련 패널티 −1 포함)를 상태에 포함해 전송. 로그 문장의 좌표·방향은 `⟦p:r,c⟧`/`⟦d:N⟧` 토큰으로 보내고 클라이언트가 화면 기준으로 바꾼다.
  * **서버 `room.js`:** `ACTIONS`에 새 메시지 추가, `GAME_OVER`에 최종 `state` 포함, **재경기**(`REMATCH_REQUEST` → 양쪽 요청 시 `startMatch(room, true)` → `MATCH_START {rematch:true}`, 중간엔 `REMATCH_UPDATE {rematch}` 전송), 결과 단계 퇴장(`LEAVE`/알람 → `leaveAfterResult`: 좌석에 `left` 표시, 남은 쪽에 `OPPONENT_LEFT {afterResult:true}`, 둘 다 나가면 방 삭제), 기권·퇴장한 좌석은 `left`로 보아 재입장·재경기 불가. `publicState`에 `rematch`·`result`·좌석별 `left` 추가. `/api/health` 버전 `v28.4`.
  * **클라이언트(HTML):** 입력 가로채기에 `initiateAttack`(→`ATTACK`), `executeMove`(비상 회피는 `EVASION_MOVE`), `skipCommanderAbility`(비상 회피 건너뛰기), 선회창(비상 선회는 `UNIT_ROTATE`/`EVASION_ROTATE_SKIP`) 추가. `onlineSyncPending`이 `TD_DODGE_ROLL`/`PEN_ROLL`(굴리기), `SHOT_CHOICE`(연속 사격 / 결과 확인 / 다른 대상), `EVASION`·`EVASION_ROTATE`를 처리. 서버가 거절하면 `online.lastState`로 화면(모달·선회창)을 복구. 결과 모달은 서버 `result`를 그대로 표시, `[재경기]`는 온라인에서도 표시되며 상태에 따라 `재경기`/`상대 대기 중…`/`재경기 (상대 요청)`/`재경기 불가`. `[게임 종료]`는 `LEAVE`를 보낸 뒤 통계 화면으로 이동(통계는 서버 값, 내 쪽이 왼쪽·`(나)/(상대)` 표기).
  * **2P 화면 180° 회전(B-1절 구현):** `viewFlip/toView/toModel/viewDir`(온라인 전투·`seat===2`에서만 작동). **보드 DOM 순서는 기준 좌표(`r*10+c`) 그대로 두고 칸에 CSS `order`만 `(9-r)*10+(9-c)`로 지정**하므로 `board.children[r*10+c]`를 쓰는 기존 애니메이션/경로 코드가 그대로 맞는다. 변환을 끼운 곳: 차체 정면 변·마크 회전각(`hull-${viewDir}`), 이동·선회 애니메이션의 방향, 포인터→칸(`boardCellFromEvent`), 경로 그리기 화살표, 선회창 현재 방향/버튼(눌린 화면 방향을 기준 방향으로 되돌려 전송), 로그의 좌표·방향 토큰(`onlineFmtLog`), HUD `(나)`, 상세 카드 `아군/적군`(내 좌석 기준).
  * **테스트:** `node tools/battle_test.js`(사격·회피·연속 사격·격파·승패·비상 회피·통계 포함 81개 검증), `node tools/bot_client.js`(서버 통합: 재경기·퇴장 포함). 클라이언트는 jsdom으로 두 창을 서버에 붙여 회전·로그 변환·사격/회피/선회 UI·재경기·통계 화면·실제 사격 흐름을 확인했다.
  * **배포 시 교체 파일:** 서버 `online/src/` 전체(`battle.js`, `room.js`, `rules.js`, `worker.js`)와 게임 HTML **둘 다** 새 버전으로 교체해야 한다(한쪽만 올리면 `VERSION_MISMATCH` 안내가 뜸).
  * **아직 안 된 것:** 온라인 국가룰 설명 문구의 "화면 아래쪽" 표기(아래 P3-3 참조), 전투 중 화면 꺼짐 방지(Wake Lock). (편성 화면 2P 미리보기 회전과 상대 턴 관전 연출은 P3-3에서 구현)
* **P3-3 구현(편성 화면 2P 미리보기 180° 회전 + 상대 턴 관전 모달) — v28 파일에 계속 반영, 서버 변경 없음(규칙 버전 2 유지):**
  * **편성 화면 2P 미리보기 회전:** `deployFlip()`(= `editingPlayer === 2`). `renderDeployBoard`가 **DOM을 화면 순서로** 만든다(화면 `vr,vc` → 기준 `r = rows[1]-vr`, `c = 9-vc`). 따라서 드래그 코드의 `board.children[row*10+col]`은 그대로 맞고, `deployCellFromPoint`만 화면 칸 → 기준 좌표로 변환한다(`row/col`은 화면 칸 번호, `r/c`는 기준 좌표). 저장 좌표(`deployedUnits`, 온라인 참가 편성 `onlineFormationFor`)는 기준 좌표 그대로. 2P 칸 번호 표기는 화면 기준(1P와 같은 `9-1`~`10-10`), 안내 문구는 "2P 시점의 맨 아래 두 줄(전장 기준 1~2행)". **연습 모드에서도 편성 화면은 2P 탭에서 회전해서 보이지만, 연습 모드 전투 화면은 회전하지 않는다**(온라인 전투만 회전).
  * **상대 턴 관전 모달:** 서버 변경 없이 기존 `EVENTS.state.pending`(양쪽 모두에게 전송됨)과 `dice` 이벤트를 이용한다. `onlineSyncPending`이 상대 좌석의 `*_ROLL`/`*_CHOICE` 대기를 만나면 `onlineSyncWatch`로 같은 `#diceModal`을 **조작 버튼 없는 관전 모드**(`onlineWatchShell`: 주 버튼 숨김, `[화면 숨기기]`만 표시)로 띄운다. 단계별 표시: 조준(`상대 [A] → 내 [B]` + 노출 장갑 면) → 회피 판정(구축전차) → 관통 판정(계산식·예상 피해) → 주사위 연출(상대가 굴린 `dice` 이벤트 때 700ms 굴림 후 결과) → 결과(`관통/도탄/빗나감` + "상대가 연속 사격을 할지 결정하는 중…") → 연속 사격이면 다시 굴림 연출 반복. 소련 이동 판정/미국 수리(D3)/내구도 −1 선택 대기도 같은 방식. `onlineDiceEvent`는 내 주사위·상대 주사위를 모두 처리(`mine` 구분, 문구의 적/내 전차 표현만 다름). 관전 모달은 상대 연결이 불안정해도 갇히지 않도록 `[화면 숨기기]`(`online.watchHidden` = 해당 단계 키, 다음 단계에서 자동 재표시)와 `OPPONENT_DISCONNECTED` 시 자동 닫기를 둔다. `onlineRollClick`은 내 좌석이 아닌 대기에서는 무시.
  * **테스트(jsdom 두 창 + 로컬 서버):** 2P 편성 판 칸 번호·저장 좌표·드래그 드롭 좌표 변환, 상대 사격 시 관전 모달 표시·주사위 클릭 무시·숨기기·결과 표시·연속 사격 때 굴림 연출·종료 후 모달 닫힘.
  * **국가룰 문구 "화면 아래쪽" 현황:** `NATION_RULE_INFO['소련']`(편성 화면 국가 규칙 설명)에는 현재 "아군 진영 방향(1P는 아래, 2P는 위)"가 그대로 들어 있다. 연습 모드 전투에서는 맞지만 온라인 전투(2P 화면 회전)에서는 양쪽 모두 아군 진영이 화면 아래쪽이므로 B-1절의 "아군 진영 방향(화면 아래쪽)" 표기가 필요하다. 문구 확정 후 반영 예정.
* **P3-4 버그 수정(온라인) — v28 파일에 계속 반영, 서버 변경 없음:**
  * **지휘관 능력 건너뛰기가 첫 턴 이후 먹통:** `onlineApplyButtonState`가 상대 턴에 `btnEndTurn/btnSkipAbility`를 끄기만 하고, 내 턴이 되어도 다시 켜지 않았다(1P 첫 턴만 처음부터 켜져 있어 정상). 내 턴에는 연출 중(`battle.animating`)이 아니면 두 버튼을 켜도록 수정. 공격/선회 버튼은 기존대로 `updateDetailPanel`이 선택 상태에 따라 결정.
  * **모바일에서 비상 회피 경로를 드래그하면 화면이 스크롤됨:** 모바일 스크롤 차단은 `renderBoard`가 경로 시작 칸에 붙이는 `.draw-start`(`touch-action: none`)에 의존한다. 그런데 `onlineRefreshUi`가 `renderBoard()`를 `onlineSyncPending()`(판정 모달 닫기)보다 **먼저** 호출해서, 사격 결과 모달이 아직 열려 있는 상태(`battle.pendingDice`)로 `getDrawContext()`가 `null`이 되어 비상 회피 시작 칸에 클래스가 붙지 않았다(PC는 터치 스크롤이 없어 증상 없음, 연습 모드는 모달이 없어 정상). 호출 순서를 `onlineSyncPending()` → `renderBoard()`로 바꾸고, 경로를 그리는 동안(`pathDraw.active`) `touchmove`를 `preventDefault`하는 비패시브 리스너를 보강했다.
  * **교훈/규칙:** 온라인에서 보드 렌더 결과가 `battle.pendingDice`(모달 열림 여부)에 의존하는 코드가 생기면, 항상 **모달 상태를 먼저 맞춘 뒤 `renderBoard()`** 를 호출할 것.
  * **검증:** jsdom 두 창 + 로컬 서버로 2P 첫 턴·1P 두 번째 턴 건너뛰기 클릭, 비상 회피 시작 칸 `draw-start` 개수(수정 전 0칸 → 수정 후 5칸), 경로 그리기 중 `touchmove` 차단을 확인(기존 시나리오 전체 회귀 통과).
  * **"아무 동작도 안 하면 턴 종료가 안 됨"(온라인):** 위 건너뛰기 버그와 **같은 원인**이다. 내 턴이 와도 `btnEndTurn`이 꺼진 채로 남아(`disabled=true`) 클릭이 무시되었고, 이동·선회 연출이 한 번 돌아야(`setActionLock(false)`) 우연히 켜졌다. 위 수정(내 턴 버튼 재활성화)으로 해결. 방어 코드로 `setActionLock(false)` 직후에도 `onlineApplyButtonState()`를 다시 호출해 내 턴/상대 턴 기준으로 버튼을 맞춘다. 검증: 실제 버튼 클릭으로 6턴 연속 무행동 종료, 사격·관전 모달·이동 연출 이후 종료 모두 통과(수정 전 파일은 2P 첫 턴에서 `disabled=true`로 실패).

**■ v29 — 듀토리얼 버튼 · 편성 화면 정리 · 2P 편성 자동 배치/표기 (현재 버전 · v28 온라인 작업 위에 이어서 작업, 서버 변경 없음)**
* **타이틀 화면:** `게임 시작` 아래에 `듀토리얼` 버튼 추가(같은 `.intro-start-btn`, 등장 지연 0.9초). 클릭하면 `openTutorialNotice()` → 안내 모달 `듀토리얼 기능은 준비 중입니다.` (듀토리얼 본 기능은 아직 없음).
* **편성 화면 상단 버튼 박스:** `연습 모드`/`온라인 대전` 버튼 줄(`.deck-top-row`)을 `.panel.deck-top-panel`로 감쌌다. 박스 안쪽 여백은 다른 박스와 같은 `.panel` 공통값(12px), 화면 간격은 `.screen.active`의 `gap: 10px`을 그대로 쓰므로 기존 바깥 여백(`margin-bottom:12px`)은 제거했고 버튼 사이 간격은 1P/2P 탭 줄과 같은 6px, **버튼 높이는 1P/2P 탭(`.player-tab`)과 같은 34px**(기존 52px).
* **1P/2P 탭 아래 설명 줄 간격(모바일):** 이모지(👑)가 든 줄만 줄 높이가 커지던 문제. 해당 `<p>`를 `.deck-desc`(`line-height: 1.6` 고정)로 바꾸고 이모지를 `<span class="emo">`(`line-height: 0`)로 감싸 줄 높이에 기여하지 않게 했다. (`line-height: normal`일 때 이모지 대체 폰트의 높이가 그 줄 높이를 키우는 것이 원인.)
* **2P 편성 자동 배치 순서:** `defaultSlotsFor(2)`가 행만 뒤집고 열은 그대로여서, 180° 회전된 2P 화면에서는 1P와 좌우가 반대 순서로 채워졌다. **행·열 모두 뒤집도록**(`{r: 9 - s.r, c: 9 - s.c}`) 바꿔 **화면 기준으로 1P와 완전히 같은 순서**가 된다(예: 7번째 전차는 1P 전장 `10-5`, 2P 전장 `1-6` — 화면에서는 둘 다 맨 아래줄 같은 칸). 슬롯이 모두 찬 뒤의 대체 탐색도 화면 순서(위→아래, 왼쪽→오른쪽)로 통일. 저장 좌표(전장 기준)와 온라인 편성 변환은 변경 없음.
* **2P 편성 문구/좌표 표기(P3-3 변경분 되돌림):** 제목은 `초기 진형 배치 미리보기 (전장 최상단 2줄: 1~2행)`, 설명은 `맨 위 두 줄(1~2행)`으로 되돌리고 `2P 시점`·`180° 회전` 문구는 삭제. 타일 좌표는 전장 기준 행-열 번호 `1-1~2-10`(180° 회전 표시라 화면 왼쪽 위가 `2-10`, 오른쪽 아래가 `1-1`)이며 1P는 기존대로 `9-1~10-10`. 판 자체(2P 미리보기 180° 회전, 드래그 좌표 변환)는 그대로.
* **검증:** jsdom으로 버튼·모달·박스 구조, 2P 자동 배치 순서(1P와 화면 기준 일치), 라벨 20개(1-1~2-10), 기물 표시 칸, 저장 좌표 확인. 온라인 전체 회귀(방 생성~전투~재경기, 관전 모달, 턴 종료) 통과. 모바일 줄 간격은 CSS 수정이라 실제 폰에서 확인 필요(jsdom은 레이아웃 계산을 하지 않음).
* **v29 추가 수정 — 편성 한도 문구 삭제 · 배치 한도 메시지 · 지휘전차 표시 방식 변경(왕관 → 색+문구):**
  * **편성 한도 문구 삭제:** 편성 화면의 `rosterInfo`("○○ 편성 한도(최대 N대): 중전차 3 · …") 요소와 채우는 코드를 모든 국가에서 삭제. (`NATION_ROSTER`/`nationMaxUnits` 자체는 한도 검사에 계속 사용.)
  * **배치 한도 메시지:** `addTankToDeploy`가 병과 한도를 **먼저** 검사하고 `⚠️ 편성 제한` 모달에 `"{전차 이름}은(는) 최대 {1/2/3}대까지 배치할 수 있습니다."`를 표시(전차 이름은 `TANK_DB`의 `name`, 한도는 `NATION_ROSTER[국가][병과]`). 국가 전체 한도 메시지("○○은(는) 전차를 최대 N대까지…")는 병과 한도의 합이라 사실상 안전장치로만 남고, 기존 `병과 제한` 모달 제목은 `편성 제한`으로 통일. 조사는 요청대로 문자 그대로 `은(는)`.
  * **왕관 이모지(👑) 전부 삭제:** 편성 설명, `지휘전차 지정` 버튼(지정 모드 문구 포함), 편성판 기물, 전투 보드 기물, 상세 카드, HUD 배지(`1P 지휘전차`/`2P 지휘전차`, 온라인은 `(나)` 유지), 통계 카드, `지휘전차 미지정` 모달 제목, 전투 로그(`🔥 지휘전차 [이름] 격파됨!` — 연습 모드 클라이언트와 **온라인 서버 `battle.js` 로그 문구 모두**). CSS `.cmd-crown`/`.fixed-crown` 삭제.
  * **지휘전차 색:** 1P 옅은 하늘색(`#cdebfd→#94cef2`), 2P 옅은 분홍색(`#fde0e8→#f4aabf`) 그라데이션. 전투 보드는 `.unit.p1.commander`/`.unit.p2.commander`, 편성판은 `.deploy-unit.commander.cmd-p{editingPlayer}`(2P 탭에서는 분홍). 기존 금색 발광(`box-shadow`)과 차체 방향 노란 테두리는 유지. 밝은 바탕에서 병과 마크가 보이도록 마크 색(`color`)을 어둡게, 마크 속 줄은 CSS 변수 `--mark-bar`(기본 `#181a17`, 지휘전차는 밝은 색)로 바꿨다(`getClassMarkSvg`의 줄 `stroke`가 `style="stroke:var(--mark-bar,#181a17)"`). 편성판 일반 기물은 1P 탭 파란색, **2P 탭에서는 실제 전투와 같은 빨간색**(`.deploy-unit.p2` = `.unit.p2`와 같은 `#752d2d→#521e1e`, 테두리 `#e66a6a`; 편성판 기물에 `p{editingPlayer}` 클래스를 붙임. 지휘전차만 분홍). 편성판 기물은 위쪽 3px 노란 테두리가 차체 정면 표시이므로, 색 지정은 `border-color` 대신 오른쪽·아래·왼쪽 변만 지정해 위쪽 노란색을 덮지 않는다.
  * **`(지휘전차)` 문구:** 전투 상세 카드의 전차 이름 오른쪽, 통계 카드의 전차 이름 오른쪽에 `<span class="cmd-tag">(지휘전차)</span>` 표시(`.cmd-tag`는 `font-size: inherit; font-weight: inherit`로 전차 이름과 같은 크기·굵기).
  * **서버:** `online/src/battle.js`의 격파 로그에서 👑 제거(동작 변화 없음, 규칙 버전 2 유지). 압축 파일은 `online_server_v29.zip`으로 올림.
  * **검증:** jsdom으로 국가 3개 × 병과 4개의 한도 메시지(전차 이름·한도 값), 편성판 1P/2P 지휘전차 클래스, 전투 보드/상세 카드/HUD/통계의 문구·이모지, 온라인 회귀 전체를 확인. 색상의 실제 가독성(밝은 바탕 위 어두운 마크)은 실제 화면에서 확인 필요.

**■ v30 — 편성 화면 모드 버튼 개편 (전차 마크·2줄 버튼·하단 고정·끊김 없는 전환)**
* **배경:** 편성 화면의 `연습 모드`/`온라인 대전` 버튼이 시작 버튼처럼 느껴지지 않는 문제. 두 버튼은 **같은 크기·같은 황동 스타일을 유지**(메인/보조 위계 없음)하고 아이콘·배치·연출만 바꿨다.
* **2줄 버튼:** 높이 68px(`.deck-top-row .ctrl-btn`), 세로 배치(`.mode-btn { flex-direction: column }`)로 **위에 측면 전차 SVG 마크**(`.tank-ico`, 30×19px, 차체·포탑·포신 `currentColor`=어두운 색, 전륜 4개 황동색), **아래에 문구**. `연습 모드`는 전차 1대, `온라인 대전`은 마주 보는 전차 2대(두 번째 `.flip` = `scaleX(-1)`). 구조: `<button class="ctrl-btn primary mode-btn"><span class="mode-icon">…</span><span class="mode-label">…</span></button>`. 양끝 리벳은 `::before/::after`.
* **하단 고정 바:** 버튼 행(`.deck-top-row`)을 `<main>` 안의 `#deckBottomBar`(`position: fixed; bottom: 0; z-index: 90`, 패널 배경색·위쪽 테두리·그림자, `env(safe-area-inset-bottom)` 반영)에 둔다. **편성 화면에서만 표시**: `showScreen()`이 `body.on-deck`를 토글하고 `body.on-deck #deckBottomBar { display: block }`. 내용이 바에 가리지 않도록 `body.on-deck main { padding-bottom: calc(92px + safe-area) }`. **z-index 순서: 바 90 < 모달 배경(`.modal-overlay`) 100 < 화면 전환 막(`#modeFade`) 150 < 편성 드래그 복제본 200** — 안내 모달이 뜨면 바도 다른 화면과 같이 어두워진다(바를 120으로 뒀을 때 모달 배경 100보다 위라 바만 어두워지지 않던 버그 수정). **바 위에서 누른 채 드래그해도 페이지가 스크롤되지 않게** `#deckBottomBar, #deckBottomBar *`에 `touch-action: none; user-select: none; -webkit-touch-callout: none`을 주고, 지원이 불완전한 환경 대비로 바에 `touchmove`·`wheel`(`passive:false`)·`dragstart`의 `preventDefault`를 걸었다(바 밖 스크롤은 영향 없음). (기존 `.deck-top-panel` 박스는 삭제.)
* **편성 화면·바의 페이드(이동 없이 투명도만):** 편성 화면(`#screen-deck.entering`)과 하단 바(`body.on-deck #deckBottomBar`)는 아래에서 올라오는 `screenIn` 대신 **투명도만 0→1로 바뀌는 `deckFadeIn 0.38s ease-out`** 을 같이 쓴다(인트로→편성, 전투/로비→편성 모두). 다른 화면(전투·로비 등)은 공용 `screenIn`을 쓰며, 이 키프레임도 이제 투명도만 바꾼다(이동 없음). 편성 화면을 떠날 때는 `showScreen()`이 `body.deck-leaving`을 붙여 바도 같은 `screenOut 0.22s`로 함께 사라지고(reveal에서 제거), `prefers-reduced-motion`이면 모두 애니메이션 없음.
* **페이드인 중 버튼 뒤 비침 방지:** 바 전체 투명도가 낮은 동안 뒤의 편성 화면 내용이 버튼·바 배경 사이로 비치던 문제. `body.on-deck:not(.deck-leaving)::after`로 바 자리(높이 `calc(85px + safe-area)`, z-index 89)에 **배경색(`--bg-dark`)과 같은 불투명 받침**을 깔아 둔다(배경색이라 눈에 띄지 않고, 바가 그 위에서 페이드인). 나갈 때(`deck-leaving`)는 받침을 빼서 기존 페이드아웃 모습 유지. **바 높이(패딩 8+8, 버튼 68, 테두리 1 = 85px)를 바꾸면 이 받침 높이도 같이 바꿔야 한다.**
* **테두리를 따라 달리는 불빛(그라데이션 꼬리):** 두 모드 버튼 첫 자식에 `<svg class="mode-glow">`(사각형 `<rect>` **15겹**, `pathLength="100"`, 테두리 4px 중 안쪽 2px만 보임). **둘레를 따라 `stroke-dashoffset`을 일정 속도로 흘려** 불빛이 모서리에서도 같은 속도로 지나간다(초기 버전의 회전하는 `conic-gradient` 쐐기는 모서리에서 선속도가 빨라져 폐기). **그라데이션 방식:** SVG 선에는 길이 방향 그라데이션이 없어서, **길이가 1%씩 다른 15겹(1%~15%)의 머리를 맞춰 겹치고 겹칠수록 불투명도가 쌓이게** 했다. 꼬리 끝은 가장 긴 겹 하나만 덮어 옅고, 머리로 갈수록 덮는 겹이 늘어 밝아진다(누적 불투명도 0.03 → 0.98, 지수 1.3으로 꼬리를 부드럽게). 3겹 버전은 단계가 눈에 띄어 폐기. **전체 길이는 둘레의 15%**, 한 바퀴 3.8초 선형 무한 반복, 선 끝은 `stroke-linecap: butt`(round면 겹마다 끝이 번져 그라데이션이 왜곡됨). **겹별 값은 HTML의 인라인 `style`에 있다**(`stroke-dasharray: L 100-L; stroke-opacity: a; animation-delay: -X s`). 모든 겹이 **같은 키프레임 `modeGlowRun`(offset 100→0)** 을 쓰고, 머리를 맞추는 것은 지연 시간으로 한다(겹 길이 L의 지연 = `-(15 - L)/100 × 3.8초`, 두 번째 버튼은 거기에 `-1.9초`를 더해 반 바퀴 어긋나게 함). 겹별 불투명도는 누적값이 `0.98 × (k/15)^1.3`이 되도록 `a_k = 1 - (1-c_k)/(1-c_{k-1})`로 계산(긴 겹부터 0.029, 0.044, 0.053 … 0.808). 문구·아이콘 `z-index:1`, 리벳 `z-index:2`, `prefers-reduced-motion`이면 `.mode-glow` 숨김. **주의: 키프레임 안에 `var()`/`calc()`를 쓰면 일부 모바일 브라우저(실기기에서 확인)에서 애니메이션이 적용되지 않고 불빛이 한 자리에 멈추므로 쓰지 말 것.** **조절:** 전체 길이 N%를 바꾸려면 겹 수를 N개(길이 1~N%)로 하고 겹별 불투명도·지연을 위 공식으로 다시 계산해 인라인 `style`을 새로 만들어야 한다(두 버튼 각각). 속도는 CSS의 `3.8s`와 지연 계산의 `T`를 함께 바꿀 것. 모서리 둥글기는 `rx="4"`(버튼 `border-radius` 4px와 맞출 것).
* **누르는 연출(`launchMode(btn, kind)`):** ① **편성이 완성된 경우** — 누르는 즉시 버튼이 2px 눌리고(`.pressing`) 리벳이 빛나며(진동 12ms, 지원 시) 막(`#modeFade`)이 한 번에 완전 불투명(`--bg-dark`)으로 0.3초간 어두워진다. 완전히 덮인 310ms 시점에 `screenSwapInstant = true`로 `go()`를 실행해 **지연·애니메이션 없이 즉시 화면 교체**(`showScreen`의 `instant` 경로: `leaving` 지연 생략, `entering` 미부여), 곧바로(두 프레임 뒤) 막이 0.42초간 걷힌다. `연습 모드` → `applyDeckToBattle()`(→ `#screen-battle`), `온라인 대전` → `openOnlineFromDeck()`(→ `#screen-online-lobby`, 방 만들기 화면). ② **편성 미완성인 경우**(`deckReadyFor(kind)` 사전 검사 실패: 전차 없음·지휘전차 미지정) — 화면 전환·막 없이 **눌림·리벳 빛·진동은 똑같이** 보여준 뒤 130ms 후 기존 함수가 안내 모달·탭 이동을 처리하고, 260ms에 버튼이 원상복구. `modeLaunchBusy`로 연타 방지. `prefers-reduced-motion` 설정 시 연출 없이 즉시 실행.
* **진형 배치 저장 버튼:** 💾 아이콘 삭제(`진형 배치 저장`). 저장 완료 모달 제목의 `💾 저장 완료`는 그대로 둠.
* **버전:** 파일/`<title>` v30, 인트로 표기 `v3.0`. 서버·규칙 변경 없음(`RULES_VERSION` 2 유지, `online_server_v29.zip` 그대로 사용). (작업 중 임시로 v31까지 올렸던 내용을 모두 v30으로 통합해 저장함.)
* **수정 이력(같은 v30 안에서):** ① 바 위 드래그 시 전체 화면이 스크롤되던 문제 → 위 `touch-action` 등으로 차단 ② 모드 버튼 → 안내 모달 시 바가 어둡게 처리되지 않던 문제 → 바 z-index를 모달 배경 아래(90)로 조정 ③ 편성 화면 등장 시 위로 올라오던 이동 제거(페이드만) ④ 페이드인 중 버튼 뒤로 화면이 비치던 문제 → 불투명 받침 ⑤ 모드 버튼 테두리 불빛 모션 추가. ⑥ 불빛을 둘레 따라 일정 속도로 달리는 방식으로 교체하고 길이 연장(모서리 가속 제거) ⑦ 공용 `screenIn` 키프레임에서 `translateY(14px)` 제거 → **모든 화면이 위로 올라오는 이동 없이 페이드인/아웃만**(편성 화면·바의 `deckFadeIn`과 동작 동일). ⑧ 불빛이 한 자리에 멈추던 문제(키프레임의 `var()`/`calc()` 미적용) → 레이어별 고정 숫자 키프레임으로 교체. ⑨ 불빛 3겹이 너무 길다는 피드백 → **3겹 모양은 유지하고 전체 길이를 한 겹 길이(34% → 11%)로 축소**(중간에 한 겹만 남기는 것으로 오해해 한 번 되돌림). ⑩ 3겹의 단계가 끊겨 보인다는 피드백 → **15겹 그라데이션(전체 길이 15%)** 으로 교체.
* **검증(jsdom):** 바가 편성 화면에서만 표시, 버튼 구조(마크 → 문구), 저장 버튼 문구, 편성 화면·바 등장 애니메이션이 `deckFadeIn`(다른 화면은 `screenIn` 유지), 불빛 SVG 2개(각 rect 15겹, 길이 1~15%)·단일 키프레임 `modeGlowRun` 적용, 모든 겹의 머리 위치 일치(오차 0), 꼬리→머리 누적 불투명도 0.03→0.98 단조 증가, `screenIn`이 투명도만 바꾸는지, 바 z-index(90) < 모달 배경(100) 및 `touchmove`/`wheel`이 바 위에서만 `preventDefault`됨(바 밖은 영향 없음), 안내 모달 표시 확인, 편성 완성 시 연습 → `screen-battle`·온라인 → `screen-online-lobby`(이동 시점에 `entering`/`leaving` 없음), 편성 미완성 시 눌림 모션 후 모달·상태 복구, 편성 화면 복귀 시 바가 화면과 같은 `screenIn`, 떠날 때 `screenOut`, 연타 무시, 페이지 오류 없음 확인. **고정 바의 실제 위치·높이·안전영역, 전환·페이드의 체감, 전차 아이콘 크기는 실제 폰에서 확인 필요.**

**■ v30 추가 — 모드 선택 탭 · 출격 버튼 1개 · 자동 편성** (위 v30 항목의 "두 모드 버튼(연습 모드/온라인 대전)" 설명 중 버튼 수·문구·`launchMode(btn, kind)` 관련 부분은 이 항목으로 대체됨. 불빛·고정 바·전환 연출·z-index 등 나머지는 그대로 유효)
* **모드 선택 탭:** 편성 화면 첫 패널 맨 위 `#modeTabRow`에 `2인 연습 | AI 대전 | 온라인 대전`(`.mode-tab`, 선택 시 황동색 채움). 상태는 `playerState.mode`(`'practice'|'ai'|'online'`, 기본 `practice`), 변경은 `setPlayMode(mode)`, 화면 반영은 `updateModeUI()`(초기화 시에도 1회 호출). **모드는 화면 표시와 [출격] 동작만 바꾸고 편성 데이터(`decks`/`formations`)는 건드리지 않는다** → 어떤 모드로 바꿔도 1P·2P의 편대1~3 세팅은 그대로(jsdom으로 모드 전환 왕복 후 전체 편대 스냅샷 동일 확인).
  * **2인 연습:** 기존 편성 화면과 동일(1P/2P 탭). 출격 → `applyDeckToBattle()`(1P·2P 양쪽 편성 검사 후 `#screen-battle`).
  * **AI 대전:** 2P 탭 문구가 `2P (AI)`(2P 편성은 그대로 가능). 출격 → (v30에서는 준비 중 모달만 표시했으나 **v31에서 실제 AI 전투 구현**, 아래 v31 항목 참조).
  * **온라인 대전:** `#tabP2`에 `.hidden-by-mode`(`display:none`)를 붙여 **1P 탭만 남김**. 편집 중이던 플레이어가 2P면 `switchEditingPlayer(1)`로 현재 편성을 보관한 뒤 1P로 전환. 출격 → `openOnlineFromDeck()`(1P 편성으로 `#screen-online-lobby`).
* **출격 버튼 1개:** 하단 바의 `연습 모드`/`온라인 대전` 2버튼을 `#btnLaunch` 1개(전체 너비)로 대체. 구성: 불빛 SVG + 전차 마크(`#launchIcon`: 2인 연습·AI 대전은 1대, 온라인 대전은 마주 보는 2대 — `updateModeUI()`가 교체) + `출격`(`.mode-label`) + 현재 모드 이름 작은 글씨(`#launchSub`, `.mode-sub`). `launchMode(btn, kind)`는 `kind` 생략 시 `playerState.mode`를 쓰고, `ai` 또는 편성 미완성이면 화면 전환·어둠 막 없이 눌림 모션 후 모달, 그 외에는 기존 연출(어두워짐 → 즉시 교체 → 걷힘). 바 높이 68px 유지(받침 높이 85px 그대로).
* **자동 편성 버튼:** `진형 배치 초기화`/`진형 배치 저장` 아래 `#btnAutoDeploy` `현재 선택된 국가로 자동 편성`(2칸 전체 너비, `.auto-deploy-btn`, 푸른 계열). `autoDeployCurrentNation()`: 현재 편집 중인 플레이어·편대에 **선택된 국가 프리셋**(`AUTO_DEPLOY_PRESETS`)을 적용해 전차 전부와 지휘전차까지 한 번에 편성(기존 배치는 덮어씀, 확인 창 없음). 모드·1P/2P 무관. 2P는 `(9-r, 9-c)`로 180° 뒤집어 1P와 같은 모양(`defaultSlotsFor`와 같은 규칙). 적용 후 `commitCurrentDeck()` + `renderGarage()`. 저장(`진형 배치 저장`)은 별도.
* **국가별 프리셋(1P 기준 좌표, r=8 최전방 줄 / r=9 후방 줄, 병과 한도 전부 충족):**
  * 독일 7대 — 전방: 2호전차(8,2) 티거I(8,3) 판터D(8,5) 티거I(8,6) / 후방: **판터D 👑(9,4)** 야크트판터(9,3)(9,6)
  * 미국 7대 — 전방: 셔먼(8,3) 퍼싱(8,4) 셔먼(8,6) 스튜어트(8,7) / 후방: **셔먼 👑(9,5)** 헬캣(9,3)(9,6)
  * 소련 10대 — 전방: BT-7(8,1) T-34/85(8,2) IS-2(8,3)(8,4)(8,5) T-34/85(8,6) BT-7(8,8) / 후방: **T-34/85 👑(9,4)** SU-100(9,3)(9,5)
  * **설계 원칙:** ① 중전차·중형전차는 최전방(장갑 두껍고 HP 높음), ② 구축전차(HP 4·장갑 약함·사거리 4)는 중전차 바로 뒤 후방에서 앞줄 너머로 사격, ③ 경전차(기동 3)는 좌우 끝에서 측면 기동·정찰, ④ **지휘전차는 후방 줄 중앙**(격파 시 패배이므로 앞줄 뒤에서 보호, 중형전차 사용). 독일 버프(3칸)·미국 회복(2칸) 범위 안에 아군 전원이 들어오도록 검증(체비쇼프 거리 독일 최대 2, 미국 최대 2). 소련은 지휘전차 능력이 없어 가장 안전한 후방 중앙에 둠.
  * **수정 방법:** `AUTO_DEPLOY_PRESETS[국가] = { commander: units 배열 인덱스, units: [{tankId, r, c}] }`. 병과별 대수는 `NATION_ROSTER` 한도와 같아야 하고 r은 8~9, 칸 중복 금지(검증 로직은 `sanitizeSavedDeck`과 같은 조건).
* **검증(jsdom):** 프리셋 3개의 병과 한도·칸 중복·지휘전차 후방 위치, 자동 편성 버튼 위치(저장 버튼 바로 뒤), 출격 버튼 1개·`출격` 문구, 모드별 2P 탭 표시(`2P`/`2P (AI)`/숨김)·마크 개수·모드명, 1P 편대1~3(독일/미국/소련 자동)과 2P 편대의 자동·수동 편성이 모드 전환 왕복 3종 후에도 동일, 2P 자동 편성 = 1P 프리셋 180° 뒤집힘, AI 모드 2P 편집 후 온라인 전환 시 1P 강제 전환(데이터 불변), 모드별 출격(2인 연습→전투, 온라인→방 만들기, AI→준비 중 모달·화면 이동 없음), 편성 미완성 모달, 페이지 오류 없음. **실제 폰에서의 탭·버튼 배치와 프리셋이 실제 대전에서 균형 잡혀 보이는지는 직접 확인 필요.**

**■ v31 — AI 대전 구현 (서버 없이 2P를 AI가 조종)** — 파일 `armor_chess_1946-v31.html` (인트로 표기 `v3.1`). 서버(`online_server_v29.zip`)는 변경 없음. AI **편성**(AI의 덱을 자동으로 정하는 기능)은 이번 범위에서 제외: 2P(AI) 덱은 사람이 2P 탭에서 직접 편성하거나 `현재 선택된 국가로 자동 편성` 버튼을 쓴다.
* **전체 구조 — "로컬 방" 방식:** AI 대전은 새 전투 화면을 만들지 않고 **온라인 대전의 전투 화면·연출·판정 모달을 그대로 재사용**한다. 다만 서버(WebSocket) 대신 페이지 안의 규칙 엔진이 방 역할을 한다. 사람은 1P 좌석, AI는 2P 좌석.
  * `LocalEngine`(`LOCAL_ENGINE_BEGIN~END` 블록): **서버의 `online/src/rules.js + battle.js`를 그대로 복사**(import/export만 제거, IIFE로 감쌈). 규칙·주사위·사격·소련 이동 주사위·지휘관 능력·비상 회피까지 서버와 100% 같은 로직으로 판정(`RULES_VERSION` 2). **서버 규칙을 바꾸면 이 블록도 갱신해야 한다**: `tools/embed_local_engine.py <html> <online폴더>` 실행(`--check`로 동일성 확인). 연습 모드(2인)의 기존 오프라인 엔진(`initBattle` 등)은 그대로 별개로 남아 있다.
  * `ArmorAI`(`ARMOR_AI_BEGIN~END` 블록): AI 정책. `decide(b, seat, level, mem)` → 다음에 보낼 메시지 1개 `{msg, ui:{actor,target,kind}}`. 엔진의 `rawTargets/canAttack/canMove/canRotate/hitAspect/evasionCells` 등을 그대로 써서 **엔진이 거절할 행동을 만들지 않는다**.
  * 컨트롤러(`localAi`, `startAiBattle`, `localAiSend`, `localAiAfter`, `localAiTick` …): 서버 `Room`의 역할. 사람의 행동은 `onlineSend(obj)` → (`online.local`이면) `localAiSend()`가 `LocalEngine.applyAction(b, 1, …)`로 처리하고, 결과를 서버와 같은 형식의 메시지(`MATCH_START` / `EVENTS` / `GAME_OVER` / `ERROR`)로 `onlineHandle()`에 넘긴다(상태는 JSON 복사본). 재경기(`REMATCH_REQUEST`)는 AI가 항상 수락해 즉시 `MATCH_START{rematch:true}`. 기권/나가기(`FORFEIT`/`LEAVE`)는 AI 정지. `online.local = true`일 때만 이 경로를 쓰며 `onlineCleanup()`(전투 포기·통계 화면 이동·종료 시 호출)이 `localAiStop()`과 `online.local = false`로 정리한다. `online.active`는 false로 두므로 온라인 재접속 로직(`visibilitychange` 등)과 충돌하지 않는다.
* **흐름:** 편성 화면 모드 탭 `AI 대전` 선택 → 1P·2P(AI) 편성(필수, 미완성이면 `startAiBattle`이 안내 모달·해당 탭 이동) → `출격` → 기존 연출(어두워짐→즉시 교체→걷힘)로 전투 화면. 시작 시 `MATCH_START`를 **동기로** 전달해 화면 교체가 어둠 막이 덮인 구간 안에서 이뤄진다. 전투 로그 첫 줄은 `AI 대전 · {난이도}`.
* **난이도 UI:** AI 대전 모드에서만 모드 탭 아래 `AI 난이도 | 쉬움 | 보통 | 어려움`(`#aiLevelRow`, `playerState.aiLevel`, 기본 보통, `localStorage['armorChess1946.aiLevel']`에 기억). 출격 버튼 부제는 `AI 대전 · 보통`. 설정/전투 중 변경은 `setAiLevel(level)`(전투 중 변경은 다음 전투부터).
* **전투 화면 표시:** AI 턴에는 턴 표시가 `2P 턴 (🤖 AI 생각 중…)`, HUD 배지가 `2P (AI) 지휘전차`. AI가 움직이거나 쏘기 직전 해당 기물에 **노란 강조(`.unit.ai-actor`)**, 사격 대상에 **붉은 강조(`.unit.ai-target`)**를 약 0.9초 표시(`battle.aiHL`, `renderBoard()`가 클래스 부여, 지울 때는 이동 연출을 깨지 않도록 클래스만 제거). 지휘관 능력·이동·선회·사격·주사위·결과 선택 모두 서버 온라인 대전과 똑같은 모달(상대 판정 관전 모달 등)로 보인다.
* **AI 속도(사람이 따라올 수 있게):** 한 동작을 하기 전 대기 — 이동/사격/능력 650ms, 주사위 굴리기 750ms, 사격 결과 선택(연속 사격 여부 등) 1300ms, 동작 사이 400ms. 화면 연출(이동 애니메이션·주사위·전차 파괴 모달)이 모두 끝나야(`localAiUiIdle()`: `onlineBusy`/`onlineJobs`/`battle.animating`/`uiBusy`/`uiQueue`/기권 확인창) 다음 동작을 한다. **차체 선회창은 기다리지 않는다**(사람 자신의 조작용이라 AI와 무관, 남아 있어도 AI가 멈추지 않게 함). 자동 테스트용으로 전역 `AI_TIME_SCALE`(기본 1)을 줄일 수 있다.
* **난이도별 행동:**
  * **쉬움:** 사격 가능하면 75% 확률로 무작위 대상 사격, 아니면 최대 3번 무작위 이동(60% 확률로 적에 가까워지는 칸), 비상 회피·소련 이동 패널티 판단 없음(40% 무작위), 능력은 무작위 대상.
  * **보통:** 사격 가능하면 기대 피해(+격파 확률·지휘전차 가산)가 가장 큰 대상에게 사격, 아니면 적 지휘전차 쪽으로 전진(위협 지도로 약한 안전 고려, 한 전차 턴당 이동 2회 이하·전체 7회 이하), 구축전차는 방향 전환으로 사격 선이 생기면 선회. 독일 버프는 쏠 대상이 있는 전차에, 미국 수리는 손상 가치가 큰 전차에.
  * **어려움:** 보통 + ① **위협 지도**(적이 다음 턴 이동 후 사격할 기대 피해를 칸·차체 방향별로 계산)로 위치·방향 평가 ② 지휘전차 격파는 최우선 목표(가중치 크게) ③ 판정(25턴 종료 시 지휘전차 HP→잔존 대수)에서 앞서 있으면 위험을 피하고 뒤지거나 비등하면 공세 압력(`urgency`)을 올려 더 감수 ④ 먼저 자리를 옮겨 쏘는 편이 확실히 나을 때 이동 후 사격 ⑤ 경전차 비상 회피·비상 선회를 위협이 줄어들 때 사용 ⑥ 소련 이동 주사위 실패 시 내구도 -1 이동은 HP 3 이상·이동 이득이 클 때만 ⑦ 지휘전차는 적 근처를 피하고 아군 곁(능력 범위)에 둔다.
  * **공통 안전장치:** 턴당 행동 45회 상한, 엔진이 거절하면 기록 후 재판단(연속 3회 실패 시 턴 종료/판정 대기 기본 응답으로 전환), 주사위 실패 후 이동을 포기한 전차는 그 턴 다시 이동 시도하지 않음.
* **튜닝 결과(서버 엔진으로 AI끼리 시뮬레이션, 국가 조합·좌석을 바꿔 공정 평가, 판당 108판):** 어려움 vs 보통 **63%** 승, 보통 vs 쉬움 **91%**, 어려움 vs 쉬움 **97%**. 무작위 편성(대수·위치·지휘전차 임의) 400판 퍼즈: 불법 행동 0건, 미종료 0판, 결정 시간 최대 약 12ms. **참고:** 시뮬레이션에서 2P(후공)가 다소 유리했다(어려움 vs 보통에서 좌석별 승 1P 39 / 2P 68) — 서로 접근하면 먼저 사거리에 들어간 쪽이 먼저 맞는 구조라서이며 AI(2P)가 후공이므로 사람이 선공일 때 신중히 접근하면 유리하다. 초기 튜닝에서 어려움끼리 아예 교전하지 않던(0발) 문제를 안전 가중치를 낮추고 턴이 지날수록 공세를 높여 해결했다. 수치는 `PARAM`(easy/normal/hard)에 있다.
* **튜닝 도구:** `ai_tools_v31.zip`(`sim.js`, `evalfair.js`, `fuzz.js`, `ai.js`, `local_engine.js`, `embed_local_engine.py`, README). AI 정책을 고칠 때: `ai.js` 수정 → `node fuzz.js 400`(불법 0·미종료 0) → `node evalfair.js hard:normal,normal:easy,hard:easy 6`(어려움>보통>쉬움 유지) → HTML의 `ARMOR_AI` 블록 교체 + 버전 증가.
* **알려진 한계 / 후속 후보:** ① AI 전투는 페이지를 새로고침하면 사라진다(저장 없음, 온라인과 달리 재접속 불가) ② AI는 전체 정보를 쓴다(숨은 정보 없는 게임이라 문제 없음) ③ 위협 지도는 목표 병과를 중형전차 장갑으로 근사 ④ 난이도 수치는 시뮬레이션 기준이며 실제 사람 플레이 감각에 맞춰 조정 필요 ⑤ AI 편성 자동화(국가·덱 선택)와 AI 대전 전용 통계/기록은 미구현.
* **검증:** 서버 엔진 + AI로 시뮬레이션(위 수치), 무작위 편성 400판 퍼즈, jsdom으로 **실제 페이지에서 AI 대전 전체 판을 끝까지**(쉬움/보통/어려움 각 1판: 사람 역할은 자동 플레이어) — 출격 전환·로컬 방 상태·로그·HUD `2P (AI)`·`AI 생각 중…` 표시·기물 강조·전차 파괴 모달·결과 모달·통계·재경기·전투 포기 후 편성 화면 복귀(로컬 방 해제)·편성 데이터 불변·페이지 오류 없음, 그리고 기존 기능 회귀(모드 탭, 자동 편성, 2인 연습·온라인 진입, 편성 미완성 모달, 모드 전환 시 편대 불변) 통과. **실제 폰에서의 AI 속도·강조 표시·난이도 체감은 직접 확인 필요.**

**■ v32 — 편성 화면 정리 · 출격하기 버튼 리디자인** — 파일 `armor_chess_1946-v32.html` (인트로 표기 `v3.2`). 서버·AI 로직·`ai_tools_v31.zip` 변경 없음(그대로 유효).
* **1P/2P 탭 아래 설명 문구 삭제(모든 모드):** `<p class="deck-desc">전차 카드를 클릭해 … 특수능력이 부여됩니다.</p>`를 삭제. 이 문구의 `#deployRowsText`를 갱신하던 `updateDeployOwnerUI()`의 한 줄도 함께 삭제했다(요소가 없어 남겨 두면 오류). `.deck-desc` CSS는 미사용으로 남아 있다. 배치 행 안내는 아래 패널 제목 `#deployRowsTitle`(`전장 최하단 2줄: 9~10행` / `최상단 2줄: 1~2행`)이 계속 표시한다.
* **국가룰·지휘전차 능력 박스 테두리:** `.acc-box`의 `1px dashed var(--accent-gold)` → `1px solid var(--accent-gold)`(실선). (다른 `dashed`—미리보기 칸, 일러스트 슬롯 등—은 그대로)
* **출격하기 버튼(`#btnLaunch.launch-btn`) 리디자인** — 참고 이미지(두 번째 첨부)를 따라 함:
  * 구조: `<svg.mode-glow>`(테두리 불빛) + `<span.launch-row>`[`#launchIcon`(전차 마크) + `.mode-label` `출격하기`] + `<span#launchSub.mode-sub>`(현재 모드·편대) (우하단 별 장식은 이미지 생성 도구가 남긴 마크라 **삭제**: `.launch-spark` 요소·CSS 없음).
  * 모양: 높이 68px 유지(바 높이 85px·받침 높이 연동값 그대로), `border-radius: 14px`, 위→아래 황동 그라데이션(`#e3b44d → #d1a038 → #b98a2c`), 안쪽 밝은 테두리(`inset 0 0 0 2px`), 위쪽 하이라이트, 바깥 어두운 황동 테두리. **리벳 제거**(`.launch-btn::before/::after { display:none }`). 문구 1.4rem 굵게, 전차 마크 38×24px가 문구 왼쪽 — **모든 모드에서 전차 1대**(온라인 대전의 마주 보는 2대 아이콘은 폐지, `.tank-ico.flip` CSS는 미사용으로 남음). 누르는 상태(`:active`/`.pressing`)는 안쪽 그림자 + 금빛 후광.
  * **테두리 불빛 유지:** 15겹 SVG 불빛 그대로, 버튼 모서리가 커져 각 `rect`의 `rx`를 `4 → 14`로 바꿨다(**버튼 `border-radius`를 바꾸면 이 `rx`도 같은 값으로**).
  * **부제 문구 `launchSubText()`:** **가운뎃점 없이, 모드와 편대 사이를 공백 두 칸**으로 띄우고 AI 난이도는 괄호로 붙인다 — `2인 연습  편대1 vs 편대1` / `AI 대전(보통)  편대1 vs 편대2` / `온라인 대전  편대1`(1P 편대만). 공백 두 칸이 접히지 않도록 `.launch-btn .mode-sub { white-space: pre }`. 편대 번호는 `playerState.formationIdx[1|2] + 1`. 갱신 시점: `updateModeUI()`(모드·난이도 변경, 초기화)와 `switchFormation()` 끝(`updateModeUI()` 호출 추가).
* **수정 이력(같은 v32 안에서):** ① 온라인 대전도 전차 1대 아이콘 ② 부제에서 가운뎃점 제거·두 칸 띄어쓰기·AI 난이도 괄호 표기 ③ 출격 버튼 우하단 별 장식 삭제. ④ 출격하기↔부제 간격 확대 ⑤ 모드 탭·1P/2P 탭 높이 보정 ⑥ 지휘전차 배지의 (나) 삭제 ⑦ 전투 통계 제목 표기를 모드별로 구분 ⑧ 패널·박스 바탕색 조정(편성 화면 → 전 화면 공통으로 확대). ⑨ 모달·전투 통계 박스는 예전 색으로 복원 ⑩ `진형 배치 저장` 버튼 삭제 → 그 자리에 `현재 국가로 자동 배치` ⑪ 편성 자동 저장, 초기화 시 저장분도 삭제. ⑫ 자동 저장 누락 수정(드래그 이동·지휘전차 지정).
* **검증(jsdom):** 설명 문구·`deck-desc` 없음, `.acc-box` 실선, 출격하기 버튼 구조(아이콘+문구 한 줄·부제·별 장식), 불빛 15겹·`rx=14`, 부제가 모드·난이도·1P/2P 편대 선택 변경마다 갱신(예: `AI 대전(어려움)  편대2 vs 편대3`), 온라인에서는 1P 편대만 표시, 모든 모드 아이콘 전차 1대, 부제에 가운뎃점 없음, 별 장식 없음, 편대 복귀 시 원복, 기존 회귀(프리셋 검증, 모드 전환 시 편대 불변, 자동 편성 180° 뒤집힘, 2인 연습·온라인·AI 대전 출격, 미완성 모달) 전부 통과·페이지 오류 없음. **실제 폰에서의 버튼 모양(그라데이션·모서리·글자 크기·불빛 정렬)은 직접 확인 필요.**
* **출격하기 ↔ 부제 간격:** `.deck-top-row .launch-btn`의 `gap` 3px → **8px**(버튼 높이 68px 안에 들어감: 문구 줄 약 24px + 8 + 부제 약 15px).
* **모드 탭·1P/2P 탭 높이 보정:** 두 탭이 각각 `height: 34px` + `border 1.5px`로 따로 정의돼 있어 렌더링에서 1px 어긋나 보일 수 있었다. 공용 규칙 `.mode-tab, .player-tab { --tab-h: 34px; box-sizing: border-box; height/min-height/max-height: var(--tab-h); padding: 0 4px; border-width: 1.5px; border-style: solid; line-height: 1; display: inline-flex; align-items: center; justify-content: center }`로 **같은 변수·같은 박스 모델**을 쓰게 했다(높이를 바꿀 땐 `--tab-h` 한 곳만). CSS상 두 탭의 높이는 항상 같지만, 활성 상태에서 모드 탭(금색 채움, 테두리가 채움과 같은 색)과 1P 탭(밝은 파란 테두리)의 **테두리 색 차이 때문에 눈으로는 1px 달라 보일 수 있다** — 실기기에서 확인 필요.
* **전투 화면 지휘전차 배지:** `1P 지휘전차 (나)` → `1P 지휘전차`(온라인 포함 모든 모드에서 (나) 삭제). AI 대전의 2P만 `2P (AI) 지휘전차`. (v28의 "내 지휘전차 표시에 (나)"는 폐지)
* **전투 통계 화면 제목(`renderStats()`):** `(나)`/`(상대)`는 **온라인 대전 통계에서만**(내 좌석 기준, 내 쪽이 왼쪽). 2인 연습은 `1P` / `2P`, AI 대전은 `1P` / `2P (AI)`. 판별용으로 `battle.vsAi`(AI 대전이면 true)를 추가: `onlineStartBattle()`에서 `online.local`로 설정, `initBattle()`(2인 연습)에서 false. 통계 HTML의 기본 제목도 `1P` / `2P`로 바꿨다. (온라인 대기실의 좌석 표시 `준비 완료 (나)` 등 방 화면 문구는 그대로)
* **패널·박스 바탕색(모든 화면 공통):** 전역 `--panel-bg` **#232722 → #2d332c**(테두리 `--border-color` #3e453b 그대로). 이 변수를 쓰는 `.panel`(편성·통계·온라인 로비 등), `.modal-box`(모든 모달), `.battle-hud`, `.detail-card`, `.action-bar`, 편성 하단 바(`#deckBottomBar`)가 한꺼번에 바뀐다 — 화면 배경 `--bg-dark` #181a17과의 대비를 키우고, 안쪽의 더 어두운 요소(전차 카드·탭·`.acc-box`·`.stat-card` 등 #1a1d19 계열)와도 단계가 생긴다. (처음엔 편성 화면에만 `#screen-deck .panel` 덮어쓰기로 적용했다가 **전 화면 통일로 변경하고 덮어쓰기는 삭제**.) 예외: `.stat-rows div`는 #232722 하드코딩(통계 카드 안쪽 줄)이라 그대로 둔다. 하단 바 뒤 페이드인용 받침(`body.on-deck::after`)은 화면 배경색이라 영향 없음. 색을 더 조정할 때는 `:root`의 `--panel-bg` 한 곳만 바꾸면 된다.
* **검증(jsdom):** 간격 8px·공용 탭 규칙·전역 패널 색(`--panel-bg`)과 이를 쓰는 요소(모달·패널·HUD·상세 카드·액션 바) 확인, HUD 배지(AI: `1P 지휘전차` / `2P (AI) 지휘전차`, 2인 연습: `1P 지휘전차` / `2P 지휘전차`), 통계 제목(2인 연습 `1P / 2P`, AI 대전 `1P / 2P (AI)`, 온라인 좌석 1·2 `1P (나)·2P (상대)` / `1P (상대)·2P (나)`), 기존 회귀 전부 통과·페이지 오류 없음. **실제 폰에서의 간격·탭 높이·패널 대비는 직접 확인 필요.**
* **모달·전투 통계 박스 색 복원:** `.modal-box { background: #232722 }`(예전 색 하드코딩)와 `#screen-stats .panel { background: #232722 }`로 덮어써서, 나머지(패널·전투 HUD·상세 카드·액션 바·편성 하단 바)만 새 `--panel-bg` #2d332c를 따른다. (바로 위 "패널·박스 바탕색" 항목의 "모달 포함 한꺼번에" 설명 중 모달·통계는 예외로 대체됨)
* **버튼 구성 변경(편성 화면 우측 버튼 2×2):** `지휘전차 지정` | `선택 기물 제외` / `진형 배치 초기화` | **`현재 국가로 자동 배치`**(`#btnAutoDeploy`, 문구 변경). `진형 배치 저장` 버튼(`#btnSaveDeploy`)·`saveDeployLayout()`·`.save-deploy-btn` CSS 삭제. 자동 배치 버튼은 이제 전체 너비가 아니라 한 칸(`.auto-deploy-btn`, 높이 32px, 푸른 계열). v30 항목의 "초기화/저장 아래 전체 너비" 설명은 이 항목으로 대체.
* **자동 저장 `autoSaveCurrentFormation()`:** `renderGarage()`를 래퍼로 바꿔(`renderGarage` = `renderGarageCore()` + 자동 저장) **편성이 바뀌어 화면이 갱신될 때마다** 현재 편집 중인 플레이어·편대의 **지금 남아 있는 배치**를 `localStorage['armorChess1946.formations.p{1|2}']`(편대 3칸 배열, 기존 v27 저장 형식 그대로: `version 3, nation, units[{tankId,r,c}], commanderIndex`)에 저장한다. 전차 추가·이동·제외, 지휘전차 지정, 국가 변경, 자동 배치, 편대·플레이어 전환 모두 해당. **지휘전차 미지정·일부만 배치된 상태도 그대로 저장**(`commanderIndex: -1`), 불러올 때 `sanitizeSavedDeck()`이 국가 한도·좌표를 검증해 걸러낸다. 저장소를 쓸 수 없으면 조용히 무시(알림 없음). 이전의 `💾 저장 완료` 모달도 사라짐. 실행 시 불러오는 방식(`loadSavedDecks()`, 각 플레이어는 편대1 선택 상태로 시작)은 그대로 — **마지막에 보던 편대 번호까지 기억하지는 않는다**(필요하면 후속 작업).
* **진형 배치 초기화 = 저장분도 삭제:** `clearAllDeployments()`가 배치를 비우고(이미 비어 있어도 실행) 화면 갱신 직후 자동 저장이 **빈 배치를 반영해 그 편대(플레이어·편대 번호)의 저장 슬롯을 `null`로** 만든다. 다른 편대의 저장분은 유지. 초기화 후 새로 실행해도 그 편대는 빈 상태(국가는 기본 독일)로 시작한다. (배치가 하나도 없는 편대는 항상 저장소에서 `null` — 국가만 바꾼 빈 편대는 저장되지 않음)
* **검증(jsdom):** 버튼 구성·문구, 저장 버튼/함수 삭제, 모달·통계 예전 색 CSS, 자동 배치·기물 제외·지휘전차 제외(−1)·편대2·2P(행 0~1) 저장, `loadSavedDecks()` 후 1P/2P 편대 1~3 전체가 직전 상태와 동일, 초기화 시 해당 편대 저장분만 삭제·다른 편대 유지·다시 불러와도 빈 편대, 저장분이 남은 편대도 초기화하면 삭제, 저장 후 2인 연습 출격 정상, 기존 회귀 전체 통과·페이지 오류 없음. **실제 폰에서 새로고침 후 복원되는지(브라우저 저장소 허용 여부)는 직접 확인 필요.**
* **자동 저장 누락 수정(드래그 이동·지휘전차 지정):** 처음 구현은 `renderGarage()` 끝에서만 저장했는데, **기물 드래그 이동(`onDeployPointerUp`)과 지휘전차 지정(`onDeployCellClick`의 지정 모드)은 `renderGarage()`가 아니라 `renderDeployBoard()`만 호출**해서 저장이 실행되지 않았다 → 자동 배치 후 위치를 옮기거나 수동 배치 후 지휘전차를 지정해도 새로고침하면 이전 상태로 돌아왔다. 두 경로 끝에 `autoSaveCurrentFormation()`을 직접 호출하도록 추가해 해결. **규칙: 편성 데이터(`deployedUnits`·`commanderUid`·`nation`)를 바꾸는 코드를 새로 만들면 `renderGarage()`(전체 갱신) 또는 `autoSaveCurrentFormation()`을 반드시 호출할 것.** (`renderDeployBoard()`에 자동 저장을 넣지 않은 이유: 플레이어·편대 전환 중간에 호출되면 이전 플레이어의 배치가 새 플레이어 슬롯에 잘못 저장될 위험이 있어서.) 현재 저장이 걸린 변경 경로: 전차 추가(`addTankToDeploy`)·기물 제외·초기화·국가 변경·자동 배치(모두 `renderGarage` 경유), 드래그 이동·맞교환, 지휘전차 지정(직접 호출).
* **검증(jsdom, 실제 이벤트 처리 함수 호출):** 자동 배치 후 드래그 이동·맞교환이 저장됨, 수동 3대 배치 → 지휘전차 미지정(-1) 저장 → 지정하면 `commanderIndex` 갱신 저장, `loadSavedDecks()`(새로고침과 같은 경로) 후 배치·지휘전차 모두 동일, 편대2에서 자동 배치→지휘전차 변경→위치 이동 후 복원 일치, 2P 드래그 이동 저장, 기존 회귀·저장/삭제 테스트 전부 통과·페이지 오류 없음.
