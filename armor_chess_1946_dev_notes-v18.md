# 1946: 기갑 체스 (Armor Chess 1946) 개발 노트 v1.8

> **새 대화 세션 인계 안내:** 본 문서는 `armor_chess_1946` 프로토타입의 기획 의도, 확정된 게임 규칙, 전역 변수 및 함수 목록, UI 레이아웃 기준, 해결된 버그 이력, 그리고 향후 모바일 앱 및 웹·앱 동시 플레이 전환 로드맵을 기록합니다. **새로운 대화 세션에서 작업을 이어갈 때는 별도의 구두 설명 없이 본 개발 노트와 최신 HTML 소스 파일(`armor_chess_1946-v18.html`)만 참조하면 즉시 개발을 재개할 수 있도록 작성되었습니다.**

## 1. 파일 명명 규칙 및 작업 방식 (핸드오프 가이드)

1. **파일 명명 규칙 (엄격 준수):**
   * **HTML 게임 파일:** `armor_chess_1946-v{버전두자리}.html` (예: `armor_chess_1946-v18.html`, 다음 수정 시 `armor_chess_1946-v19.html`)
   * **개발 노트 파일:** `armor_chess_1946_dev_notes-v{버전두자리}.md` (예: `armor_chess_1946_dev_notes-v18.md`, 다음 수정 시 `armor_chess_1946_dev_notes-v19.md`)
   * **브라우저/캔버스 다운로드 동기화:** HTML 내부의 `<title>` 태그도 `armor_chess_1946-v{버전두자리}`로 맞춰 다운로드 시 파일명이 자동 일치되도록 유지한다.
   * 기존 파일을 덮어쓰지 않고 수정 시마다 버전 숫자를 +1 증가시켜 누적 관리한다.

2. **단일 파일 아키텍처 (Single-File HTML):**
   * (예외: 전차 일러스트 이미지는 아래 `assets/Tank Images/` 폴더의 외부 파일을 참조한다. 이미지가 없으면 병과 SVG 마크로 자동 대체되어 단독 실행에는 문제가 없다.)
   * 외부 라이브러리나 별도 CSS/JS 파일 분리 없이, 단일 HTML 파일 안에 `<style>`과 `<script>`(Vanilla JS)를 통합 유지하여 모바일/PC 반응형 및 오프라인 단독 실행이 가능하게 한다.

3. **전차 일러스트 에셋 규칙 (v18):**
   * 폴더: HTML 파일과 같은 위치의 `assets/Tank Images/` (상수 `TANK_IMG_DIR`). 파일명은 `TANK_DB`의 `illust`에 `TANK_IMG_DIR + '파일명'` 형태로 연결한다.
   * 연결된 이미지 파일명(12종 + 소환 T-34): 
     * 독일: `Panzer_Ⅱ.png`(2호전차), `Panther_Ausf_D.png`(판터D), `Tiger_Ⅰ.png`(티거I), `Jagdpanther.png`(야크트판터)
     * 미국: `M3_Stuart.png`(스튜어트), `M4_Sherman.png`(M4A3E8 셔먼), `M26_Pershing.png`(퍼싱), `M18_Hellcat.png`(헬캣)
     * 소련: `BT-7.png`, `T-34-85.png`(T-34/85), `IS-2.png`, `SU-100.png`, 소환 T-34는 `T-34.png`
     * 파일명의 `Ⅱ`(U+2161)·`Ⅰ`(U+2160)는 로마숫자 한 글자이며 알파벳 `II`·`I`가 아님.
   * 표시 위치: 전투 화면 상세 카드 일러스트 칸, 전투 통계 화면 전차 카드. 이미지는 **잘리지 않도록 `object-fit: contain`** 으로 표시하며, 이미지가 있는 칸(`.has-img`)은 배경을 흰색(`#ffffff`)으로 맞춰 여백이 흰색으로 보이게 한다. 통계 화면 일러스트 칸은 4:3 비율(모바일 64×48px / PC 92×69px). 새 일러스트는 가로형 4:3, 흰색(`#ffffff`) 배경 기준으로 제작하면 가장 자연스럽다. 이미지 로드 실패 시 `illustFallback()`이 병과 SVG 마크(+국가·병과 태그)로 대체한다. 경로는 `encodeURI()`로 처리하므로 공백·한글·특수문자 파일명도 가능하다.
   * 소련 지휘전차가 소환하는 `T-34`는 `summonSovietT34()` 안에서 `T-34.png`를 직접 연결한다.

