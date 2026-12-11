/* 1946: 기갑 체스 — 서버/클라이언트 공용 규칙 (DOM 의존 없음)
   상수, 편성 검증, 전투 시작용 유닛 생성. (전투 규칙은 battle.js) */

export const RULES_VERSION = 2;   // v28 사격·승패·재경기 추가로 프로토콜이 바뀌어 1 → 2

export const CLASS_STATS = {
  '경전차':   { hp: 5, mov: 3, rng: 2, pen: 3, armF: 7,  armS: 5, armR: 3, hasTurret: true  },
  '중형전차': { hp: 7, mov: 2, rng: 2, pen: 5, armF: 8,  armS: 7, armR: 5, hasTurret: true  },
  '중전차':   { hp: 8, mov: 1, rng: 3, pen: 6, armF: 10, armS: 9, armR: 7, hasTurret: true  },
  '구축전차': { hp: 4, mov: 1, rng: 4, pen: 7, armF: 6,  armS: 4, armR: 3, hasTurret: false }
};

export const TANK_DB = [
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

export const NATION_ROSTER = {
  '독일': { '중전차': 2, '중형전차': 2, '구축전차': 2, '경전차': 1 },
  '미국': { '중전차': 1, '중형전차': 3, '구축전차': 2, '경전차': 1 },
  '소련': { '중전차': 3, '중형전차': 3, '구축전차': 2, '경전차': 2 }
};

export const MOVE_COST = { '중전차': 6, '중형전차': 4, '구축전차': 3, '경전차': 3 };

export function nationMaxUnits(nation) {
  return Object.values(NATION_ROSTER[nation]).reduce((a, b) => a + b, 0);
}

/** 좌석별 배치 가능 행: 1P 하단 r=8~9, 2P 상단 r=0~1 */
export function deployRowsFor(seat) {
  return seat === 1 ? [8, 9] : [0, 1];
}

/** 편성 검증. 통과하면 정리된 편성을, 실패하면 사유를 돌려준다. */
export function validateFormation(f, seat) {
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
export function createUnits(formations) {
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
