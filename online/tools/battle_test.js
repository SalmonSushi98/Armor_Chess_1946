/* 전투 규칙 단위 테스트 (고정 난수) — 사용: node tools/battle_test.js */
import { createBattle, beginBattle, applyAction } from '../src/battle.js';
import { createUnits } from '../src/rules.js';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const fixed = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const F = (nation, tanks, seat) => { const rows = seat === 1 ? [8, 9] : [0, 1];
  return { nation, commanderIndex: 0, units: tanks.map((t, i) => ({ tankId: t, r: rows[i < 5 ? 0 : 1], c: i % 5 * 2 })) }; };
const mk = (n1, t1, n2, t2) => { const b = createBattle(createUnits({ 1: F(n1, t1, 1), 2: F(n2, t2, 2) })); beginBattle(b); return b; };
const U = (b, id) => b.units.find(x => x.id === id);

console.log('1) 독일 vs 독일: 능력·이동·선회·턴 종료');
let b = mk('독일', ['ger_tiger1', 'ger_pantherD', 'ger_pz2'], '독일', ['ger_tiger1', 'ger_pantherD']);
ok(b.abilityPhase === 'GER_BUFF', '독일 지휘관 → 턴 시작 시 GER_BUFF');
let r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(0));
ok(!r.ok && r.code === 'INVALID_PHASE', '능력 사용 전 이동 거부');
r = applyAction(b, 2, { t: 'END_TURN' }, fixed(0));
ok(!r.ok && r.code === 'NOT_YOUR_TURN', '상대 턴 행동 거부');
r = applyAction(b, 1, { t: 'ABILITY_USE', targetId: 'u1_1' }, fixed(0));
ok(r.ok && b.germanBonusActive && b.buffedUnitId === 'u1_1' && b.abilityPhase === null, '버프 부여');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(0));
ok(r.ok && U(b, 'u1_1').r === 7 && b.remMove === 8 && r.events.some(e => e.k === 'move'), '중형전차 이동: 기동 12→8(코스트 4)');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 7, c: 2 }, { r: 6, c: 2 }, { r: 5, c: 2 }, { r: 4, c: 2 }] }, fixed(0));
ok(!r.ok && /거리/.test(r.message), '기동 거리(중형 2칸) 초과(3칸) 거부');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_0', path: [{ r: 8, c: 0 }, { r: 8, c: 1 }, { r: 8, c: 2 }] }, fixed(0));
ok(!r.ok, '막힌/이동력 초과 경로 거부(중전차 1칸)');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_0', path: [{ r: 8, c: 0 }, { r: 7, c: 0 }] }, fixed(0));
ok(r.ok && b.remMove === 2, '중전차 이동: 기동 8→2(코스트 6)');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_2', path: [{ r: 9, c: 4 }, { r: 9, c: 3 }] }, fixed(0));
ok(!r.ok, '남은 기동 2 < 경전차 코스트 3 → 이동 거부');
r = applyAction(b, 1, { t: 'UNIT_ROTATE', unitId: 'u1_2', dir: 'E' }, fixed(0));
ok(r.ok && U(b, 'u1_2').hullDir === 'E' && b.remMove === 1, '선회: 기동 -1');
r = applyAction(b, 1, { t: 'UNIT_ROTATE', unitId: 'u1_2', dir: 'E' }, fixed(0));
ok(!r.ok, '같은 방향 선회 거부');
r = applyAction(b, 1, { t: 'END_TURN' }, fixed(0));
ok(r.ok && b.currentPlayer === 2 && b.remMove === 12 && b.abilityPhase === 'GER_BUFF' && b.turn === 1, '턴 종료 → 2P 턴, 기동 초기화');
r = applyAction(b, 2, { t: 'ABILITY_SKIP' }, fixed(0));
r = applyAction(b, 2, { t: 'END_TURN' }, fixed(0));
ok(b.currentPlayer === 1 && b.turn === 2, '2P 종료 → TURN 2');
for (let i = 0; i < 48; i++) applyAction(b, b.currentPlayer, { t: 'END_TURN' }, fixed(0));
ok(b.gameOver && b.result && b.result.winner === 1, '25턴 초과 → 판정(지휘전차 HP 동점, 잔존 전차 수 3 vs 2 → 1P 판정승)');

