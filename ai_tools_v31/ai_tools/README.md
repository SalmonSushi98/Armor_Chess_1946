# AI 대전 튜닝 도구 (v31)

게임 HTML 안의 AI(`ArmorAI`)와 내장 엔진(`LocalEngine`)을 **브라우저 없이** 시뮬레이션하는 도구입니다.
AI 정책의 소스 오브 트루스는 게임 HTML의 `ARMOR_AI_BEGIN ~ ARMOR_AI_END` 블록이며, 이 폴더의 `ai.js` / `local_engine.js`는 그 복사본입니다.
(수정한 `ai.js`는 HTML의 같은 블록에 붙여 넣어 반영합니다.)

| 파일 | 용도 |
| :-- | :-- |
| `local_engine.js` | 서버 규칙 엔진 복사본(`LocalEngine`). `embed_local_engine.py`가 만든 블록과 같음 |
| `ai.js` | AI 정책(`ArmorAI`) |
| `sim.js` | AI끼리 대전 시뮬레이터. `node sim.js 20` → 난이도 조합별 결과 |
| `evalfair.js` | 국가·좌석 편향을 없앤 공정 평가. `node evalfair.js hard:normal,normal:easy 6` (마지막 숫자 = 반복 수) |
| `fuzz.js` | 무작위 편성 N판: 불법 행동/미종료 0건인지 확인. `node fuzz.js 400` |
| `embed_local_engine.py` | 서버 규칙(`online/src/rules.js`+`battle.js`)을 HTML의 `LOCAL_ENGINE` 블록으로 다시 복사. `--check`로 동일성 확인 |

## 사용 순서 (AI 정책을 고칠 때)
1. `ai.js`를 수정한다. 난이도별 수치는 `PARAM`(easy/normal/hard).
2. `node fuzz.js 400` → `illegal 0 | unfinished 0` 이어야 한다.
3. `node evalfair.js hard:normal,normal:easy,hard:easy 6` → 어려움 > 보통 > 쉬움 순서(현재 63% / 91% / 97%)가 유지되는지 확인.
4. HTML의 `ARMOR_AI` 블록을 교체하고 버전을 올린다.

## 서버 규칙을 바꾼 뒤
`python3 embed_local_engine.py ../armor_chess_1946-vNN.html <서버 online 폴더>` 를 실행해 내장 엔진을 갱신하고, `local_engine.js`도 같은 내용으로 다시 만든다.
