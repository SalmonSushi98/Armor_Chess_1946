# 1946: 기갑 체스 (Armor Chess 1946) 개발 노트 v2.8

> **새 대화 세션 인계 안내:** 본 문서는 `armor_chess_1946` 프로토타입의 기획 의도, 확정된 게임 규칙, 전역 변수 및 함수 목록, UI 레이아웃 기준, 해결된 버그 이력, 그리고 향후 모바일 앱 및 웹·앱 동시 플레이 전환 로드맵을 기록합니다. **새로운 대화 세션에서 작업을 이어갈 때는 별도의 구두 설명 없이 본 개발 노트와 최신 HTML 소스 파일(`armor_chess_1946-v28.html`)만 참조하면 즉시 개발을 재개할 수 있도록 작성되었습니다.**

## 1. 파일 명명 규칙 및 작업 방식 (핸드오프 가이드)

1. **파일 명명 규칙 (엄격 준수):**
   * **HTML 게임 파일:** `armor_chess_1946-v{버전두자리}.html` (예: `armor_chess_1946-v28.html`, 다음 수정 시 `armor_chess_1946-v29.html`). 버전을 올릴 때 `<title>`과 함께 **인트로 화면 우하단 버전 표기(`.intro-version`, 현재 `v2.8`)** 도 같이 갱신한다(파일 v28 = 표기 v2.8).
   * **개발 노트 파일:** `armor_chess_1946_dev_notes-v{버전두자리}.md` (예: `armor_chess_1946_dev_notes-v28.md`, 다음 수정 시 `armor_chess_1946_dev_notes-v29.md`)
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

## 2. 현재 확정된 게임 규칙 및 화면 흐름 (v2.8 기준)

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
  * **4 이상:** 패널티 없이 이동(기동 포인트만 소모).
  * **3 이하:** 내구도 -1과 기동 포인트를 소모하고 이동하거나(선택), `이동 포기`. 내구도가 1이면 패널티 이동 선택 불가(포기만 가능 — 이동으로 전차가 파괴되는 일은 없음). 내구도 감소는 통계 `dmgTaken`에 +1 기록.
  * 같은 전차가 같은 턴에 다시 이동하면 **매번 다시 굴린다**.
* **주사위 면제:** ① 경로에 **아군 진영 방향 구간**이 하나라도 있으면(1P는 아래=행 증가, 2P는 위=행 감소, `pathHasHomewardStep`; 꺾어 이동해도 동일) 굴리지 않고 기동 포인트만 소모. ② **차체 선회**(기동 1)는 주사위 없음. ③ **경전차 비상 회피**(소련 BT-7 포함)는 일반 이동이 아니므로 주사위 없음(기획 확인 필요).
* **주사위 실패 상태 (`unit.sovFailed`):** 3 이하가 나오면 그 전차는 이번 턴 '주사위 실패' 상태가 된다. `이동 포기`를 골라도 이 상태는 유지되어, **같은 전차가 다시 전진(주사위가 필요한 이동)하려 하면 주사위를 다시 굴리지 않고 `내구도 -1과 기동 포인트를 감수하고 이동하시겠습니까?` 안내**(`openSovietRetryPrompt`)가 뜬다(`이동 포기` 가능). **아군 진영 방향으로 후퇴한 뒤 다시 전진해도 동일**하게 안내가 뜬다(후퇴는 주사위 없이 가능하며 상태를 해제하지 않음). 내구도 -1 이동을 실제로 수행하면 상태가 해제되어 그다음 이동은 다시 주사위를 굴린다. 턴 시작 시 초기화. 버튼 구성은 `showSovietPenaltyButtons`.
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

## 3. 전역 상수, 변수 및 함수 명세 (`armor_chess_1946-v28.html`)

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
* **핵심 이벤트 프로토콜:** `ROOM_CREATE`, `ROOM_JOIN`, `MATCH_READY`, `ABILITY_SELECT`, `ABILITY_SKIP`, `UNIT_MOVE`, `UNIT_ROTATE`, `UNIT_ATTACK`, `DICE_ROLL_REQ`, `TURN_END`, `STATE_SYNC`.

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

**■ v2.8 — 시너지 시스템 삭제 (현재 버전)**
* **소련 국가룰 추가:** 소련 전차는 이동할 때마다 1d6 판정(4 이상 무패널티 / 3 이하 내구도 -1 + 기동 소모 선택), 아군 진영 방향 경로·선회는 면제. 상세는 2.4-1. 국가룰 박스(`NATION_RULE_INFO['소련']`)에 문구 추가. 신규 함수 `pathHasHomewardStep`, `openSovietMoveDice`, `rollSovietMoveDice`, `executeMoveNow`, `openSovietRetryPrompt`, `showSovietPenaltyButtons`, 유닛 필드 `sovFailed`. 밸런스 미검증.
* 편성 화면 `시너지 목록` 드롭다운(`#accSyn`, `#synergyList`)과 `.synergy-box` CSS 삭제.
* `SYNERGY_LIST`, `calculateSynergies()` 삭제. `updateDeploySummary()`·`initBattle()`에서 시너지 계산·보너스 적용 제거(`hp = st.hp`, `mov = st.mov`, `pen = st.pen`). 지휘전차 HP 보너스도 없어짐.
* 밸런스 영향: 중전차 3대 HP+1, 중형 3대 기동+1, 구축 2대 관통+1, 5대 이상 지휘전차 HP+2가 모두 사라짐 → 플레이 테스트 필요.
* 파일을 v28로 올림(`armor_chess_1946-v28.html`, `armor_chess_1946_dev_notes-v28.md`). v27 이하 파일은 이전 버전으로 그대로 보존.