console.log('2) 소련: 이동 주사위');
b = mk('소련', ['ussr_t3485', 'ussr_is2'], '소련', ['ussr_t3485']);
const up = [{ r: 8, c: 0 }, { r: 7, c: 0 }];   // 1P 전진(위쪽) = 아군 진영 반대 방향
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_0', path: up }, fixed(0));
ok(r.ok && b.pending && b.pending.kind === 'SOV_ROLL' && U(b, 'u1_0').r === 8, '전진 이동 → 주사위 대기(이동 보류)');
r = applyAction(b, 1, { t: 'UNIT_ROTATE', unitId: 'u1_0', dir: 'E' }, fixed(0));
ok(!r.ok, '판정 중 다른 행동 거부');
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(3));   // rng 3 → 주사위 4
ok(r.ok && U(b, 'u1_0').r === 7 && !b.pending && b.remMove === 8 && r.events.some(e => e.k === 'dice' && e.value === 4), '주사위 4 → 패널티 없이 이동');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_0', path: [{ r: 7, c: 0 }, { r: 6, c: 0 }] }, fixed(0));
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(2));   // 주사위 3 (3 이상 통과)
ok(U(b, 'u1_0').r === 6, '주사위 3도 통과(3 이상)');
const hp0 = U(b, 'u1_1').hp;
b.remMove = 30;   // 테스트 편의: 기동 포인트 보충
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(0));
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(0));   // 주사위 1
ok(b.pending && b.pending.kind === 'SOV_CHOICE' && U(b, 'u1_1').sovFailed && U(b, 'u1_1').r === 8, '주사위 1 → 선택 대기');
r = applyAction(b, 1, { t: 'MOVE_CHOICE', pay: false }, fixed(0));
ok(r.ok && !b.pending && U(b, 'u1_1').r === 8 && U(b, 'u1_1').hp === hp0, '이동 포기: 소모 없음');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(5));
ok(b.pending && b.pending.kind === 'SOV_CHOICE' && b.pending.dv === 0, '포기 후 재전진 → 주사위 없이 내구도 -1 안내');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(5));
ok(!r.ok, '판정 대기 중 새 이동 요청 거부');
r = applyAction(b, 1, { t: 'MOVE_CHOICE', pay: false }, fixed(0));
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 9, c: 2 }] }, fixed(0));
ok(r.ok && !b.pending && U(b, 'u1_1').r === 9, '후퇴(아군 진영 방향)는 주사위 없이 이동');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 9, c: 2 }, { r: 8, c: 2 }] }, fixed(0));
ok(b.pending && b.pending.kind === 'SOV_CHOICE' && b.pending.dv === 0, '후퇴 후 다시 전진 → 내구도 -1 안내');
r = applyAction(b, 1, { t: 'MOVE_CHOICE', pay: true }, fixed(0));
ok(r.ok && U(b, 'u1_1').hp === hp0 - 1 && U(b, 'u1_1').r === 8 && !U(b, 'u1_1').sovFailed, '내구도 -1 하고 이동, 실패 상태 해제');
const before = b.remMove;
r = applyAction(b, 1, { t: 'UNIT_ROTATE', unitId: 'u1_1', dir: 'E' }, fixed(0));
ok(r.ok && b.remMove === before - 1 && !b.pending, '선회에는 주사위 없음');

console.log('3) 소련 내구도 1은 패널티 이동 불가');
b = mk('소련', ['ussr_bt7', 'ussr_su100'], '소련', ['ussr_t3485']);
U(b, 'u1_1').hp = 1;
applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(0));
applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(0));
r = applyAction(b, 1, { t: 'MOVE_CHOICE', pay: true }, fixed(0));
ok(!r.ok && U(b, 'u1_1').hp === 1 && b.pending, '내구도 1 → 패널티 이동 거부(선택 상태 유지)');

console.log('4) 미국: D3 수리');
b = mk('미국', ['usa_pershing', 'usa_sherman'], '독일', ['ger_tiger1']);
ok(b.abilityPhase === 'USA_HEAL', '미국 지휘관 → USA_HEAL');
r = applyAction(b, 1, { t: 'ABILITY_USE', targetId: 'u1_1' }, fixed(0));
ok(!r.ok, '풀피 대상 수리 거부');
U(b, 'u1_1').hp = 2;
r = applyAction(b, 1, { t: 'ABILITY_USE', targetId: 'u1_1' }, fixed(0));
ok(r.ok && b.pending && b.pending.kind === 'HEAL_ROLL', '수리 대상 선택 → 주사위 대기');
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(5));   // 풀[5] = 3
ok(r.ok && U(b, 'u1_1').hp === 5 && b.abilityPhase === null && !b.pending, 'D3=3 → HP 2→5, 능력 종료');