4. **타이틀 일러스트 에셋 (v18):** 폴더 `assets/Title Images/`, 파일 `Title_PC.png`(2754×1536), `Title_Mobile.png`(1536×2752). 로고는 PC 이미지 상단 약 4~41%, 모바일 이미지 상단 약 13~36% 구간에 있으므로 새 이미지로 교체할 때도 하단은 버튼을 둘 여백으로 비워둔다.

5. **시각 및 레이아웃 기본 원칙:**
   * 기본 브라우저 스크롤바 시각 요소는 숨김 처리(`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`)하되 마우스 휠·터치 스크롤 기능은 정상 유지한다.
   * 카드 및 패널은 선택 전/후 및 상태 전환 시 레이아웃이 흔들리지 않도록 높이를 고정한다.
   * 전장 타일 위 기물에는 글자를 쓰지 않고 병과 도형 SVG 마크와 차체 정면 방향(노란색 굵은 변)만 표시한다.

## 2. 현재 확정된 게임 규칙 및 화면 흐름 (v1.8 기준)

### 2.1 화면 전환 흐름 (`#screen-intro` → `#screen-deck` ↔ `#screen-battle` → `#screen-stats` → `#screen-deck`)
1. **인트로 화면 (`#screen-intro`):**
   * 상단 공통 헤더 영역 없이 **타이틀 일러스트 + `[게임 시작]` 버튼만** 있는 전체 화면으로 시작한다(v18). 인트로 섹션은 `<main>` 밖(body 직계)에 두고 `position: fixed; inset: 0`으로 화면 전체를 덮는다.
   * 일러스트: `assets/Title Images/Title_PC.png`(가로 화면) / `Title_Mobile.png`(세로 화면). `<picture>`의 `orientation: portrait` 조건으로 자동 선택한다. 기본은 `object-fit: cover`, 화면이 일러스트 비율(약 1.79:1)보다 더 넓으면(`min-aspect-ratio: 179/100`) `contain`으로 전환해 로고가 잘리지 않게 하며 남는 좌우는 `#1f1f1f`로 채운다.
   * `[게임 시작]` 버튼은 일러스트 속 보드 중앙 높이에 오도록 배치한다(PC: 버튼 중심 = 화면 높이의 66%, `padding-top: calc(66dvh - 36px)` / 모바일 세로 화면: 보드 상단 바로 위인 화면 높이의 52.5%, `calc(52.5dvh - 30px)`). 상단 로고와는 겹치지 않는다. 버튼은 타이틀 로고의 황동 금속 질감에 맞춰 사선 광택 그라데이션, 입체 베벨 테두리, 양쪽 리벳(`::before/::after`), 스텐실 계열 폰트·넓은 자간, PC 글자 크기 1.65rem으로 디자인했다. 모바일(세로)에서는 로고(화면 너비의 약 70%)보다 좁은 컴팩트 버전(너비 `clamp(190px, 53vw, 260px)`, 높이 60px, 글자 1.35rem)을 쓴다. 이미지 로드 실패 시 `.no-art` 클래스로 대체 텍스트 타이틀(`.intro-fallback-title`)이 표시된다.
   * `[게임 시작]` 버튼 클릭 시 `startGameFromIntro()`를 호출해 진형·편성 화면(`#screen-deck`)으로 전환한다.
