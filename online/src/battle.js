/* 1946: 기갑 체스 — 서버 전투 규칙 (P3-1: 이동·선회·턴 종료·지휘관 능력·소련 이동 주사위)
   사격/피해/승패(격파)는 다음 단계. DOM 의존 없음. applyAction은 상태(b)를 직접 바꾸고 이벤트를 돌려준다.
   난수는 rng(n) → 0..n-1 정수 함수로 주입한다(서버=crypto, 테스트=고정값). */
import { MOVE_COST } from './rules.js';

export const MAX_TURNS = 25;
export const DIR_LABEL = { N: '상', E: '우', S: '하', W: '좌' };
const DIRS = ['N', 'E', 'S', 'W'];

const ok = (events) => ({ ok: true, events });
const fail = (code, message) => ({ ok: false, code, message });
const log = (text) => ({ k: 'log', text });

const byId = (b, id) => b.units.find(u => u.id === id);
const unitAt = (b, r, c) => b.units.find(u => u.r === r && u.c === c);
const cheb = (a, r, c) => Math.max(Math.abs(a.r - r), Math.abs(a.c - c));
const moveCost = (u) => MOVE_COST[u.type] || 4;
const isBonusUnit = (b, u) => !!u && b.germanBonusActive && b.buffedUnitId === u.id;
const canMove = (b, u) => b.remMove >= moveCost(u) || isBonusUnit(b, u);
const canRotate = (b, u) => b.remMove >= 1 || isBonusUnit(b, u);
const isInt = (n) => Number.isInteger(n);

function stepDir(a, c) {
  if (c.r < a.r) return 'N';
  if (c.r > a.r) return 'S';
  return c.c > a.c ? 'E' : 'W';
}

/* 아군 진영 방향(1P 아래=행 증가, 2P 위=행 감소) 구간이 경로에 있는지 */
export function pathHasHomewardStep(unit, path) {
  for (let i = 1; i < path.length; i++) {
    const dr = path[i].r - path[i - 1].r;
    if (unit.owner === 1 && dr > 0) return true;
    if (unit.owner === 2 && dr < 0) return true;
  }
  return false;
}

function consumeMove(b, unit, cost = 1) {
  if (isBonusUnit(b, unit) && b.remMove < cost) b.germanBonusActive = false;
  else b.remMove = Math.max(0, b.remMove - cost);
  unit.movesUsedThisTurn++;
}

/* ---------- 시작 / 턴 ---------- */
export function createBattle(units) {
  return {
    units, turn: 1, maxTurns: MAX_TURNS, playerTurnCount: { 1: 0, 2: 0 }, currentPlayer: 1,
    remMove: 12, remAttack: 2, abilityPhase: null, buffedUnitId: null, germanBonusActive: false,
    pending: null, gameOver: false, result: null
  };
}

export function beginBattle(b) {
  const events = [log('전투 개시 (10×10 일반 전장, 온라인 대전)!')];
  startTurn(b, 1, events);
  return events;
}

function startTurn(b, player, events) {
  b.currentPlayer = player;
  b.playerTurnCount[player]++;
  b.remMove = 12; b.remAttack = 2;
  b.buffedUnitId = null; b.germanBonusActive = false; b.abilityPhase = null; b.pending = null;
  b.units.forEach(u => {
    u.movesUsedThisTurn = 0; u.attacksUsedThisTurn = 0; u.evadedThisTurn = false; u.lastTargetId = null; u.sovFailed = false;
  });
  events.push(log(`--- TURN ${b.turn} (${player}P ${b.playerTurnCount[player]}번째 턴) 개시 ---`));
  const cmd = b.units.find(u => u.owner === player && u.isCommander);
  if (cmd) {
    if (cmd.nation === '독일') {
      b.abilityPhase = 'GER_BUFF';
      events.push(log('🇩🇪 [독일 지휘관] 주변 3칸 이내 아군 전차 1대를 선택해 전격 지휘(+1) 버프를 부여하세요.'));
    } else if (cmd.nation === '미국') {
      b.abilityPhase = 'USA_HEAL';
      events.push(log('🇺🇸 [미국 지휘관] 반경 2칸 이내 아군 전차 1대를 선택해 D3 내구도 수리를 진행하세요.'));
    }
  }
}

function judgeTurnLimit(b, events) {
  b.gameOver = true;
  const cmd1 = b.units.find(u => u.owner === 1 && u.isCommander);
  const cmd2 = b.units.find(u => u.owner === 2 && u.isCommander);
  const hp1 = cmd1 ? cmd1.hp : 0, hp2 = cmd2 ? cmd2.hp : 0;
  let msg, winner = 0;
  if (hp1 !== hp2) { winner = hp1 > hp2 ? 1 : 2; msg = `${winner}P 판정승! (지휘전차 잔여 HP 우세)`; }
  else {
    const c1 = b.units.filter(u => u.owner === 1).length, c2 = b.units.filter(u => u.owner === 2).length;
    if (c1 !== c2) { winner = c1 > c2 ? 1 : 2; msg = `${winner}P 판정승! (잔존 전차 수 우세)`; } else msg = '무승부!';
  }
  events.push(log(`⏱️ ${b.maxTurns}턴 종료! 지휘전차 HP (1P: ${hp1} vs 2P: ${hp2}) → ${msg}`));
  b.result = { winner, title: `⏱️ ${b.maxTurns}턴 종료!`, plain: msg };
}