/* ---------- 사격 / 피해 / 격파 / 승패 / 통계 / 비상 회피 ---------- */
const place = (b, id, r, c, dir) => { const u = U(b, id); u.r = r; u.c = c; if (dir) u.hullDir = dir; return u; };
const skipAb = (b) => { if (b.abilityPhase) applyAction(b, b.currentPlayer, { t: 'ABILITY_SKIP' }, fixed(0)); };
const shoot = (b, seat, a, t, ...rolls) => {      // 조준 → 주사위 굴림(rolls는 rng 값 순서) → SHOT_CHOICE 대기 상태까지
  let r = applyAction(b, seat, { t: 'ATTACK', attackerId: a, targetId: t }, fixed(0));
  if (!r.ok) return r;
  for (const v of rolls) { r = applyAction(b, seat, { t: 'DICE_ROLL_REQ' }, fixed(v)); if (!r.ok) return r; }
  return r;
};
const choose = (b, seat, action, rng = 0) => applyAction(b, seat, { t: 'SHOT_CHOICE', action }, fixed(rng));

console.log('5) 사격: 관통 판정·피해·도탄·통계');
b = mk('독일', ['ger_tiger1', 'ger_pantherD', 'ger_pz2'], '독일', ['ger_tiger1', 'ger_jpanther', 'ger_pz2']);
skipAb(b);
place(b, 'u1_1', 5, 2, 'N'); place(b, 'u2_0', 3, 2, 'S'); place(b, 'u2_1', 0, 2, 'S');
r = applyAction(b, 2, { t: 'ATTACK', attackerId: 'u2_0', targetId: 'u1_1' }, fixed(0));
ok(!r.ok && r.code === 'NOT_YOUR_TURN', '상대 턴 사격 거부');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u1_0' }, fixed(0));
ok(!r.ok, '아군 대상 사격 거부');
place(b, 'u2_0', 2, 2, 'S');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u2_0' }, fixed(0));
ok(!r.ok && /사거리/.test(r.message), '사거리(2칸) 밖 대상 거부');
place(b, 'u2_0', 3, 2, 'S');
place(b, 'u1_2', 4, 2, 'N');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u2_0' }, fixed(0));
ok(!r.ok, '사선이 아군 전차에 막히면 사격 거부');
place(b, 'u1_2', 9, 4, 'N');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u2_0' }, fixed(0));
ok(r.ok && b.pending && b.pending.kind === 'PEN_ROLL', '티거(비구축전차) 사격 → 관통 판정 대기');
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_0', path: [{ r: 8, c: 0 }, { r: 7, c: 0 }] }, fixed(0));
ok(!r.ok, '판정 중 다른 행동 거부');
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(5));   // 주사위 6: 판터 관통5+6+1-티거 정면 10 = 2
const dm = r.events.find(e => e.k === 'dice');
ok(r.ok && dm.mode === 'PEN' && dm.value === 6 && b.pending.kind === 'SHOT_CHOICE' && b.pending.dmg === 2 && b.pending.opt === 'end', '관통 주사위 6 → 피해 2 (결과 확인 대기)');
ok(U(b, 'u2_0').hp === 8 && b.remAttack === 2, '결과 확인 전에는 HP·포인트 변화 없음');
r = choose(b, 1, 'end');
ok(r.ok && U(b, 'u2_0').hp === 6 && b.remAttack === 1 && !b.pending, '결과 확인 → HP 8→6, 사격 포인트 2→1');
ok(b.stats.u1_1.shots === 1 && b.stats.u1_1.hits === 1 && b.stats.u1_1.dmgTaken === 0 && b.stats.u1_1.dmgDealt === 2 && b.stats.u2_0.dmgTaken === 2, '통계: 사격·명중·입힌 피해·받은 피해');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u2_0' }, fixed(0));
ok(!r.ok, '같은 전차(비경전차)는 한 턴에 두 번 사격 불가(독일 버프 없이)');
place(b, 'u1_0', 3, 4, 'W');
r = shoot(b, 1, 'u1_0', 'u2_0', 0);   // 주사위 1 → 티거 관통6+1+1 - 측면9 = -1 → 도탄
ok(r.ok && b.pending.dmg === 0 && b.pending.raw === -1 && b.pending.side === '측면', '주사위 1 → 측면 도탄(피해 0)');
choose(b, 1, 'end');
ok(U(b, 'u2_0').hp === 6 && b.stats.u2_0.bounces === 1 && b.stats.u1_0.hits === 0 && b.stats.u1_0.shots === 1 && b.remAttack === 0, '도탄: HP 유지, 도탄 방어 +1, 사격 포인트 0');
place(b, 'u1_2', 3, 0, 'E');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_2', targetId: 'u2_0' }, fixed(0));
ok(!r.ok, '사격 포인트 소진 후 다른 전차도 사격 거부');