2. **진형·편성 화면 (`#screen-deck`):**
   * 앱 진입 시 배치판은 빈 상태로 시작하며, 국가별 대표 전차 12종(독일 4·미국 4·소련 4) 카드를 클릭할 때마다 전장 최하단 2줄(`r = 8, 9`, 화면상 9~10행) 미리보기 보드에 기물이 1대씩 추가된다(동일 전차 중복 포함 최대 7대).
   * 배치판에서 기물 클릭 후 빈 칸 클릭 시 위치 이동, 다른 기물이 있는 칸 클릭 시 서로 위치 맞교환, 같은 기물 재클릭 시 선택 해제된다.
   * 배치판 우측의 **`👑 지휘전차 지정`** 버튼을 누른 뒤 배치된 기물을 클릭해 지휘전차로 지정한다.
   * **`선택 기물 제외`** 버튼으로 선택 기물 1대를 삭제하고, **`진형 배치 초기화`** 버튼(`clearAllDeployments()`)으로 배치된 모든 기물과 지휘전차 지정을 한 번에 삭제한다.
   * 지휘전차 미지정 상태로 `전투 시작` 클릭 시 `지휘 전차를 지정해주세요` 안내가 출력된다.
3. **전투 종료 → 결과 모달 → 통계 화면 (v18 신규):**
   * 승패가 결정되면(`checkVictory()` / `judgeTurnLimit()`) 기본 `alert` 대신 화면 중앙 **결과 모달(`#resultModal`)** 이 뜬다. 버튼은 `[게임 종료]`, `[재경기]` 두 개.
   * `[재경기]` → `rematchBattle()` → `initBattle()` 재호출. 1P는 직전 편성(`playerState`) 그대로, 2P는 고정 프리셋 그대로 처음 상태에서 재시작하며 통계도 초기화된다.
   * `[게임 종료]` → `endGameToStats()` → 전투 통계 화면(`#screen-stats`). 좌측 1P(나), 우측 2P(상대) 전차 카드(일러스트 칸+이름)별로 **입힌 피해 / 사격 시도 / 사격 성공률 / 도탄 방어 / 격파 / 받은 피해**를 표시한다. 하단 `[확인]` → `confirmStats()` → 진형·편성 화면.
   * 통계 정의: **사격 성공** = 피해량이 1 이상인 사격(도탄은 실패). **입힌 피해** = 실제 차감된 HP(남은 HP 초과분 제외). **도탄 방어** = 해당 전차가 적 사격을 도탄시킨 횟수. 격파된 전차도 카드에 남고 `격파됨`으로 표시된다. 소련 T-34 재소환분은 별도 카드로 집계된다.
4. **전투 포기 확인 및 복귀 (`#abortConfirmModal`):**
   * 전투 중 `[전투 포기]` 버튼을 누르면 `openAbortModal()`을 통해 화면 중앙에 **`전투를 중지하시겠습니까?`** 확인 모달이 뜬다.
   * `[확인]` 클릭 시 `confirmAbortBattle()`로 전투를 중지하고 진형·편성 화면(`#screen-deck`)으로 돌아가며, `[취소]` 클릭 시 `closeAbortModal()`로 전투를 이어간다.

### 2.2 병과별 고정 능력치 (`CLASS_STATS`)
*(국가별 능력치 차이는 없으며, 4개 병과별로 동일 스펙이 적용됨)*

| 병과 | SVG 마크 | HP | 기동력(MOV) | 사거리(RNG) | 관통력(PEN) | 전면 장갑 | 측면 장갑 | 후면 장갑 | 사격 가능 방향 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **경전차** | 채워진 마름모 (`◆`) | 4 | 3 | 2 | 3 | 7 | 5 | 3 | 상하좌우 4방향 |
| **중형전차** | 가로선 마름모 | 6 | 2 | 3 | 5 | 8 | 7 | 5 | 상하좌우 4방향 |
| **중전차** | 이중선 마름모 | 8 | 1 | 3 | 6 | 10 | 9 | 7 | 상하좌우 4방향 |
| **구축전차** | 역삼각형 (`▽`) | 4 | 1 | 4 | 7 | 6 | 4 | 3 | **차체 정면 방향만** |

