/* ===== LOCAL_ENGINE_BEGIN =====
   서버(online/src/rules.js + battle.js)와 같은 규칙 엔진을 그대로 복사한 것 (import/export만 제거, IIFE로 감싸 전역 이름과 충돌하지 않게 함).
   AI 대전은 이 엔진으로 서버 없이 규칙·주사위를 판정한다. 서버 규칙을 바꾸면 이 블록도 같은 내용으로 다시 만들어야 한다(개발 노트 참조). */
const LocalEngine = (function () {
/* 1946: 기갑 체스 — 서버/클라이언트 공용 규칙 (DOM 의존 없음)
   상수, 편성 검증, 전투 시작용 유닛 생성. (전투 규칙은 battle.js) */

const RULES_VERSION = 2;   // v28 사격·승패·재경기 추가로 프로토콜이 바뀌어 1 → 2

const CLASS_STATS = {
  '경전차':   { hp: 5, mov: 3, rng: 2, pen: 3, armF: 7,  armS: 5, armR: 3, hasTurret: true  },
  '중형전차': { hp: 7, mov: 2, rng: 2, pen: 5, armF: 8,  armS: 7, armR: 5, hasTurret: true  },
  '중전차':   { hp: 8, mov: 1, rng: 3, pen: 6, armF: 10, armS: 9, armR: 7, hasTurret: true  },
  '구축전차': { hp: 4, mov: 1, rng: 4, pen: 7, armF: 6,  armS: 4, armR: 3, hasTurret: false }
};

const TANK_DB = [
  { id: 'ger_pz2',      name: '2호전차',     nation: '독일', type: '경전차' },
  { id: 'ger_pantherD', name: '판터D',       nation: '독일', type: '중형전차' },
  { id: 'ger_tiger1',   name: '티거I',       nation: '독일', type: '중전차' },
  { id: 'ger_jpanther', name: '야크트판터',  nation: '독일', type: '구축전차' },
  { id: 'usa_stuart',   name: 'M5 스튜어트', nation: '미국', type: '경전차' },
  { id: 'usa_sherman',  name: 'M4 셔먼',     nation: '미국', type: '중형전차' },
  { id: 'usa_pershing', name: 'M26 퍼싱',    nation: '미국', type: '중전차' },
  { id: 'usa_hellcat',  name: 'M18 헬캣',    nation: '미국', type: '구축전차' },
  { id: 'ussr_bt7',     name: 'BT-7',        nation: '소련', type: '경전차' },
  { id: 'ussr_t3485',   name: 'T-34/85',     nation: '소련', type: '중형전차' },
  { id: 'ussr_is2',     name: 'IS-2',        nation: '소련', type: '중전차' },
  { id: 'ussr_su100',   name: 'SU-100',      nation: '소련', type: '구축전차' }
];

const NATION_ROSTER = {
  '독일': { '중전차': 2, '중형전차': 2, '구축전차': 2, '경전차': 1 },
  '미국': { '중전차': 1, '중형전차': 3, '구축전차': 2, '경전차': 1 },
  '소련': { '중전차': 3, '중형전차': 3, '구축전차': 2, '경전차': 2 }
};

const MOVE_COST = { '중전차': 6, '중형전차': 4, '구축전차': 3, '경전차': 3 };

function nationMaxUnits(nation) {
  return Object.values(NATION_ROSTER[nation]).reduce((a, b) => a + b, 0);
}

/** 좌석별 배치 가능 행: 1P 하단 r=8~9, 2P 상단 r=0~1 */
function deployRowsFor(seat) {
  return seat === 1 ? [8, 9] : [0, 1];
}

/** 편성 검증. 통과하면 정리된 편성을, 실패하면 사유를 돌려준다. */
function validateFormation(f, seat) {
  const bad = (reason) => ({ ok: false, reason });
  if (!f || typeof f !== 'object') return bad('형식 오류');
  const roster = NATION_ROSTER[f.nation];
  if (!roster) return bad('국가 오류');
  if (!Array.isArray(f.units) || f.units.length < 1) return bad('전차가 없습니다');
  if (f.units.length > nationMaxUnits(f.nation)) return bad('최대 편성 대수 초과');
  if (!Number.isInteger(f.commanderIndex) || f.commanderIndex < 0 || f.commanderIndex >= f.units.length) {
    return bad('지휘전차 미지정');
  }
  const rows = deployRowsFor(seat);
  const seen = new Set();
  const counts = {};
  const units = [];
  for (const u of f.units) {
    const tpl = u && TANK_DB.find(t => t.id === u.tankId);
    if (!tpl) return bad('알 수 없는 전차');
    if (tpl.nation !== f.nation) return bad('국가 불일치');
    if (!Number.isInteger(u.r) || !Number.isInteger(u.c)) return bad('좌표 오류');
    if (!rows.includes(u.r) || u.c < 0 || u.c > 9) return bad('배치 위치 오류');
    const key = u.r * 10 + u.c;
    if (seen.has(key)) return bad('중복 칸');
    seen.add(key);
    counts[tpl.type] = (counts[tpl.type] || 0) + 1;
    if (counts[tpl.type] > roster[tpl.type]) return bad('병과 한도 초과');
    units.push({ tankId: u.tankId, r: u.r, c: u.c });
  }
  return { ok: true, formation: { nation: f.nation, units, commanderIndex: f.commanderIndex } };
}

/** 양쪽 편성으로 전투 유닛 생성 (v28: 시너지 없음, 기본 능력치 그대로) */
function createUnits(formations) {
  const units = [];
  for (const owner of [1, 2]) {
    const f = formations[owner];
    f.units.forEach((dep, idx) => {
      const tpl = TANK_DB.find(t => t.id === dep.tankId);
      const st = CLASS_STATS[tpl.type];
      units.push({
        id: `u${owner}_${idx}`, owner, isCommander: idx === f.commanderIndex,
        tankId: dep.tankId, name: tpl.name, nation: tpl.nation, type: tpl.type, hasTurret: st.hasTurret,
        hp: st.hp, maxHp: st.hp, mov: st.mov, rng: st.rng, pen: st.pen,
        armF: st.armF, armS: st.armS, armR: st.armR,
        r: dep.r, c: dep.c, hullDir: owner === 1 ? 'N' : 'S',
        movesUsedThisTurn: 0, attacksUsedThisTurn: 0,
        evadedThisTurn: false, lastTargetId: null, sovFailed: false
      });
    });
  }
  return units;
}

/* 1946: 기갑 체스 — 서버 전투 규칙
   이동·선회·턴 종료·지휘관 능력·소련 이동 주사위 + 사격(구축전차 회피·관통 판정·경전차 연속 사격)·피해·격파·승패·통계·경전차 비상 회피/선회.
   DOM 의존 없음. applyAction은 상태(b)를 직접 바꾸고 이벤트를 돌려준다.
   난수는 rng(n) → 0..n-1 정수 함수로 주입한다(서버=crypto, 테스트=고정값).
   로그 문장의 좌표·방향은 ⟦p:r,c⟧ / ⟦d:N⟧ 토큰으로 보낸다 — 클라이언트가 자기 화면 기준(2P는 180° 회전)으로 바꿔 표시한다. */

const MAX_TURNS = 25;
const DIR_LABEL = { N: '상', E: '우', S: '하', W: '좌' };
const DIRS = ['N', 'E', 'S', 'W'];
const VEC = { N: [-1, 0], S: [1, 0], W: [0, -1], E: [0, 1] };
const P = (r, c) => `⟦p:${r},${c}⟧`;   // 좌표 토큰 (기준 좌표, 0부터)
const D = (d) => `⟦d:${d}⟧`;           // 방향 토큰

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
const burstSize = (u) => (u.type === '경전차' ? 2 : 1);

function stepDir(a, c) {
  if (c.r < a.r) return 'N';
  if (c.r > a.r) return 'S';
  return c.c > a.c ? 'E' : 'W';
}

/* 아군 진영 방향(1P 아래=행 증가, 2P 위=행 감소) 구간이 경로에 있는지 */
function pathHasHomewardStep(unit, path) {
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

/* ---------- 통계 ---------- */
function newStat(u) {
  return {
    id: u.id, owner: u.owner, name: u.name, nation: u.nation, type: u.type, tankId: u.tankId, isCommander: u.isCommander,
    dmgDealt: 0, shots: 0, hits: 0, kills: 0, bounces: 0, dmgTaken: 0
  };
}

/* ---------- 시작 / 턴 ---------- */
function createBattle(units) {
  const stats = {};
  units.forEach(u => { stats[u.id] = newStat(u); });
  return {
    units, turn: 1, maxTurns: MAX_TURNS, playerTurnCount: { 1: 0, 2: 0 }, currentPlayer: 1,
    remMove: 12, remAttack: 2, abilityPhase: null, buffedUnitId: null, germanBonusActive: false,
    pending: null, gameOver: false, result: null, stats
  };
}

function beginBattle(b) {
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
  b.gameOver = true; b.pending = null;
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

/* 승리 조건: 상대 지휘전차 격파 또는 상대 전차 전멸 */
function checkVictory(b, events) {
  const cmd1 = b.units.find(u => u.owner === 1 && u.isCommander);
  const cmd2 = b.units.find(u => u.owner === 2 && u.isCommander);
  const n1 = b.units.filter(u => u.owner === 1).length;
  const n2 = b.units.filter(u => u.owner === 2).length;
  let winner = 0, reason = '';
  if (!cmd2 || n2 === 0) { winner = 1; reason = !cmd2 ? '적 지휘전차 격파' : '적 전차 전멸'; }
  else if (!cmd1 || n1 === 0) { winner = 2; reason = !cmd1 ? '1P 지휘전차 격파' : '1P 전차 전멸'; }
  if (!winner) return false;
  b.gameOver = true; b.pending = null;
  events.push(log(`🏆 ${winner}P 승리! (${reason})`));
  b.result = { winner, title: `🏆 ${winner}P 승리!`, plain: reason };
  return true;
}

/* ---------- 경로 검증 ---------- */
function validatePath(b, unit, raw, maxSteps) {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 14) return '경로가 올바르지 않습니다.';
  const path = [];
  for (const p of raw) {
    if (!p || !isInt(p.r) || !isInt(p.c) || p.r < 0 || p.r > 9 || p.c < 0 || p.c > 9) return '경로가 올바르지 않습니다.';
    path.push({ r: p.r, c: p.c });
  }
  if (path[0].r !== unit.r || path[0].c !== unit.c) return '출발 위치가 올바르지 않습니다.';
  if (path.length - 1 > maxSteps) return `기동 가능 거리(${maxSteps}칸)를 넘었습니다.`;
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
  events.push(log(`${b.currentPlayer}P [${unit.name}] → ${P(end.r, end.c)} 이동 (${note}차체:${D(finalDir)} 자동 선회, ${usedBonus ? '보너스 이동' : '기동 -' + cost})`));
  events.push({ k: 'move', unitId: unit.id, path, startDir, finalDir });
  unit.r = end.r; unit.c = end.c; unit.hullDir = finalDir;
}

/* ---------- 사격 판정 보조 ---------- */
/* 사선·사거리 기준 대상 (경전차 묶음의 2번째 발은 직전 대상만) */
function rawTargets(b, u) {
  const dirs = u.hasTurret ? ['N', 'S', 'W', 'E'] : [u.hullDir];
  const out = [];
  for (const d of dirs) {
    const [dr, dc] = VEC[d];
    for (let s = 1; s <= u.rng; s++) {
      const r = u.r + dr * s, c = u.c + dc * s;
      if (r < 0 || r > 9 || c < 0 || c > 9) break;
      const x = unitAt(b, r, c);
      if (x) { if (x.owner !== u.owner) out.push(x); break; }
    }
  }
  if (u.type === '경전차' && u.attacksUsedThisTurn % 2 === 1) return out.filter(t => t.id === u.lastTargetId);
  return out;
}

/* 묶음 기준 사격 가능 여부: 묶음 진행 중이면 같은 대상이 사선 안에, 0번째 묶음은 사격 포인트(또는 독일 보너스), 1번째 묶음은 독일 버프 전용 */
function canAttack(b, u) {
  const k = u.attacksUsedThisTurn, B = burstSize(u);
  if (k % B !== 0) return rawTargets(b, u).length > 0;
  const burst = k / B;
  if (burst === 0) return b.remAttack > 0 || isBonusUnit(b, u);
  if (burst === 1) return isBonusUnit(b, u);
  return false;
}

function hitAspect(a, t) {
  const dr = Math.sign(t.r - a.r), dc = Math.sign(t.c - a.c);
  const f = VEC[t.hullDir];
  const dot = dr * f[0] + dc * f[1];
  if (dot === -1) return { side: '정면', armor: t.armF };
  if (dot === 1) return { side: '후면', armor: t.armR };
  return { side: '측면', armor: t.armS };
}

/* 사격 포인트 소모: 묶음의 첫 발에서만 (0번째 묶음=사격 포인트, 1번째 묶음=독일 보너스) */
function consumeAttack(b, u) {
  const k = u.attacksUsedThisTurn, B = burstSize(u);
  if (k % B === 0) {
    const burst = k / B;
    if (burst === 0) {
      if (isBonusUnit(b, u) && b.remAttack <= 0) b.germanBonusActive = false;
      else b.remAttack = Math.max(0, b.remAttack - 1);
    } else if (isBonusUnit(b, u)) b.germanBonusActive = false;
  }
  u.attacksUsedThisTurn++;
}

function forfeitRemainder(u) {
  const B = burstSize(u), k = u.attacksUsedThisTurn;
  if (k % B !== 0) u.attacksUsedThisTurn = Math.ceil(k / B) * B;
}

/* 결과 확인 후 이어서 쏠 수 있는 종류: 'chain'(같은 묶음 둘째 발) / 'extend'(독일 버프 경전차의 한 묶음 더) / 'end' */
function shotOption(b, a, t, dmg) {
  if (a.type === '경전차' && t.hp - dmg > 0) {
    const next = a.attacksUsedThisTurn + 1;
    if (next % burstSize(a) !== 0) return 'chain';
    if (next === burstSize(a) && isBonusUnit(b, a)) return 'extend';
  }
  return 'end';
}

function shotPending(seat, a, t) {
  return { kind: t.type === '구축전차' ? 'TD_DODGE_ROLL' : 'PEN_ROLL', seat, attackerId: a.id, targetId: t.id };
}

function evasionCells(b, u) {
  const seen = new Set([u.r * 10 + u.c]);
  const q = [{ r: u.r, c: u.c, d: 0 }];
  const out = [];
  while (q.length) {
    const cur = q.shift();
    if (cur.d >= 2) continue;
    for (const v of Object.values(VEC)) {
      const r = cur.r + v[0], c = cur.c + v[1];
      if (r < 0 || r > 9 || c < 0 || c > 9) continue;
      const k = r * 10 + c;
      if (seen.has(k) || unitAt(b, r, c)) continue;
      seen.add(k); q.push({ r, c, d: cur.d + 1 }); out.push({ r, c });
    }
  }
  return out;
}

function offerEvasion(b, a, events) {
  if (a.type === '경전차' && b.units.includes(a) && !a.evadedThisTurn && evasionCells(b, a).length > 0) {
    b.pending = { kind: 'EVASION', seat: a.owner, unitId: a.id };
    events.push(log(`🚀 [${a.name}] 사격 후 비상 회피 기동 가능 (2칸 이내)`));
  }
}

/* ---------- 행동 ---------- */
function applyAction(b, seat, m, rng) {
  if (b.gameOver) return fail('INVALID_PHASE', '이미 종료된 전투입니다.');
  if (seat !== b.currentPlayer) return fail('NOT_YOUR_TURN', '상대 턴입니다.');
  const events = [];

  if (b.pending) {
    const p = b.pending;
    if (p.seat !== seat) return fail('NOT_YOUR_TURN', '상대 턴입니다.');
    switch (p.kind) {
      case 'HEAL_ROLL': case 'SOV_ROLL': case 'TD_DODGE_ROLL': case 'PEN_ROLL':
        if (m.t === 'DICE_ROLL_REQ') return rollPending(b, seat, rng, events);
        return fail('INVALID_PHASE', '주사위 판정을 먼저 진행하세요.');
      case 'SOV_CHOICE':
        if (m.t === 'MOVE_CHOICE') return moveChoice(b, seat, m, events);
        return fail('INVALID_PHASE', '이동 여부를 먼저 선택하세요.');
      case 'SHOT_CHOICE':
        if (m.t === 'SHOT_CHOICE') return shotChoice(b, seat, m, rng, events);
        return fail('INVALID_PHASE', '사격 결과를 먼저 확인하세요.');
      case 'EVASION':
        if (m.t === 'EVASION_MOVE') return evasionMove(b, seat, m, events);
        if (m.t === 'EVASION_SKIP') {
          b.pending = null;
          events.push(log('⏭️ 경전차 비상 회피 기동을 사용하지 않았습니다.'));
          return ok(events);
        }
        return fail('INVALID_PHASE', '비상 회피 기동을 하거나 건너뛰세요.');
      case 'EVASION_ROTATE':
        if (m.t === 'UNIT_ROTATE') return evasionRotate(b, seat, m, events);
        if (m.t === 'EVASION_ROTATE_SKIP') {
          const u = byId(b, p.unitId);
          b.pending = null;
          events.push(log(`⏭️ [${u ? u.name : ''}] 비상 선회를 하지 않았습니다.`));
          return ok(events);
        }
        return fail('INVALID_PHASE', '비상 선회를 하거나 건너뛰세요.');
      default: return fail('INVALID_PHASE');
    }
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
    case 'ATTACK': return actionAttack(b, seat, m, events);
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
  const path = validatePath(b, unit, m.path, unit.mov);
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

/* 사격 요청: 사선·사거리·묶음 규칙 검증 후 회피(구축전차) 또는 관통 판정 대기 상태로 */
function actionAttack(b, seat, m, events) {
  if (b.abilityPhase) return fail('INVALID_PHASE', '지휘관 능력을 먼저 사용하거나 건너뛰세요.');
  const a = byId(b, m.attackerId);
  const t = byId(b, m.targetId);
  if (!a || a.owner !== seat) return fail('ILLEGAL_ACTION', '내 전차가 아닙니다.');
  if (!t || t.owner === seat) return fail('ILLEGAL_ACTION', '사격 대상이 올바르지 않습니다.');
  if (!canAttack(b, a)) return fail('ILLEGAL_ACTION', '사격할 수 없습니다. (사격 포인트 부족 또는 연속 사격 불가)');
  if (!rawTargets(b, a).some(x => x.id === t.id)) return fail('ILLEGAL_ACTION', '사거리 또는 사선 밖의 대상입니다.');
  b.pending = shotPending(seat, a, t);
  events.push(log(`🎯 ${seat}P [${a.name}] → [${t.name}] 사격 개시`));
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
  if (p.kind === 'TD_DODGE_ROLL') {   // 구축전차 회피: 5·6이면 사격이 빗나간다
    const a = byId(b, p.attackerId), t = byId(b, p.targetId);
    const dv = rng(6) + 1;
    events.push({ k: 'dice', seat, mode: 'TD_DODGE', value: dv });
    if (dv >= 5) {
      b.pending = { kind: 'SHOT_CHOICE', seat, attackerId: a.id, targetId: t.id, missed: true, dodgeDv: dv, dmg: 0, opt: shotOption(b, a, t, 0) };
    } else {
      b.pending = { kind: 'PEN_ROLL', seat, attackerId: a.id, targetId: t.id, dodgeDv: dv };
    }
    return ok(events);
  }
  if (p.kind === 'PEN_ROLL') {   // 관통 판정: 피해 = 관통 + 주사위 + 1 - 장갑 (0 이하면 도탄)
    const a = byId(b, p.attackerId), t = byId(b, p.targetId);
    const asp = hitAspect(a, t);
    const dv = rng(6) + 1;
    const raw = a.pen + dv + 1 - asp.armor;
    const dmg = raw > 0 ? raw : 0;
    events.push({ k: 'dice', seat, mode: 'PEN', value: dv, pen: a.pen, armor: asp.armor, side: asp.side, raw });
    b.pending = {
      kind: 'SHOT_CHOICE', seat, attackerId: a.id, targetId: t.id, missed: false, dodgeDv: p.dodgeDv || 0,
      dv, pen: a.pen, armor: asp.armor, side: asp.side, raw, dmg, opt: shotOption(b, a, t, dmg)
    };
    return ok(events);
  }
  return fail('INVALID_PHASE');
}

/* 사격 결과 적용: 피해·사격 포인트·통계·격파. chain=true면 같은 대상에게 이어서 쏘므로 묶음/격파 후처리를 하지 않는다 */
function applyShot(b, a, t, p, chain, events) {
  const seat = a.owner;
  const applied = Math.min(p.dmg, t.hp);
  t.hp -= p.dmg;
  consumeAttack(b, a);
  if (!chain) forfeitRemainder(a);
  a.lastTargetId = t.id;

  const as = b.stats[a.id], ts = b.stats[t.id];
  if (as) { as.shots++; if (p.dmg > 0) { as.hits++; as.dmgDealt += applied; } }
  if (ts && !p.missed) { if (p.dmg > 0) ts.dmgTaken += applied; else ts.bounces++; }

  if (p.missed) {
    events.push(log(`💨 ${seat}P [${a.name}] → [${t.name}] 사격 빗나감 (회피 주사위 ${p.dodgeDv})`));
  } else {
    const detail = p.raw > 0
      ? `관통(${p.pen})+🎲(${p.dv})+1 - ${p.side}장갑(${p.armor}) = ${p.dmg} 피해!`
      : `관통(${p.pen})+🎲(${p.dv})+1 - ${p.side}장갑(${p.armor}) = ${p.raw} → 🛡️ 도탄!`;
    events.push(log(`💥 ${seat}P [${a.name}] → [${t.name}] ${p.side} 사격: ${detail}`));
  }
  events.push({ k: 'shot', attackerId: a.id, targetId: t.id, dmg: applied, missed: !!p.missed });

  if (chain && t.hp > 0) return;

  if (t.hp <= 0) {
    t.hp = 0;
    if (as) as.kills++;
    events.push(log(`🔥 ${t.isCommander ? '지휘전차 ' : ''}[${t.name}] 격파됨!`));
    events.push({ k: 'destroyed', unitId: t.id, name: t.name, owner: t.owner, isCommander: t.isCommander });
    b.units = b.units.filter(u => u.id !== t.id);
  }
  b.pending = null;
  checkVictory(b, events);
  if (!b.gameOver) offerEvasion(b, a, events);
}

function shotChoice(b, seat, m, rng, events) {
  const p = b.pending;
  const a = byId(b, p.attackerId), t = byId(b, p.targetId);
  if (!a || !t) { b.pending = null; return fail('ILLEGAL_ACTION', '사격 상태가 올바르지 않습니다.'); }
  if (m.action !== 'chain' && m.action !== 'end') return fail('ILLEGAL_ACTION', '선택이 올바르지 않습니다.');
  if (m.action === 'chain') {
    if (p.opt !== 'chain' && p.opt !== 'extend') return fail('ILLEGAL_ACTION', '연속 사격을 할 수 없습니다.');
    applyShot(b, a, t, p, true, events);
    b.pending = shotPending(seat, a, t);
    if (!canAttack(b, a) || !rawTargets(b, a).some(x => x.id === t.id)) {   // 방어적 처리: 이어 쏠 수 없으면 여기서 마무리
      b.pending = null;
      forfeitRemainder(a);
      offerEvasion(b, a, events);
      return ok(events);
    }
    return rollPending(b, seat, rng, events);   // 연속 사격은 바로 다음 판정 주사위를 굴린다
  }
  applyShot(b, a, t, p, false, events);
  return ok(events);
}

function moveChoice(b, seat, m, events) {
  const p = b.pending;
  if (p.kind !== 'SOV_CHOICE') return fail('INVALID_PHASE');
  const unit = byId(b, p.unitId);
  if (m.pay) {
    if (unit.hp <= 1) return fail('ILLEGAL_ACTION', '내구도가 1이라 패널티 이동을 선택할 수 없습니다.');
    unit.hp -= 1; unit.sovFailed = false; b.pending = null;
    if (b.stats[unit.id]) b.stats[unit.id].dmgTaken++;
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
  events.push(log(`🔄 ${seat}P [${unit.name}] 차체 선회 → ${D(m.dir)} (기동 -1)`));
  events.push({ k: 'rotate', unitId: unit.id, from, to: m.dir });
  return ok(events);
}

/* 경전차 비상 회피: 사격 직후 2칸 이내, 기동 포인트 소모 없음, 턴당 1회 (건너뛰면 사용한 것으로 치지 않음) */
function evasionMove(b, seat, m, events) {
  const unit = byId(b, b.pending.unitId);
  if (!unit) { b.pending = null; return fail('ILLEGAL_ACTION', '전차를 찾을 수 없습니다.'); }
  const path = validatePath(b, unit, m.path, 2);
  if (typeof path === 'string') return fail('ILLEGAL_ACTION', path);
  const end = path[path.length - 1];
  const startDir = unit.hullDir;
  const finalDir = stepDir(path[path.length - 2], end);
  unit.evadedThisTurn = true;
  events.push(log(`🚀 ${seat}P [${unit.name}] 비상 회피 → ${P(end.r, end.c)} (차체:${D(finalDir)})`));
  events.push({ k: 'move', unitId: unit.id, path, startDir, finalDir });
  unit.r = end.r; unit.c = end.c; unit.hullDir = finalDir;
  b.pending = { kind: 'EVASION_ROTATE', seat, unitId: unit.id };   // 이어서 비상 선회(무료, 선택)
  return ok(events);
}

function evasionRotate(b, seat, m, events) {
  const unit = byId(b, b.pending.unitId);
  if (!unit || m.unitId !== unit.id) return fail('ILLEGAL_ACTION', '전차가 올바르지 않습니다.');
  if (!DIRS.includes(m.dir) || m.dir === unit.hullDir) return fail('ILLEGAL_ACTION', '선회 방향이 올바르지 않습니다.');
  const from = unit.hullDir;
  unit.hullDir = m.dir;
  b.pending = null;
  events.push(log(`🔄 ${seat}P [${unit.name}] 비상 선회 → ${D(m.dir)} (기동 소모 없음)`));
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

  return { RULES_VERSION, validateFormation, createUnits, createBattle, beginBattle, applyAction,
    rawTargets, canAttack, canMove, canRotate, hitAspect, evasionCells, moveCost, isBonusUnit, burstSize,
    VEC, DIRS, stepDir, pathHasHomewardStep, CLASS_STATS, MOVE_COST };
})();
/* ===== LOCAL_ENGINE_END ===== */