console.log('6) 구축전차 회피');
b = mk('독일', ['ger_tiger1', 'ger_pantherD'], '독일', ['ger_tiger1', 'ger_jpanther']);
skipAb(b);
place(b, 'u1_1', 5, 2, 'N'); place(b, 'u2_1', 3, 2, 'N');
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u2_1' }, fixed(0));
ok(r.ok && b.pending.kind === 'TD_DODGE_ROLL', '구축전차 대상 → 회피 판정 먼저');
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(4));   // 회피 5 → 빗나감
ok(r.ok && b.pending.kind === 'SHOT_CHOICE' && b.pending.missed && b.pending.dodgeDv === 5, '회피 5 → 빗나감 (결과 확인 대기)');
choose(b, 1, 'end');
ok(U(b, 'u2_1').hp === 4 && b.remAttack === 1 && b.stats.u1_1.shots === 1 && b.stats.u1_1.hits === 0 && b.stats.u2_1.bounces === 0, '빗나감: 피해 없음, 사격 포인트 소모, 사격 시도만 +1');
place(b, 'u1_0', 3, 4, 'W');
r = shoot(b, 1, 'u1_0', 'u2_1', 3);   // 회피 4 → 관통 판정으로
ok(r.ok && b.pending.kind === 'PEN_ROLL' && b.pending.dodgeDv === 4, '회피 4 → 관통 판정으로 이어짐');
r = applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(5));   // 6: 티거 6+6+1 - 측면4 = 9 → 격파
ok(b.pending.dmg === 9 && b.pending.opt === 'end', '관통 주사위 6 → 피해 9');
r = choose(b, 1, 'end');
ok(r.ok && !byIdTest(b, 'u2_1') && b.stats.u1_0.kills === 1 && b.stats.u1_0.dmgDealt === 4 && r.events.some(e => e.k === 'destroyed' && e.unitId === 'u2_1'), '구축전차 격파 → 제거·격파 통계(입힌 피해는 남은 HP만큼)·destroyed 이벤트');
function byIdTest(bb, id) { return bb.units.find(x => x.id === id); }
ok(!b.gameOver, '지휘전차가 아니면 승패 미결정');

console.log('7) 경전차 2연속 사격 · 비상 회피 · 비상 선회');
b = mk('독일', ['ger_tiger1', 'ger_pz2'], '독일', ['ger_tiger1', 'ger_pz2']);
skipAb(b);
place(b, 'u1_1', 5, 4, 'N'); place(b, 'u2_1', 3, 4, 'E');   // 적 경전차는 동쪽을 봄 → 북쪽에서 쏘면 측면(5)
r = shoot(b, 1, 'u1_1', 'u2_1', 2);   // 주사위 3: 3+3+1-5 = 2
ok(b.pending.dmg === 2 && b.pending.opt === 'chain', '경전차 첫 발 → 연속 사격 가능(chain)');
r = choose(b, 1, 'chain', 2);
ok(r.ok && b.pending && b.pending.kind === 'SHOT_CHOICE' && b.pending.dmg === 2 && U(b, 'u2_1').hp === 3, '연속 사격 → 첫 발 반영, 둘째 발 즉시 굴림');
ok(r.events.filter(e => e.k === 'dice').length === 1 && b.pending.opt === 'end' && b.remAttack === 1, '둘째 발 결과 대기(더 이상 연속 불가), 사격 포인트는 묶음당 1');
r = choose(b, 1, 'end');
ok(U(b, 'u2_1').hp === 1 && b.pending && b.pending.kind === 'EVASION' && b.stats.u1_1.shots === 2, '2연속 종료 → 비상 회피 제안');
r = applyAction(b, 1, { t: 'END_TURN' }, fixed(0));
ok(!r.ok, '비상 회피 중 턴 종료 거부');
r = applyAction(b, 1, { t: 'EVASION_MOVE', unitId: 'u1_1', path: [{ r: 5, c: 4 }, { r: 5, c: 5 }, { r: 5, c: 6 }, { r: 5, c: 7 }] }, fixed(0));
ok(!r.ok, '비상 회피 3칸 거부(2칸까지)');
const mv0 = b.remMove;
r = applyAction(b, 1, { t: 'EVASION_MOVE', path: [{ r: 5, c: 4 }, { r: 6, c: 4 }, { r: 6, c: 5 }] }, fixed(0));
ok(r.ok && U(b, 'u1_1').r === 6 && U(b, 'u1_1').c === 5 && U(b, 'u1_1').hullDir === 'E' && b.remMove === mv0 && U(b, 'u1_1').evadedThisTurn, '비상 회피: 이동·자동 선회, 기동 포인트 소모 없음');
ok(b.pending && b.pending.kind === 'EVASION_ROTATE', '이어서 비상 선회 대기');
r = applyAction(b, 1, { t: 'UNIT_ROTATE', unitId: 'u1_1', dir: 'N' }, fixed(0));
ok(r.ok && U(b, 'u1_1').hullDir === 'N' && b.remMove === mv0 && !b.pending, '비상 선회: 기동 포인트 소모 없음');
r = shoot(b, 1, 'u1_1', 'u2_1', 2);   // 같은 턴에 다시 사격 시도: 6,5 → 대상 (3,4)는 사선 밖
ok(!r.ok, '이동 후 사선 밖 대상 사격 거부');