### 2.3 조합 시너지 (`calculateSynergies`)
* **중전차 편대:** 중전차 3대 이상 편성 시 중전차 전·측·후면 장갑 +1
* **기동 주력:** 중형전차 3대 이상 편성 시 중형전차 기동력 +1
* **대전차 방어선:** 구축전차 2대 이상 편성 시 구축전차 관통력 +1
* **단일 국가 편제:** 동일 국가 전차 5대 이상 편성 시 지휘전차 HP +2

### 2.4 턴 진행, 기동, 사선 및 전투 판정
1. **기본 행동 포인트:** 턴당 `기동 포인트(remMove) = 2`, `사격 포인트(remAttack) = 2` 부여.
   * 기본적으로 한 턴에 **한 전차당 기동(이동 또는 차체 선회) 1회, 사격 1회**까지만 가능.
   * 다른 전차들이 각각 남은 포인트 내에서 1회씩 행동하는 것은 자유롭게 가능.
2. **차체 방향 및 선회:**
   * 전차가 이동할 때 차체 방향(`hullDir`)은 회전하지 않고 기존 방향 그대로 유지됨.
   * `차체 선회(-1)` 버튼 클릭 시 `openHullDirModal()`로 십자 방향 패드 모달(`#hullDirModal`)이 열리며, 상·하·좌·우 중 원하는 방향으로 한 번에 전환 가능(기동 포인트 1 소모, `closeHullDirModal()` 취소 시 포인트 소모 없음).
3. **사격 및 사선(Line of Sight) 차단:**
   * 포탑 보유 전차(`hasTurret: true`: 경전·중형·중전)는 차체 방향과 무관하게 상하좌우 4방향 사거리 내 적을 조준 가능.
   * 구축전차(`hasTurret: false`)는 차체 정면(`hullDir`) 직선상 적만 조준 가능.
   * 사격 전차와 목표 사이에 아군 또는 적군 전차가 있으면 그 뒤쪽 적은 사거리 내라도 사격 불가(각 방향에서 가장 먼저 만나는 기물이 적군일 때만 조준 가능).
4. **피해 계산 및 주사위 판정:**
   * `관통력 >= 피격 부위 장갑`: 주사위 없이 `Math.max(1, 관통력 - 장갑수치)` 확정 피해.
   * `관통력 < 피격 부위 장갑`: `1d6` 주사위 모달(`#diceModal`)에서 직접 클릭해 굴린 뒤 **`피해량 = 관통력 + 주사위값 + 1 - 장갑수치`** 계산. 결과가 `1` 이상이면 해당 수치만큼 HP 차감, `0` 이하면 **도탄(피해 0)**.
5. **승리 조건:** 상대 지휘전차(`👑`) 격파 또는 상대 전차 전멸 시 즉시 승리. 최대 `25`턴 종료 시 지휘전차 잔여 HP → 잔존 전차 수 순으로 판정.

5. **안내 모달 (v18 신규, `#infoModal`):** 브라우저 기본 `alert`는 전부 제거되고 화면 중앙 모달로 대체됨.
   * `관통력 >= 장갑` 확정 피해 시 `💥 확정 피해` 모달(데미지 수치 표시).
   * 전차 HP 0 시 `🔥 전차 파괴` 모달: `{전차명}이/가 파괴되었습니다` (괄호 없이 이름만, 조사는 `josaIGa()`가 받침 유무로 자동 선택).
   * 편성 화면 경고(7대 초과, 지휘전차 미지정, 배치 기물 없음 등)도 동일 모달 사용.
   * 모달은 **큐(`uiQueue`)** 로 순차 표시: 확정 피해 → 전차 파괴 → 결과 모달 순.
