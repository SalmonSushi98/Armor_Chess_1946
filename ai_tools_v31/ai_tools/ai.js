/* ===== ARMOR_AI_BEGIN =====
   AI 대전 상대(2P) 정책. LocalEngine(서버와 같은 규칙 엔진)의 상태 b를 보고 "다음에 보낼 메시지 1개"를 돌려준다.
   decide(b, seat, level, mem) → { msg, ui:{actor,target,kind} } | null(내 차례 아님)
   level: 'easy' | 'normal' | 'hard'.  mem: 호출 사이에 유지되는 메모(턴이 바뀌면 자동 초기화).
   엔진이 쓰는 판정 함수(rawTargets/canAttack/canMove 등)를 그대로 써서 엔진이 거절할 행동은 만들지 않는다. */
const ArmorAI = (function (E) {
  'use strict';
  const VEC = E.VEC, DIRS = ['N', 'E', 'S', 'W'];
  const inb = (r, c) => r >= 0 && r <= 9 && c >= 0 && c <= 9;
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const cheb = (a, r, c) => Math.max(Math.abs(a.r - r), Math.abs(a.c - c));
  const man = (a, r, c) => Math.abs(a.r - r) + Math.abs(a.c - c);
  const VALUE = { '중전차': 5, '중형전차': 4, '구축전차': 3.5, '경전차': 2.5 };        // 기물 가치(손실 평가용)
  const REACH = { '중전차': 1, '중형전차': 2, '구축전차': 1, '경전차': 3 };            // 적이 한 번 이동으로 닿을 수 있는 칸 수(위협 추정용)
  const ADV_W = { '중전차': 0.2, '중형전차': 0.2, '구축전차': 0.07, '경전차': 0.22 };  // 적 지휘전차 쪽으로 전진하려는 정도
  const other = (s) => (s === 1 ? 2 : 1);

  /* ---------- 피해 기대값 ---------- */
  const expCache = {};
  function shotStats(pen, armor, hp, isTD) {
    const key = pen + ',' + armor + ',' + hp + ',' + (isTD ? 1 : 0);
    if (expCache[key]) return expCache[key];
    let exp = 0, kill = 0;
    for (let dv = 1; dv <= 6; dv++) { const raw = pen + dv + 1 - armor, d = raw > 0 ? raw : 0; exp += d; if (d >= hp) kill++; }
    exp /= 6; kill /= 6;
    if (isTD) { exp *= 4 / 6; kill *= 4 / 6; }     // 구축전차는 회피(5·6)로 1/3 빗나감
    return (expCache[key] = { exp, kill });
  }
  function armorVs(ar, ac, tr, tc, dir, st) {      // 공격자(ar,ac)가 차체 방향 dir인 목표(tr,tc)를 쏠 때의 장갑
    const dr = Math.sign(tr - ar), dc = Math.sign(tc - ac), f = VEC[dir];
    const dot = dr * f[0] + dc * f[1];
    return dot === -1 ? st.armF : dot === 1 ? st.armR : st.armS;
  }
  function attackValue(level, att, t, fr, fc) {
    const st = shotStats(att.pen, armorVs(fr, fc, t.r, t.c, t.hullDir, t), t.hp, t.type === '구축전차');
    let exp = st.exp, kill = st.kill;
    if (att.type === '경전차') { exp *= 1.7; kill = Math.min(1, kill * 1.8); }   // 2연속 사격
    if (level === 'hard') return exp + kill * (3 + VALUE[t.type]) + (t.isCommander ? exp * 0.9 + kill * 40 : 0);
    return exp + kill * 3 + (t.isCommander ? exp * 0.5 : 0);
  }

  /* ---------- 보드 보조 ---------- */
  const occOf = (b) => { const m = new Map(); b.units.forEach(u => m.set(u.r * 10 + u.c, u)); return m; };
  function visibleTargets(occ, u, r, c, dir) {   // (r,c)에서 dir을 보고 있을 때 사선·사거리 안의 적 (u 자신의 원래 칸은 무시)
    const out = [];
    for (const d of (u.hasTurret ? DIRS : [dir])) {
      for (let s = 1; s <= u.rng; s++) {
        const rr = r + VEC[d][0] * s, cc = c + VEC[d][1] * s;
        if (!inb(rr, cc)) break;
        const x = occ.get(rr * 10 + cc);
        if (x && x.id !== u.id) { if (x.owner !== u.owner) out.push(x); break; }
      }
    }
    return out;
  }
  function reachStates(occ, u, maxSteps) {      // 이동 가능한 (칸, 도착 방향, 경로) 전부
    const out = [], seen = new Set();
    let frontier = [{ r: u.r, c: u.c, path: [{ r: u.r, c: u.c }] }];
    for (let step = 1; step <= maxSteps; step++) {
      const next = [];
      for (const f of frontier) for (const d of DIRS) {
        const nr = f.r + VEC[d][0], nc = f.c + VEC[d][1];
        if (!inb(nr, nc) || occ.has(nr * 10 + nc)) continue;
        if (f.path.some(p => p.r === nr && p.c === nc)) continue;
        const key = nr + ',' + nc + ',' + d;
        if (seen.has(key)) continue;
        seen.add(key);
        const path = f.path.concat([{ r: nr, c: nc }]);
        out.push({ r: nr, c: nc, dir: d, path });
        next.push({ r: nr, c: nc, path });
      }
      frontier = next;
    }
    return out;
  }

  /* ---------- 위협 지도: 상대가 다음 턴에 (이동 후) 이 칸의 내 전차를 쏠 때의 기대 피해 (내 차체 방향별) ---------- */
  function buildThreat(b, seat, occ) {
    const T = { N: new Float32Array(100), E: new Float32Array(100), S: new Float32Array(100), W: new Float32Array(100) };
    for (const e of b.units) {
      if (e.owner === seat) continue;
      const reach = REACH[e.type];
      const Ys = [{ r: e.r, c: e.c, w: 1 }];
      const seen = new Set([e.r * 10 + e.c]);
      let fr = [{ r: e.r, c: e.c }];
      for (let s = 1; s <= reach; s++) {
        const nx = [];
        for (const f of fr) for (const d of DIRS) {
          const nr = f.r + VEC[d][0], nc = f.c + VEC[d][1];
          if (!inb(nr, nc) || occ.has(nr * 10 + nc) || seen.has(nr * 10 + nc)) continue;
          seen.add(nr * 10 + nc); Ys.push({ r: nr, c: nc, w: 0.6 }); nx.push({ r: nr, c: nc });
        }
        fr = nx;
      }
      const best = { N: new Float32Array(100), E: new Float32Array(100), S: new Float32Array(100), W: new Float32Array(100) };
      const tdW = e.hasTurret ? 1 : 0.7;
      for (const Y of Ys) {
        for (const d of DIRS) {
          for (let s = 1; s <= e.rng; s++) {
            const rr = Y.r + VEC[d][0] * s, cc = Y.c + VEC[d][1] * s;
            if (!inb(rr, cc)) break;
            const k = rr * 10 + cc, x = occ.get(k);
            // 목표 병과 장갑은 호출 시점에 모르므로 '평균 장갑'(중형전차)으로 근사: 정면 8 / 측면 7 / 후면 5
            for (const hd of DIRS) {
              const dr = Math.sign(rr - Y.r), dc = Math.sign(cc - Y.c), f = VEC[hd], dot = dr * f[0] + dc * f[1];
              const armor = dot === -1 ? 8 : dot === 1 ? 5 : 7;
              const v = shotStats(e.pen, armor, 99, false).exp * Y.w * tdW;
              if (v > best[hd][k]) best[hd][k] = v;
            }
            if (x) break;   // 사선은 처음 만나는 기물에서 막힘 (그 기물 칸은 표적으로 포함)
          }
        }
      }
      for (const hd of DIRS) for (let i = 0; i < 100; i++) T[hd][i] += best[hd][i];
    }
    return T;
  }

  /* ---------- 평가 컨텍스트 ---------- */
  const PARAM = {
    easy:   { safetyW: 0,   offNow: 1, offLater: 0.2, progW: 1,   thr: 0,    maxMoves: 3, perUnit: 1 },
    normal: { safetyW: 1.0, offNow: 1, offLater: 0.4, progW: 1.4, thr: 0.1,  maxMoves: 7, perUnit: 2 },
    hard:   { safetyW: 0.3, offNow: 1, offLater: 0.8, progW: 3.5, thr: 0.15, maxMoves: 9, perUnit: 2 }   // 시뮬레이션 튜닝값(어려움 vs 보통 약 65%)
  };
  function makeCtx(b, seat, level, mem) {
    const me = b.units.filter(u => u.owner === seat), foes = b.units.filter(u => u.owner !== seat);
    const occ = occOf(b);
    const ctx = { b, seat, level, mem, me, foes, occ, P: PARAM[level],
      foeCmd: foes.find(u => u.isCommander) || foes[0], myCmd: me.find(u => u.isCommander) };
    ctx.threat = level === 'easy' ? null : buildThreat(b, seat, occ);
    // 공세 압력: 턴이 지날수록, 그리고 판정(지휘전차 HP → 잔존 대수)에서 앞서 있지 않을수록 위험을 더 감수하고 전진한다
    const myHp = ctx.myCmd ? ctx.myCmd.hp : 0, foeHp = ctx.foeCmd ? ctx.foeCmd.hp : 0;
    const ahead = myHp > foeHp || (myHp === foeHp && me.length > foes.length);
    const behind = myHp < foeHp || (myHp === foeHp && me.length < foes.length);
    const tp = Math.min(1, b.turn / 14);
    ctx.urgency = ahead ? tp * 0.25 : behind ? 0.35 + tp * 0.65 : 0.2 + tp * 0.8;
    return ctx;
  }
  function nearestFoeDist(ctx, r, c) { let d = 99; for (const f of ctx.foes) d = Math.min(d, man(f, r, c)); return d; }

  /* 전차 u가 (r,c)에서 dir을 보고 서 있을 때의 점수 (높을수록 좋음). off: 지금 쏠 수 있는 최고 사격 가치 */
  function evalState(ctx, u, r, c, dir, occNoU, canAtk) {
    const P = ctx.P;
    let s = 0, off = 0;
    if (ctx.threat) {
      const th = ctx.threat[dir][r * 10 + c] * (u.type === '구축전차' ? 4 / 6 : 1);
      const val = VALUE[u.type] * (u.isCommander ? 2.2 : 1);
      s -= (Math.min(th, u.hp) / u.maxHp) * val * P.safetyW * (1 - 0.75 * ctx.urgency);
    }
    const tg = visibleTargets(occNoU, u, r, c, dir);
    if (tg.length) {
      let best = 0, sum = 0;
      for (const t of tg) { const v = attackValue(ctx.level, u, t, r, c); sum += v; if (v > best) best = v; }
      off = best;
      s += best * (canAtk ? P.offNow : P.offLater) + 0.12 * (sum - best);
    }
    if (u.isCommander) {
      const rad = u.nation === '미국' ? 2 : 3;
      let near = 0; for (const a of ctx.me) if (a.id !== u.id && cheb(a, r, c) <= rad) near++;
      s += 0.25 * Math.min(4, near);
      if (ctx.level === 'hard') s -= Math.max(0, 3 - nearestFoeDist(ctx, r, c)) * 0.6;   // 지휘전차는 적 근처를 피한다
    } else if (ctx.foeCmd) {
      s -= man(ctx.foeCmd, r, c) * ADV_W[u.type] * P.progW * (1 + 1.5 * ctx.urgency);
    }
    return { s, off };
  }

  /* ---------- 즉시 사격 후보 ---------- */
  function attackOptions(ctx) {
    const out = [];
    for (const u of ctx.me) {
      if (!E.canAttack(ctx.b, u)) continue;
      for (const t of E.rawTargets(ctx.b, u)) out.push({ u, t, score: attackValue(ctx.level, u, t, u.r, u.c) });
    }
    return out;
  }

  /* ---------- 이동·선회 후보 ---------- */
  function bestMove(ctx) {
    const { b, mem, P } = ctx;
    if (mem.moveCount >= P.maxMoves) return null;
    let best = null;
    for (const u of ctx.me) {
      if (mem.noMove[u.id] || (mem.perUnit[u.id] || 0) >= P.perUnit) continue;
      if (ctx.level === 'normal' && u.isCommander && !ctx.threat) continue;
      const occNoU = new Map(ctx.occ); occNoU.delete(u.r * 10 + u.c);
      const canAtk = E.canAttack(b, u);
      const base = evalState(ctx, u, u.r, u.c, u.hullDir, occNoU, canAtk).s;
      if (E.canMove(b, u)) {
        const cost = E.moveCost(u);
        for (const st of reachStates(ctx.occ, u, u.mov)) {
          const ev = evalState(ctx, u, st.r, st.c, st.dir, occNoU, canAtk);
          let delta = ev.s - base - cost * 0.015;
          if (u.nation === '소련' && !E.pathHasHomewardStep(u, st.path)) delta -= u.sovFailed ? 1.6 : 0.4;   // 소련 이동 주사위 위험
          if (u.isCommander && ctx.level === 'normal') delta -= 0.3;
          if (!best || delta > best.delta) best = { kind: 'move', u, st, delta, off: canAtk ? ev.off : 0 };
        }
      }
      if (E.canRotate(b, u) && (!u.hasTurret || ctx.level === 'hard')) {
        for (const d of DIRS) {
          if (d === u.hullDir) continue;
          const ev = evalState(ctx, u, u.r, u.c, d, occNoU, canAtk);
          const delta = ev.s - base - 0.1;
          if (!best || delta > best.delta) best = { kind: 'rotate', u, dir: d, delta, off: canAtk ? ev.off : 0 };
        }
      }
    }
    return best;
  }

  /* ---------- 메시지 만들기 ---------- */
  const A = (msg, actor, target, kind) => ({ msg, ui: { actor: actor || null, target: target || null, kind: kind || 'act' } });
  function moveMsg(m) {
    return m.kind === 'move'
      ? A({ t: 'UNIT_MOVE', unitId: m.u.id, path: m.st.path }, m.u.id)
      : A({ t: 'UNIT_ROTATE', unitId: m.u.id, dir: m.dir }, m.u.id);
  }

  /* ---------- 지휘관 능력 ---------- */
  function chooseAbility(ctx) {
    const { b, level, seat } = ctx;
    const cmd = ctx.myCmd;
    if (!cmd) return A({ t: 'ABILITY_SKIP' });
    if (b.abilityPhase === 'GER_BUFF') {
      const cands = ctx.me.filter(u => u.id !== cmd.id && cheb(cmd, u.r, u.c) <= 3);
      if (!cands.length) return A({ t: 'ABILITY_SKIP' });
      let t;
      if (level === 'easy') t = pick(cands);
      else {
        let bestS = -1e9;
        for (const u of cands) {
          const tg = E.rawTargets(b, u);
          let s = 0;
          for (const x of tg) s = Math.max(s, attackValue(level, u, x, u.r, u.c));
          s = s * (level === 'hard' ? 1.5 : 1) + (u.type === '경전차' ? 1.2 : 0) + (u.type === '중형전차' ? 0.4 : 0);
          if (!tg.length && ctx.foeCmd) s -= man(ctx.foeCmd, u.r, u.c) * 0.05;
          s += Math.random() * 0.2;
          if (s > bestS) { bestS = s; t = u; }
        }
      }
      return A({ t: 'ABILITY_USE', targetId: t.id }, cmd.id, t.id);
    }
    if (b.abilityPhase === 'USA_HEAL') {
      const cands = ctx.me.filter(u => cheb(cmd, u.r, u.c) <= 2 && u.hp < u.maxHp);
      if (!cands.length) return A({ t: 'ABILITY_SKIP' });
      let t;
      if (level === 'easy') t = pick(cands);
      else t = cands.slice().sort((x, y) => ((y.maxHp - y.hp) * VALUE[y.type] * (y.isCommander ? 2.2 : 1)) - ((x.maxHp - x.hp) * VALUE[x.type] * (x.isCommander ? 2.2 : 1)))[0];
      return A({ t: 'ABILITY_USE', targetId: t.id }, cmd.id, t.id);
    }
    return A({ t: 'ABILITY_SKIP' });
  }

  /* ---------- 대기 중인 판정·선택 ---------- */
  function handlePending(ctx) {
    const { b, level, mem } = ctx;
    const p = b.pending;
    switch (p.kind) {
      case 'HEAL_ROLL': case 'SOV_ROLL': case 'TD_DODGE_ROLL': case 'PEN_ROLL':
        return A({ t: 'DICE_ROLL_REQ' }, null, null, 'dice');
      case 'SOV_CHOICE': {
        const u = b.units.find(x => x.id === p.unitId);
        let pay = false;
        if (u && u.hp > 1) {
          if (level === 'easy') pay = Math.random() < 0.4;
          else if (level === 'normal') pay = u.hp >= 3 && !u.isCommander;
          else pay = u.hp >= 3 && !(u.isCommander && u.hp <= 5) && (mem.lastDelta || 0) > 0.9;
        }
        if (!pay && u) mem.noMove[u.id] = true;   // 포기한 전차는 이번 턴 다시 이동 시도하지 않는다(무한 반복 방지)
        return A({ t: 'MOVE_CHOICE', pay }, u && u.id, null, 'choice');
      }
      case 'SHOT_CHOICE': {
        const chain = (p.opt === 'chain' || p.opt === 'extend') && !(p.opt === 'extend' && level === 'easy');
        return A({ t: 'SHOT_CHOICE', action: chain ? 'chain' : 'end' }, p.attackerId, p.targetId, 'choice');
      }
      case 'EVASION': {
        const u = b.units.find(x => x.id === p.unitId);
        if (!u || level !== 'hard') return A({ t: 'EVASION_SKIP' }, null, null, 'choice');
        const occNoU = new Map(ctx.occ); occNoU.delete(u.r * 10 + u.c);
        const base = evalState(ctx, u, u.r, u.c, u.hullDir, occNoU, false).s;
        let best = null;
        for (const st of reachStates(ctx.occ, u, 2)) {
          const ev = evalState(ctx, u, st.r, st.c, st.dir, occNoU, false);
          if (!best || ev.s > best.s) best = { st, s: ev.s };
        }
        if (best && best.s - base > 0.3) return A({ t: 'EVASION_MOVE', path: best.st.path }, u.id, null, 'act');
        return A({ t: 'EVASION_SKIP' }, null, null, 'choice');
      }
      case 'EVASION_ROTATE': {
        const u = b.units.find(x => x.id === p.unitId);
        if (!u || level !== 'hard') return A({ t: 'EVASION_ROTATE_SKIP' }, null, null, 'choice');
        const occNoU = new Map(ctx.occ); occNoU.delete(u.r * 10 + u.c);
        const base = evalState(ctx, u, u.r, u.c, u.hullDir, occNoU, false).s;
        let best = null;
        for (const d of DIRS) { if (d === u.hullDir) continue; const s = evalState(ctx, u, u.r, u.c, d, occNoU, false).s; if (!best || s > best.s) best = { d, s }; }
        if (best && best.s - base > 0.25) return A({ t: 'UNIT_ROTATE', unitId: u.id, dir: best.d }, u.id, null, 'act');
        return A({ t: 'EVASION_ROTATE_SKIP' }, null, null, 'choice');
      }
    }
    return A({ t: 'END_TURN' });
  }

  /* ---------- 일반 행동 ---------- */
  function decideEasy(ctx) {
    const { mem } = ctx;
    const atk = attackOptions(ctx);
    if (atk.length && Math.random() < 0.75) { const o = pick(atk); return A({ t: 'ATTACK', attackerId: o.u.id, targetId: o.t.id }, o.u.id, o.t.id); }
    if (mem.moveCount < ctx.P.maxMoves && Math.random() < 0.6) {
      const movers = ctx.me.filter(u => !mem.noMove[u.id] && !(mem.perUnit[u.id] >= 1) && E.canMove(ctx.b, u) && (!u.isCommander || Math.random() < 0.25));
      if (movers.length) {
        const u = pick(movers);
        const occNoU = new Map(ctx.occ); occNoU.delete(u.r * 10 + u.c);
        const sts = reachStates(ctx.occ, u, u.mov);
        if (sts.length) {
          const cur = nearestFoeDist(ctx, u.r, u.c);
          const closer = sts.filter(s => nearestFoeDist(ctx, s.r, s.c) < cur);
          const st = (closer.length && Math.random() < 0.6) ? pick(closer) : pick(sts);
          return A({ t: 'UNIT_MOVE', unitId: u.id, path: st.path }, u.id);
        }
      }
    }
    return A({ t: 'END_TURN' });
  }

  function decideSmart(ctx) {
    const { mem, P } = ctx;
    const atk = attackOptions(ctx);
    atk.sort((x, y) => y.score - x.score);
    const a0 = atk.length ? atk[0] : null;
    const mv = bestMove(ctx);
    if (a0) {
      // 먼저 자리를 옮겨 쏘는 편이 확실히 더 좋은 경우 (어려움만)
      if (ctx.level === 'hard' && mv && mv.delta > 0.8 && mv.off >= a0.score + 1.0) { mem.lastDelta = mv.delta; return moveMsg(mv); }
      return A({ t: 'ATTACK', attackerId: a0.u.id, targetId: a0.t.id }, a0.u.id, a0.t.id);
    }
    if (mv && mv.delta > P.thr) { mem.lastDelta = mv.delta; return moveMsg(mv); }
    return A({ t: 'END_TURN' });
  }

  /* ---------- 진입점 ---------- */
  function decide(b, seat, level, mem) {
    if (!b || b.gameOver) return null;
    if (b.currentPlayer !== seat) return null;
    if (b.pending && b.pending.seat !== seat) return null;
    if (!PARAM[level]) level = 'normal';
    const key = b.turn + ':' + seat + ':' + b.playerTurnCount[seat];
    if (mem.key !== key) { mem.key = key; mem.moveCount = 0; mem.perUnit = {}; mem.noMove = {}; mem.total = 0; mem.fails = 0; mem.lastDelta = 0; }
    if (mem.fails >= 3 || mem.total >= 45) return b.pending ? safeDefault(b, seat) : A({ t: 'END_TURN' });
    const ctx = makeCtx(b, seat, level, mem);
    let out;
    if (b.pending) out = handlePending(ctx);
    else if (b.abilityPhase) out = chooseAbility(ctx);
    else out = level === 'easy' ? decideEasy(ctx) : decideSmart(ctx);
    // 기록
    const m = out.msg;
    mem.total++;
    if (m.t === 'UNIT_MOVE' || m.t === 'UNIT_ROTATE') { mem.moveCount++; mem.perUnit[m.unitId] = (mem.perUnit[m.unitId] || 0) + 1; }
    return out;
  }

  /* 판정 대기 중 엔진이 거절했을 때 쓰는 가장 안전한 기본 응답 */
  function safeDefault(b, seat) {
    const p = b.pending;
    if (!p) return A({ t: 'END_TURN' });
    switch (p.kind) {
      case 'SOV_CHOICE': return A({ t: 'MOVE_CHOICE', pay: false }, null, null, 'choice');
      case 'SHOT_CHOICE': return A({ t: 'SHOT_CHOICE', action: 'end' }, null, null, 'choice');
      case 'EVASION': return A({ t: 'EVASION_SKIP' }, null, null, 'choice');
      case 'EVASION_ROTATE': return A({ t: 'EVASION_ROTATE_SKIP' }, null, null, 'choice');
      default: return A({ t: 'DICE_ROLL_REQ' }, null, null, 'dice');
    }
  }

  return { decide, safeDefault, buildThreat, PARAM };
})(LocalEngine);
/* ===== ARMOR_AI_END ===== */