console.log('7b) 경전차 첫 발에 격파 / 비상 회피 건너뛰기');
b = mk('독일', ['ger_tiger1', 'ger_pz2'], '독일', ['ger_tiger1', 'ger_pz2']);
skipAb(b);
place(b, 'u1_1', 5, 4, 'N'); place(b, 'u2_1', 3, 4, 'E');
U(b, 'u2_1').hp = 2;
shoot(b, 1, 'u1_1', 'u2_1', 2);   // 피해 2 → 격파
ok(b.pending.opt === 'end', '격파되는 사격은 연속 사격 불가');
r = choose(b, 1, 'end');
ok(!byIdTest(b, 'u2_1') && b.pending && b.pending.kind === 'EVASION' && U(b, 'u1_1').attacksUsedThisTurn === 2, '격파 → 묶음 남은 발 소멸(2), 비상 회피 제안');
r = applyAction(b, 1, { t: 'EVASION_SKIP' }, fixed(0));
ok(r.ok && !b.pending && !U(b, 'u1_1').evadedThisTurn, '건너뛰기는 회피를 사용한 것으로 치지 않음');

console.log('8) 독일 버프 경전차: 2연속 ×2 (총 4발)');
b = mk('독일', ['ger_tiger1', 'ger_pz2'], '독일', ['ger_tiger1', 'ger_pz2']);
place(b, 'u1_1', 8, 5, 'N'); place(b, 'u1_0', 9, 5, 'N');
applyAction(b, 1, { t: 'ABILITY_USE', targetId: 'u1_1' }, fixed(0));
place(b, 'u1_1', 5, 4, 'N'); place(b, 'u2_0', 3, 4, 'E');   // 티거 측면 9: 3+6+1-9 = 1
ok(b.germanBonusActive && b.buffedUnitId === 'u1_1', '버프 부여');
shoot(b, 1, 'u1_1', 'u2_0', 5);
ok(b.pending.opt === 'chain', '1발째: chain');
choose(b, 1, 'chain', 5);
ok(b.pending.opt === 'extend', '2발째: 버프 경전차는 한 묶음 더(extend) 선택 가능');
choose(b, 1, 'chain', 5);
ok(b.pending.opt === 'chain' && b.germanBonusActive === true, '3발째 판정 중: 보너스 묶음은 아직 소모 전');
choose(b, 1, 'chain', 5);
ok(b.pending.opt === 'end' && b.germanBonusActive === false, '4발째: 3발째 반영과 함께 보너스 소모, 마지막 발');
r = choose(b, 1, 'end');
ok(U(b, 'u2_0').hp === 4 && U(b, 'u1_1').attacksUsedThisTurn === 4 && b.remAttack === 1, '4발 모두 반영: HP 8→4, 사격 포인트는 첫 묶음만 소모');
ok(b.pending && b.pending.kind === 'EVASION', '비상 회피 제안');
applyAction(b, 1, { t: 'EVASION_SKIP' }, fixed(0));
r = applyAction(b, 1, { t: 'ATTACK', attackerId: 'u1_1', targetId: 'u2_0' }, fixed(0));
ok(!r.ok, '4발 이후 추가 사격 거부');