6. **기물 이동 애니메이션 (v18 신규):**
   * `executeMove()`가 `getMovePath()`로 꺾임 최소 최단 경로(ㄱ/ㄴ자 포함)를 구한 뒤 `animateUnitAlongPath()`가 `requestAnimationFrame`으로 경로를 따라 부드럽게 이동시킨다(easeInOutSine, 칸당 약 180ms).
   * 이동 중(`battle.animating = true`)에는 칸 클릭, 사격 조준, 차체 선회, 전투 포기, 턴 종료, 건너뛰기 버튼이 모두 비활성화되며 종료 시 자동 복구된다. 기동 포인트는 이동 시작 시점에 차감, 기물 좌표(`unit.r/c`)는 애니메이션 종료 시 확정.

### 2.5 국가별 지휘전차 특수능력 (턴 시작 시 자동 발동)
* **발동 UI 흐름 (`updateActionAreaUI`):**
  * 턴 시작 시 지휘전차 특수능력이 활성화되면 조작 패널(`.action-bar`) 상단 영역에 **지휘전차** 메시지 박스(`.cmd-ability-box`) + `건너뛰기` **버튼**이 표시되고 일반 기동·사격 UI(`.normal-action-controls`)는 숨겨진다.
  * 능력을 사용하거나 `건너뛰기`를 누르면 즉시 **기동 포인트, 사격 포인트, `사격 조준`, `차체 선회(-1)`** UI로 전환된다.
* **범위 타일 하이라이트 (`.cell.ability-range::after`):**
  * 기물(`.unit`, `z-index: 2`)보다 위(`z-index: 5`)에 덮이는 **반투명 초록색 타일**로 표시된다.
* **🇩🇪 독일 지휘전차 (`GER_BUFF` — `(+1)` 보너스 포인트 시스템):**
  * 지휘전차 주변 3칸(대각선 포함 체비쇼프 거리 `<= 3`, 자신 제외) 전체 타일이 반투명 초록색으로 표시된다.
  * 초록색 타일 위의 아군 전차를 클릭하면 해당 전차에 버프(`⚡`)가 부여되고 `battle.germanBonusActive = true`가 되어 `기동 포인트: 2(+1)`, `사격 포인트: 2(+1)`로 표시된다.
  * 버프를 받은 전차가 1번 이동하거나 사격할 때까지는 `(+1)`이 유지되며, 같은 전차가 연속으로 2번째 이동 또는 2번째 사격을 수행하는 순간 `(+1)` 보너스가 소모되어 양쪽 `(+1)`이 동시에 사라진다.
  * 기본 포인트(`remMove`, `remAttack`)는 별도로 유지되므로, 버프 전차가 2회 행동한 뒤에도 다른 전차들은 남은 기본 포인트 내에서 각각 이동 및 사격할 수 있다.
* **🇷🇺 소련 지휘전차 (`USSR_SUMMON`):**
  * 전투 시작 시 맨 뒷줄(1P: 10행/`r=9`, 2P: 1행/`r=0`) 중 기물이 없는 빈 칸이 반투명 초록색으로 표시되며, 클릭 시 `T-34`(중형전차 능력치 동일)를 소환한다.
  * 소환된 `T-34`가 파괴되면 **3번째로 돌아오는 소유자의 턴 시작**에 맨 뒷줄 빈 칸에 재소환한다.
* **🇺🇸 미국 지휘전차 (`USA_HEAL`):**
  * 반경 2칸(대각선 포함 체비쇼프 거리 `<= 2`) 전체 타일이 반투명 초록색으로 표시된다.
  * 범위 내 아군 전차를 클릭하면 `D3` 주사위(`1, 1, 2, 2, 3, 3`)를 굴려 나온 수치만큼 내구도를 회복한다.

## 3. 전역 상수, 변수 및 함수 명세 (`armor_chess_1946-v18.html`)