/* ---------- 경로 검증 ---------- */
function validatePath(b, unit, raw) {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 14) return '경로가 올바르지 않습니다.';
  const path = [];
  for (const p of raw) {
    if (!p || !isInt(p.r) || !isInt(p.c) || p.r < 0 || p.r > 9 || p.c < 0 || p.c > 9) return '경로가 올바르지 않습니다.';
    path.push({ r: p.r, c: p.c });
  }
  if (path[0].r !== unit.r || path[0].c !== unit.c) return '출발 위치가 올바르지 않습니다.';
  if (path.length - 1 > unit.mov) return `기동 가능 거리(${unit.mov}칸)를 넘었습니다.`;
  const seen = new Set([path[0].r * 10 + path[0].c]);
  for (let i = 1; i < path.length; i++) {
    if (Math.abs(path[i].r - path[i - 1].r) + Math.abs(path[i].c - path[i - 1].c) !== 1) return '경로가 올바르지 않습니다.';
    const key = path[i].r * 10 + path[i].c;
    if (seen.has(key)) return '경로가 올바르지 않습니다.';
    seen.add(key);
    if (unitAt(b, path[i].r, path[i].c)) return '막힌 칸이 있습니다.';
  }
  return path;
}

function doMove(b, unit, path, note, events) {
  const end = path[path.length - 1];
  const startDir = unit.hullDir;
  const finalDir = stepDir(path[path.length - 2], end);
  const cost = moveCost(unit);
  const usedBonus = isBonusUnit(b, unit) && b.remMove < cost;
  consumeMove(b, unit, cost);
  events.push(log(`${b.currentPlayer}P [${unit.name}] → (${end.r + 1}행, ${end.c + 1}열) 이동 (${note}차체:${DIR_LABEL[finalDir]} 자동 선회, ${usedBonus ? '보너스 이동' : '기동 -' + cost})`));
  events.push({ k: 'move', unitId: unit.id, path, startDir, finalDir });
  unit.r = end.r; unit.c = end.c; unit.hullDir = finalDir;
}

/* ---------- 행동 ---------- */
export function applyAction(b, seat, m, rng) {
  if (b.gameOver) return fail('INVALID_PHASE', '이미 종료된 전투입니다.');
  if (seat !== b.currentPlayer) return fail('NOT_YOUR_TURN', '상대 턴입니다.');
  const events = [];

  if (b.pending) {
    if (b.pending.seat !== seat) return fail('NOT_YOUR_TURN', '상대 턴입니다.');
    if (m.t === 'DICE_ROLL_REQ') return rollPending(b, seat, rng, events);
    if (m.t === 'MOVE_CHOICE') return moveChoice(b, seat, m, events);
    return fail('INVALID_PHASE', '주사위 판정을 먼저 진행하세요.');
  }

  switch (m.t) {
    case 'ABILITY_SKIP': {
      if (!b.abilityPhase) return fail('INVALID_PHASE');
      b.abilityPhase = null;
      events.push(log('⏭️ 지휘관 특수능력 사용을 건너뛰었습니다.'));
      return ok(events);
    }
    case 'ABILITY_USE': return abilityUse(b, seat, m, events);
    case 'UNIT_MOVE': return actionMove(b, seat, m, events);
    case 'UNIT_ROTATE': return actionRotate(b, seat, m, events);
    case 'END_TURN': return actionEndTurn(b, events);
    default: return fail('INVALID_PHASE', '지원하지 않는 행동입니다.');
  }
}

function abilityUse(b, seat, m, events) {
  if (!b.abilityPhase) return fail('INVALID_PHASE');
  const cmd = b.units.find(u => u.owner === seat && u.isCommander);
  const t = byId(b, m.targetId);
  if (!cmd || !t || t.owner !== seat) return fail('ILLEGAL_ACTION', '대상이 올바르지 않습니다.');
  if (b.abilityPhase === 'GER_BUFF') {
    if (t.id === cmd.id || cheb(cmd, t.r, t.c) > 3) return fail('ILLEGAL_ACTION', '범위(3칸) 안의 다른 아군 전차를 선택하세요.');
    b.buffedUnitId = t.id; b.germanBonusActive = true; b.abilityPhase = null;
    events.push(log(`🇩🇪 [독일 지휘관] [${t.name}]에 전격 지휘(+1) 버프 부여! (연속 2회 이동 또는 사격 가능)`));
    return ok(events);
  }
  if (b.abilityPhase === 'USA_HEAL') {
    if (cheb(cmd, t.r, t.c) > 2) return fail('ILLEGAL_ACTION', '범위(2칸) 안의 아군 전차를 선택하세요.');
    if (t.hp >= t.maxHp) return fail('ILLEGAL_ACTION', `[${t.name}]의 내구도가 충분합니다.`);
    b.pending = { kind: 'HEAL_ROLL', seat, targetId: t.id };
    return ok(events);
  }
  return fail('INVALID_PHASE');
}

