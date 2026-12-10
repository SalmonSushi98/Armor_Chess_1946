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

console.log(fails ? `\n실패 ${fails}건` : '\n모두 통과');
process.exit(fails ? 1 : 0);