### 3.1 상수 및 마스터 데이터
* `CLASS_STATS`: 병과별 기본 능력치(`hp`, `mov`, `rng`, `pen`, `armF`, `armS`, `armR`, `hasTurret`).
* `TANK_IMG_DIR`: 전차 일러스트 폴더 경로(`'assets/Tank Images/'`, v18).
* `TANK_DB`: 대표 전차 12종 배열 (`id`, `name`, `nation`, `type`, `illust`). `illust`는 이미지 파일 경로이며 12종 모두 연결됨.
  * 독일: `ger_pz2`('2호전차'), `ger_pantherD`('판터D'), `ger_tiger1`('티거I'), `ger_jpanther`('야크트판터')
  * 미국: `usa_stuart`('스튜어트'), `usa_sherman`('M4A3E8 셔먼'), `usa_pershing`('퍼싱'), `usa_hellcat`('헬캣')
  * 소련: `ussr_bt7`('BT-7'), `ussr_t3485`('T-34/85'), `ussr_is2`('IS-2'), `ussr_su100`('SU-100')
* `COMMANDER_ABILITY_INFO`: 국가별 지휘전차 특수능력 설명 맵.
* `DIR_ORDER` / `DIR_LABEL`: `['N', 'E', 'S', 'W']` 및 `{ N: '상', E: '우', S: '하', W: '좌' }`.
* `DICE_FACES`: `['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']`.
* `DEFAULT_DEPLOY_SLOTS`: 최하단 2줄(`r: 8, 9`) 기본 배치 좌표 배열.

### 3.2 전역 상태 변수
* `playerState`:
  * `filterNation`: `'전체' | '독일' | '미국' | '소련'`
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
  * `remMove`: 잔여 기본 기동 포인트(기본 `2`)
  * `remAttack`: 잔여 기본 사격 포인트(기본 `2`)
  * `selectedUnitId`: 선택된 전장 유닛 ID(`string | null`)
  * `attackMode`: 사격 조준 모드 활성 여부(`boolean`)
  * `units`: 전장 유닛 배열
  * `gameOver`: 전투 종료 여부(`boolean`)
  * `pendingDice`: 주사위 판정 모달 대기 상태(`null | Object`)
  * `abilityPhase`: 턴 시작 지휘관 특수능력 단계(`null | 'GER_BUFF' | 'USA_HEAL' | 'USSR_SUMMON'`)
  * `buffedUnitId`: 독일 버프를 받은 전차 ID(`string | null`)
  * `germanBonusActive`: 독일 `(+1)` 보너스 포인트 활성 여부(`boolean`)
  * `sovietSpawnState`: `{ 1: { activeUnitId, respawnAtTurn, initialDone }, 2: { ... } }`
  * `animating`: 이동 애니메이션 진행 중 여부(`boolean`, v18)
  * `stats`: `{ [unitId]: { id, owner, name, nation, type, illust, isCommander, dmgDealt, shots, hits, kills, bounces, dmgTaken } }` (v18, 전투 시작 시 `registerUnitStats`로 전 기물 등록)
  * `result`: `{ title, plain } | null` 전투 결과(통계 화면 상단 표시용, v18)
* **모달 큐 전역 (v18):** `uiQueue`(배열), `uiBusy`(boolean)