function actionMove(b, seat, m, events) {
  if (b.abilityPhase) return fail('INVALID_PHASE', '지휘관 능력을 먼저 사용하거나 건너뛰세요.');
  const unit = byId(b, m.unitId);
  if (!unit || unit.owner !== seat) return fail('ILLEGAL_ACTION', '내 전차가 아닙니다.');
  if (!canMove(b, unit)) return fail('ILLEGAL_ACTION', '기동 포인트가 부족합니다.');
  const path = validatePath(b, unit, m.path);
  if (typeof path === 'string') return fail('ILLEGAL_ACTION', path);

  if (unit.nation === '소련' && !pathHasHomewardStep(unit, path)) {
    // 소련 국가룰: 아군 진영 방향이 아닌 일반 이동은 주사위. 이미 이번 턴 실패한 전차는 주사위 없이 내구도 -1 이동 여부만 묻는다.
    b.pending = unit.sovFailed
      ? { kind: 'SOV_CHOICE', seat, unitId: unit.id, path, dv: 0 }
      : { kind: 'SOV_ROLL', seat, unitId: unit.id, path };
    return ok(events);
  }
  doMove(b, unit, path, '', events);
  return ok(events);
}

function rollPending(b, seat, rng, events) {
  const p = b.pending;
  if (p.kind === 'HEAL_ROLL') {
    const t = byId(b, p.targetId);
    const value = [1, 1, 2, 2, 3, 3][rng(6)];
    const prev = t.hp;
    t.hp = Math.min(t.maxHp, prev + value);
    events.push({ k: 'dice', seat, mode: 'USA_HEAL', value });
    events.push(log(`🇺🇸 [미국 지휘관] D3 주사위(${value}) → [${t.name}] 내구도 ${prev} → ${t.hp} 회복!`));
    b.abilityPhase = null; b.pending = null;
    return ok(events);
  }
  if (p.kind === 'SOV_ROLL') {
    const unit = byId(b, p.unitId);
    const dv = rng(6) + 1;
    events.push({ k: 'dice', seat, mode: 'SOV_MOVE', value: dv });
    if (dv >= 3) {
      b.pending = null;
      doMove(b, unit, p.path, `🎲${dv} 패널티 없음, `, events);
    } else {
      unit.sovFailed = true;
      b.pending = { kind: 'SOV_CHOICE', seat, unitId: unit.id, path: p.path, dv };
      events.push(log(`🎲 ${seat}P [${unit.name}] 이동 주사위 ${dv} → 내구도 -1을 감수해야 이동할 수 있습니다.`));
    }
    return ok(events);
  }
  return fail('INVALID_PHASE');
}

function moveChoice(b, seat, m, events) {
  const p = b.pending;
  if (p.kind !== 'SOV_CHOICE') return fail('INVALID_PHASE');
  const unit = byId(b, p.unitId);
  if (m.pay) {
    if (unit.hp <= 1) return fail('ILLEGAL_ACTION', '내구도가 1이라 패널티 이동을 선택할 수 없습니다.');
    unit.hp -= 1; unit.sovFailed = false; b.pending = null;
    events.push(log(`🎲 ${seat}P [${unit.name}] ${p.dv ? '이동 주사위 ' + p.dv + ' → ' : '이전 판정 실패 → '}내구도 -1 (HP ${unit.hp}/${unit.maxHp})`));
    doMove(b, unit, p.path, '내구도 -1, ', events);
  } else {
    b.pending = null;   // sovFailed는 유지: 이번 턴 다시 전진하려 하면 내구도 -1 안내가 다시 뜬다
    events.push(log(`🎲 ${seat}P [${unit.name}] 이동 포기 (소모 없음)`));
  }
  return ok(events);
}

function actionRotate(b, seat, m, events) {
  if (b.abilityPhase) return fail('INVALID_PHASE', '지휘관 능력을 먼저 사용하거나 건너뛰세요.');
  const unit = byId(b, m.unitId);
  if (!unit || unit.owner !== seat) return fail('ILLEGAL_ACTION', '내 전차가 아닙니다.');
  if (!DIRS.includes(m.dir) || m.dir === unit.hullDir) return fail('ILLEGAL_ACTION', '선회 방향이 올바르지 않습니다.');
  if (!canRotate(b, unit)) return fail('ILLEGAL_ACTION', '기동 포인트가 부족합니다.');
  const from = unit.hullDir;
  consumeMove(b, unit, 1);
  unit.hullDir = m.dir;
  events.push(log(`🔄 ${seat}P [${unit.name}] 차체 선회 → ${DIR_LABEL[m.dir]} (기동 -1)`));
  events.push({ k: 'rotate', unitId: unit.id, from, to: m.dir });
  return ok(events);
}

function actionEndTurn(b, events) {
  b.abilityPhase = null;
  let next = 1;
  if (b.currentPlayer === 1) next = 2; else { next = 1; b.turn++; }
  if (b.turn > b.maxTurns) { judgeTurnLimit(b, events); return ok(events); }
  startTurn(b, next, events);
  return ok(events);
}