console.log('8b) 독일 버프 경전차: 첫 묶음 후 다른 대상 선택');
b = mk('독일', ['ger_tiger1', 'ger_pz2'], '독일', ['ger_tiger1', 'ger_pz2']);
place(b, 'u1_1', 8, 5, 'N'); place(b, 'u1_0', 9, 5, 'N'); applyAction(b, 1, { t: 'ABILITY_USE', targetId: 'u1_1' }, fixed(0));
place(b, 'u1_1', 5, 4, 'N'); place(b, 'u2_0', 3, 4, 'E'); place(b, 'u2_1', 5, 2, 'S');
shoot(b, 1, 'u1_1', 'u2_0', 5); choose(b, 1, 'chain', 5);
choose(b, 1, 'end');   // '결과 확인(다른 대상 선택 가능)'
applyAction(b, 1, { t: 'EVASION_SKIP' }, fixed(0));
r = shoot(b, 1, 'u1_1', 'u2_1', 5);
ok(r.ok && b.pending.kind === 'SHOT_CHOICE', '다른 대상에게 새 묶음 사격 가능(보너스 묶음)');

console.log('9) 승패 판정');
b = mk('독일', ['ger_tiger1', 'ger_pantherD'], '독일', ['ger_tiger1', 'ger_pantherD']);
skipAb(b);
place(b, 'u1_1', 5, 2, 'N'); place(b, 'u2_0', 3, 2, 'S'); U(b, 'u2_0').hp = 1;
shoot(b, 1, 'u1_1', 'u2_0', 5);
r = choose(b, 1, 'end');
ok(b.gameOver && b.result && b.result.winner === 1 && /1P 승리/.test(b.result.title) && b.result.plain === '적 지휘전차 격파', '지휘전차 격파 → 1P 승리');
ok(!b.pending && r.events.some(e => e.k === 'log' && /승리/.test(e.text)), '종료 시 대기 상태 없음, 승리 로그');
r = applyAction(b, 1, { t: 'END_TURN' }, fixed(0));
ok(!r.ok && r.code === 'INVALID_PHASE', '종료 후 행동 거부');

b = mk('독일', ['ger_tiger1', 'ger_pantherD'], '독일', ['ger_tiger1']);
skipAb(b);
place(b, 'u1_1', 5, 2, 'N'); place(b, 'u2_0', 3, 2, 'S'); U(b, 'u2_0').isCommander = false; U(b, 'u2_0').hp = 1;
b.units.find(u => u.owner === 2).isCommander = false;
shoot(b, 1, 'u1_1', 'u2_0', 5); r = choose(b, 1, 'end');
ok(b.gameOver && b.result.plain === '적 지휘전차 격파', '지휘전차가 이미 없거나 마지막 전차가 격파되면 즉시 승리');

b = mk('독일', ['ger_tiger1', 'ger_pantherD'], '독일', ['ger_tiger1', 'ger_pantherD']);
skipAb(b); applyAction(b, 1, { t: 'END_TURN' }, fixed(0)); skipAb(b);
place(b, 'u2_1', 3, 2, 'S'); place(b, 'u1_0', 5, 2, 'N'); U(b, 'u1_0').hp = 1;
shoot(b, 2, 'u2_1', 'u1_0', 5); choose(b, 2, 'end');
ok(b.gameOver && b.result.winner === 2 && /2P 승리/.test(b.result.title), '2P가 1P 지휘전차 격파 → 2P 승리');

console.log('10) 소련 패널티 통계 / 로그 토큰');
b = mk('소련', ['ussr_bt7', 'ussr_su100'], '소련', ['ussr_t3485']);
r = applyAction(b, 1, { t: 'UNIT_MOVE', unitId: 'u1_1', path: [{ r: 8, c: 2 }, { r: 7, c: 2 }] }, fixed(0));
applyAction(b, 1, { t: 'DICE_ROLL_REQ' }, fixed(0));
r = applyAction(b, 1, { t: 'MOVE_CHOICE', pay: true }, fixed(0));
ok(b.stats.u1_1.dmgTaken === 1, '소련 패널티 이동 → 받은 피해 통계 +1');
ok(r.events.some(e => e.k === 'log' && /⟦p:7,2⟧/.test(e.text) && /⟦d:N⟧/.test(e.text)), '이동 로그에 좌표·방향 토큰 포함(화면 기준 변환용)');

console.log(fails ? `\n실패 ${fails}건` : '\n모두 통과');
process.exit(fails ? 1 : 0);