### 3.3 주요 함수 목록
* **화면 및 시너지:** `showScreen(screenId)`, `startGameFromIntro()`, `openAbortModal()`, `closeAbortModal()`, `confirmAbortBattle()`, `calculateSynergies(deckTemplates)`.
* **편성 및 배치:** `addTankToDeploy(tankId)`, `toggleCommanderAssignMode()`, `removeSelectedDeployUnit()`, `clearAllDeployments()`, `updateDeploySummary()`, `renderDeployBoard()`, `onDeployCellClick(r, c, occupant)`, `setNationFilter(nation, btnEl)`, `renderGarage()`, `applyDeckToBattle()`.
* **전투 초기화 및 지휘관 능력:** `initBattle()`, `startPlayerTurn(player)`, `getGermanRangeCells(cmd)`, `getUsaRangeCells(cmd)`, `getSovietBackRowEmptyCells(player)`, `skipCommanderAbility()`, `updateActionAreaUI()`, `summonSovietT34(r, c)`.
* **기동·선회·사격 판정:** `getTotalAvailableMovePoints()`, `getTotalAvailableAttackPoints()`, `canUnitMoveOrRotateHull(unit)`, `canUnitAttack(unit)`, `getUnitAt(r, c)`, `getValidMoveCells(unit)`, `getValidAttackTargets(unit)`, `getHitAspect(attacker, target)`, `consumeMovePointForUnit(unit)`, `consumeAttackPointForUnit(unit)`, `executeMove(unit, r, c)`.
* **모달 및 주사위:** `openHullDirModal()`, `closeHullDirModal()`, `confirmHullRotate(newDir)`, `openUsaHealDiceModal(targetUnit)`, `initiateAttack(attacker, target)`, `rollBattleDice()`, `finalizeAttack(attacker, target, aspect, finalDmg, detailLog, isConfirmed)` (v18: 통계 기록·확정 피해/파괴 모달 큐잉).
* **모달·통계·애니메이션 (v18 신규):** `enqueueModal(item)`, `pumpModalQueue()`, `showInfoModal(title, html)`, `showResultModal(title, html)`, `closeInfoModal()`, `resetModalQueue()`, `endGameToStats()`, `rematchBattle()`, `confirmStats()`, `hasBatchim(word)`, `josaIGa(name)`, `setActionLock(locked)`, `registerUnitStats(unit)`, `renderStats()`, `getMovePath(unit, tr, tc)`, `animateUnitAlongPath(path, onDone)`, `illustImgHtml(u, mode, markSize, style)`, `illustFallback(img)`.
* **턴·승패·UI 갱신:** `toggleAttackMode()`, `endTurn()`, `checkVictory()`, `judgeTurnLimit()`, `updateHud()`, `updateDetailPanel()`, `addLog(msg)`, `getClassMarkSvg(type, sizePx)`.

## 4. 해결된 주요 버그 및 UI 이슈 이력 (Troubleshooting Log)

1. **파일 다운로드 명칭 불일치 문제 (v06~v07 해결)**
   * **원인:** 파일 저장 시 HTML `<title>` 태그 내용을 기준으로 파일명이 생성됨.
   * **해결:** `<title>`을 버전별 파일명(`armor_chess_1946-v18`)과 동일하게 동기화.
2. **기물 선회/이동 시 타 기물 행동 잠금 버그 (v09~v10 해결)**
   * **원인:** 초기에 한 기물이 행동하면 다른 기물의 행동을 잠그던 잔여 제약.
   * **해결:** 유닛별 `movesUsedThisTurn`/`attacksUsedThisTurn`와 `battle.remMove`/`battle.remAttack`을 분리 검증하도록 수정.
3. **이동 시 차체 방향 자동 회전 오류 (v11 해결)**
   * **원인:** `executeMove` 내부에서 이동 방향으로 `hullDir`을 변경함.
   * **해결:** 이동 시 차체 방향을 유지하고 `confirmHullRotate`를 통해서만 선회하도록 수정.
4. **지휘전차 메시지 해제 시 조작 버튼 박스 영역 이탈 버그 (v17 해결)**
   * **원인:** `.action-top-area` 높이가 고정되지 않아 지휘전차 메시지가 사라지고 버튼이 나타날 때 컨테이너 영역을 벗어남.
   * **해결:** `.action-top-area` 높이를 `모바일 84px` / `PC 102px`로 고정하고 `.action-bar`에 `overflow: hidden` 적용.
5. **모바일 능력치 박스 높이 변동 및 차체 방향 하단 여백 부족 (v16~v17 해결)**
   * **원인:** 모바일에서 전차 선택 전/후 능력치 칸 높이가 달라지고, `차체 방향` 칸 아래 여백이 부족함.
   * **해결:** 능력치 및 차체 방향 박스 높이를 고정(`모바일 41px` / `PC 34px`), 열 비율을 `0.76fr 1.24fr`로 조정, 상세 카드 하단 여백 확보 및 일러스트·능력치 간격 축소.

6. **전역 `* { transform: scale(0.98) }` 와 이동 애니메이션 충돌 (v18 대응)**
   * **원인:** 모든 요소가 `transform`을 가져 각 `.cell`이 독립 쌓임 맥락이 되고, 이동 기물이 DOM상 뒤쪽 칸에 가려지며 좌표 스케일도 어긋남.
   * **해결:** 이동 중 출발 칸에 `z-index: 30`을 부여하고, 칸의 화면 배율(`getBoundingClientRect` / `offsetWidth`)로 이동 거리를 보정해 `translate(...) scale(0.98)`로 적용.

## 5. 향후 확장 로드맵: 모바일 앱 패키징 및 웹·앱 동시 플레이 설계

* **모바일 앱 패키징:** 단일 HTML/CSS/JS 구조를 유지한 채 **Capacitor**로 Android(APK/AAB)·iOS(IPA) 래핑 배포.
* **웹·앱 동시 플레이 아키텍처:** WebSocket 또는 실시간 BaaS 기반 권위 있는 서버(Server-Authoritative)에서 턴 검증, 주사위 난수(`1d6`, `D3`) 확정, HP 차감 및 승패 판정을 수행해 웹·앱 클라이언트에 동일 상태를 동기화함.
* **핵심 이벤트 프로토콜:** `ROOM_CREATE`, `ROOM_JOIN`, `MATCH_READY`, `ABILITY_SELECT`, `ABILITY_SKIP`, `UNIT_MOVE`, `UNIT_ROTATE`, `UNIT_ATTACK`, `DICE_ROLL_REQ`, `TURN_END`, `STATE_SYNC`.

## 6. 버전별 작업 이력 (v0.1 ~ v1.8)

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
* 국가별 지휘전차 특수능력(턴 시작 시 발동) 추가: 독일(반경 3칸 내 아군 1대 버프) / 소련(시작 시 및 파괴 후 3번째 돌아오는 내 턴에 맨 뒷줄 T-34 소환) / 미국(반경 2칸 내 아군 1대 D3 내구도 회복).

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

**■ v1.8 — 전투 종료 흐름·통계·모달·이동 애니메이션 (현재 버전)**
* 브라우저 기본 `alert` 전면 제거 → 화면 중앙 안내 모달(`#infoModal`) 및 결과 모달(`#resultModal`)로 대체, 모달 큐로 순차 표시.
* 전투 종료 시 `게임 종료`/`재경기` 선택. `재경기`는 동일 편성·동일 적 프리셋으로 재시작, `게임 종료`는 전투 통계 화면(`#screen-stats`)으로 이동 후 `확인` 시 진형·편성 화면 복귀.
* 전차별 통계 기록(입힌 피해·사격 시도·사격 성공률·도탄 방어·격파·받은 피해) 및 1P(좌)/2P(우) 통계 카드 화면.
* 확정 피해 안내 모달, `{전차명}이/가 파괴되었습니다` 모달(조사 자동 선택), 편성 7대 초과 경고 모달화.
* 기물 이동 애니메이션(경로 추종·꺾임 지원, 칸당 약 180ms) 및 이동 중 조작 버튼 전체 잠금.
* 전차 일러스트 에셋 연동(`assets/Tank Images/`): 12종 + 소환 T-34 파일명 연결, 이미지 칸 배경·여백은 흰색, 파일 누락 시 병과 마크로 자동 대체.
* 인트로 화면을 타이틀 일러스트(PC/모바일 분리, `assets/Title Images/`) + `[게임 시작]` 버튼만 남기는 풀스크린 구성으로 교체. 버튼은 보드 중앙 높이에 황동 금속 스타일로 배치. 기존 엠블럼·타이틀 텍스트·설명 문구·`introMarks` 렌더링 코드 제거.
* 파일 버전은 v18로 유지한 채 이동 속도 완화·일러스트 연동·인트로 타이틀 화면·작업 이력 추가를 동일 파일에 반영함.
