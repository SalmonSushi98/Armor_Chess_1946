/* 방 서버 통합 테스트: 두 클라이언트가 방 생성 → 입장 → 편성 → 준비 → 전투 시작까지 진행한다.
   사용: 서버 실행 후  BASE=http://127.0.0.1:8787 node tools/bot_client.js */
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const WS = BASE.replace(/^http/, 'ws');
const V = 2;
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ✔ ' : '  ✘ ') + msg); if (!c) fails++; };
const tok = () => Array.from({ length: 24 }, () => 'abcdef0123456789'[Math.floor(Math.random() * 16)]).join('');

function client(code, token, rulesVersion = V) {
  const ws = new WebSocket(`${WS}/ws/${code}`);
  const inbox = [], waiters = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data); inbox.push(m);
    for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].pred(m)) { waiters[i].res(m); waiters.splice(i, 1); const k = inbox.indexOf(m); if (k >= 0) inbox.splice(k, 1); break; }
  };
  const opened = new Promise(r => { ws.onopen = r; });
  const closed = new Promise(r => { ws.onclose = r; });
  const wait = (t, ms = 3000) => new Promise((res, rej) => {
    const pred = (m) => m.t === t;
    const hit = inbox.find(pred); if (hit) { inbox.splice(inbox.indexOf(hit), 1); return res(hit); }
    waiters.push({ pred, res });
    setTimeout(() => rej(new Error('timeout waiting ' + t)), ms);
  });
  return { ws, token, inbox, closed, wait,
    send: async (o) => { await opened; ws.send(JSON.stringify(o)); },
    join: async () => { await opened; ws.send(JSON.stringify({ t: 'JOIN', token, rulesVersion })); } };
}

const rowsFor = (seat) => (seat === 1 ? [8, 9] : [0, 1]);
const deFormation = (seat) => {
  const [r0, r1] = rowsFor(seat);
  return { nation: '독일', commanderIndex: 0, units: [
    { tankId: 'ger_tiger1', r: r0, c: 4 }, { tankId: 'ger_tiger1', r: r0, c: 5 },
    { tankId: 'ger_pantherD', r: r0, c: 3 }, { tankId: 'ger_pantherD', r: r0, c: 6 },
    { tankId: 'ger_jpanther', r: r1, c: 4 }, { tankId: 'ger_pz2', r: r1, c: 5 } ] };
};

(async () => {
  console.log('0) 출처(Origin) 제한');
  const bad = await fetch(`${BASE}/api/rooms`, { method: 'POST', headers: { Origin: 'https://evil.example' }, body: JSON.stringify({ token: tok() }) });
  ok(bad.status === 403, '허용되지 않은 출처의 방 생성 → 403');
  const pre = await fetch(`${BASE}/api/rooms`, { method: 'OPTIONS', headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': 'POST' } });
  ok(pre.status === 204 && pre.headers.get('access-control-allow-origin') === 'http://localhost:3000', 'CORS 사전 확인 통과(localhost)');

  console.log('1) 방 생성 / 입장');
  const hostTok = tok(), guestTok = tok();
  const res = await fetch(`${BASE}/api/rooms`, { method: 'POST', body: JSON.stringify({ token: hostTok }) });
  const { code } = await res.json();
  ok(/^\d{6}$/.test(code), `방 코드가 숫자 6자리: ${code}`);

  const host = client(code, hostTok); await host.join();
  const j1 = await host.wait('JOINED'); ok(j1.seat === 1, '방장은 1P');
  const guest = client(code, guestTok); await guest.join();
  const j2 = await guest.wait('JOINED'); ok(j2.seat === 2, '두 번째 입장자는 2P');
  await host.wait('OPPONENT_JOINED'); ok(true, '방장에게 상대 입장 알림');
  ok(j2.room.status === 'FORMATION', '두 명이 모이면 편성 단계');

  console.log('2) 입장 거부');
  const third = client(code, tok()); await third.join();
  ok((await third.wait('ERROR')).code === 'ROOM_NOT_FOUND', '3번째 입장 → ROOM_NOT_FOUND(가득 참을 알리지 않음)');
  const ghost = client('000000', tok()); await ghost.join();
  ok((await ghost.wait('ERROR')).code === 'ROOM_NOT_FOUND', '없는 방 → ROOM_NOT_FOUND');
  const oldVer = client(code, tok(), 0); await oldVer.join();
  ok((await oldVer.wait('ERROR')).code === 'VERSION_MISMATCH', '규칙 버전 불일치 → VERSION_MISMATCH');

  console.log('3) 편성 검증');
  const badF = deFormation(1); badF.units[0].r = 0;
  await host.send({ t: 'SET_FORMATION', formation: badF });
  ok((await host.wait('ERROR')).code === 'BAD_FORMATION', '상대 진영 칸에 배치 → 거절');
  const over = deFormation(1); over.units.push({ tankId: 'ger_tiger1', r: 9, c: 0 });
  await host.send({ t: 'SET_FORMATION', formation: over });
  ok((await host.wait('ERROR')).code === 'BAD_FORMATION', '병과 한도 초과(티거 3대) → 거절');
  const mixed = deFormation(1); mixed.units[0].tankId = 'usa_pershing';
  await host.send({ t: 'SET_FORMATION', formation: mixed });
  ok((await host.wait('ERROR')).code === 'BAD_FORMATION', '다른 국가 전차 섞기 → 거절');
  await host.send({ t: 'READY', ready: true });
  ok((await host.wait('ERROR')).code === 'BAD_FORMATION', '편성 없이 준비 → 거절');

  console.log('4) 준비 → 전투 시작(편성 동시 공개)');
  await host.send({ t: 'SET_FORMATION', formation: deFormation(1) });
  await guest.send({ t: 'SET_FORMATION', formation: deFormation(2) });
  const upd = await guest.wait('ROOM_UPDATE');
  ok(!JSON.stringify(upd).includes('ger_tiger1') || upd.room.myFormation !== undefined, '편성 저장 알림');
  const peek = [...guest.inbox, ...host.inbox].some(m => m.room && m.room.units);
  ok(!peek, '전투 시작 전에는 유닛(상대 편성)이 공개되지 않음');
  await host.send({ t: 'READY', ready: true });
  await guest.send({ t: 'READY', ready: true });
  const s1 = await host.wait('MATCH_START'), s2 = await guest.wait('MATCH_START');
  ok(s1.units.length === 12 && s2.units.length === 12, '양쪽 6대씩 12대 생성');
  ok(s1.firstPlayer === 1, '1P 선공');
  ok(s1.units.filter(u => u.isCommander).length === 2, '지휘전차 각 1대');
  ok(s1.units.find(u => u.owner === 2).hullDir === 'S' && s1.units.find(u => u.owner === 1).hullDir === 'N', '차체 방향 1P=N, 2P=S');

  console.log('4b) 전투 행동 (이동·선회·턴 종료)');
  ok(s1.state.abilityPhase === 'GER_BUFF' && s1.state.currentPlayer === 1, 'MATCH_START에 초기 전투 상태 포함(독일 지휘관 능력 단계)');
  await guest.send({ t: 'UNIT_MOVE', unitId: 'u2_2', path: [{ r: 1, c: 3 }, { r: 2, c: 3 }] });
  ok((await guest.wait('ERROR')).code === 'NOT_YOUR_TURN', '상대 턴에 이동 → NOT_YOUR_TURN');
  await host.send({ t: 'UNIT_MOVE', unitId: 'u1_2', path: [{ r: 8, c: 3 }, { r: 7, c: 3 }] });
  ok((await host.wait('ERROR')).code === 'INVALID_PHASE', '능력 사용/건너뛰기 전 이동 → 거부');
  await host.send({ t: 'ABILITY_SKIP' });
  await host.wait('EVENTS'); await guest.wait('EVENTS');
  await host.send({ t: 'UNIT_MOVE', unitId: 'u1_2', path: [{ r: 8, c: 3 }, { r: 7, c: 3 }] });
  const ev = await host.wait('EVENTS'); const evG = await guest.wait('EVENTS');
  ok(ev.events.some(e => e.k === 'move') && ev.state.remMove === 8, '이동 → 양쪽에 move 이벤트, 기동 12→8');
  ok(evG.state.units.find(u => u.id === 'u1_2').r === 7 && evG.seq === ev.seq, '상대 화면 상태에도 반영(같은 seq)');
  await host.send({ t: 'UNIT_MOVE', unitId: 'u1_2', path: [{ r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }, { r: 7, c: 6 }] });
  ok((await host.wait('ERROR')).code === 'ILLEGAL_ACTION', '기동 거리 초과 → ILLEGAL_ACTION');
  await host.send({ t: 'UNIT_ROTATE', unitId: 'u1_2', dir: 'E' });
  const rot = await host.wait('EVENTS'); await guest.wait('EVENTS');
  ok(rot.events.some(e => e.k === 'rotate' && e.to === 'E') && rot.state.remMove === 7, '선회 이벤트, 기동 -1');
  await host.send({ t: 'END_TURN' });
  const et = await host.wait('EVENTS'); await guest.wait('EVENTS');
  ok(et.state.currentPlayer === 2 && et.state.remMove === 12, '턴 종료 → 2P 턴');

  console.log('5) 재접속 / 기권');
  guest.ws.close(); await host.wait('OPPONENT_DISCONNECTED'); ok(true, '상대 끊김 알림(유예 시작)');
  const guest2 = client(code, guestTok); await guest2.join();
  const j3 = await guest2.wait('JOINED');
  ok(j3.seat === 2 && j3.room.status === 'BATTLE' && j3.room.units.length === 12, '같은 토큰으로 재접속 → 2P 복귀 + 전투 상태 수신');
  await host.wait('OPPONENT_RECONNECTED'); ok(true, '상대 복귀 알림');
  await guest2.send({ t: 'FORFEIT' });
  const go = await host.wait('GAME_OVER');
  ok(go.result.winner === 1 && go.result.reason === 'forfeit', '기권 → 1P 승리');

  console.log('6) 전투 종료 → 재경기 / 퇴장 (25턴 판정으로 종료)');
  const hT = tok(), gT = tok();
  const code2 = (await (await fetch(`${BASE}/api/rooms`, { method: 'POST', body: JSON.stringify({ token: hT }) })).json()).code;
  const h2 = client(code2, hT); await h2.join(); await h2.wait('JOINED');
  const g2 = client(code2, gT); await g2.join(); await g2.wait('JOINED');
  await h2.send({ t: 'SET_FORMATION', formation: deFormation(1) });
  await g2.send({ t: 'SET_FORMATION', formation: deFormation(2) });
  await h2.send({ t: 'READY', ready: true }); await g2.send({ t: 'READY', ready: true });
  const m1 = await h2.wait('MATCH_START'); await g2.wait('MATCH_START');
  ok(!m1.rematch && m1.state.stats && Object.keys(m1.state.stats).length === 12, '전투 상태에 전차별 통계(12대) 포함');
  await h2.send({ t: 'ATTACK', attackerId: 'u1_0', targetId: 'u2_0' });
  ok((await h2.wait('ERROR')).code === 'INVALID_PHASE', '지휘관 능력 단계 중 사격 → 거부');
  await h2.send({ t: 'ABILITY_SKIP' });
  await h2.send({ t: 'ATTACK', attackerId: 'u1_0', targetId: 'u2_0' });
  ok((await h2.wait('ERROR')).code === 'ILLEGAL_ACTION', '사선 밖 대상 사격 → ILLEGAL_ACTION');
  for (let i = 0; i < 50; i++) {
    await (i % 2 === 0 ? h2 : g2).send({ t: 'END_TURN' });
    await new Promise(r => setTimeout(r, 70));
  }
  const over1 = await h2.wait('GAME_OVER', 5000), over2 = await g2.wait('GAME_OVER', 5000);
  ok(over1.result.title && over1.state && over1.state.stats && over2.result.plain === over1.result.plain, '25턴 종료 → 양쪽에 GAME_OVER(결과+최종 상태·통계)');

  await h2.send({ t: 'REMATCH_REQUEST' });
  const ru = await g2.wait('REMATCH_UPDATE');
  ok(ru.rematch[1] === true && ru.rematch[2] === false, '1P 재경기 요청 → 상대에게 알림');
  await g2.send({ t: 'REMATCH_REQUEST' });
  const rm1 = await h2.wait('MATCH_START'), rm2 = await g2.wait('MATCH_START');
  ok(rm1.rematch === true && rm2.rematch === true && rm1.state.turn === 1 && rm1.state.currentPlayer === 1, '양쪽 요청 → 같은 편성으로 재경기 시작(TURN 1, 1P 선공)');
  ok(rm1.units.length === 12 && rm1.seq > m1.seq && rm1.state.units.every(u => u.hp === u.maxHp), '유닛 초기화, seq 증가');
  await h2.send({ t: 'REMATCH_REQUEST' });
  ok((await h2.wait('ERROR')).code === 'INVALID_PHASE', '전투 중 재경기 요청 → 거부');

  await h2.send({ t: 'FORFEIT' });
  await g2.wait('GAME_OVER');
  await g2.send({ t: 'REMATCH_REQUEST' });
  const er = await g2.wait('ERROR');
  ok(er.code === 'ILLEGAL_ACTION' && /나가/.test(er.message), '기권한 쪽은 방을 떠난 것으로 보고 재경기 불가');
  await g2.send({ t: 'LEAVE' });
  await g2.closed;
  ok(true, '남은 쪽이 나가면 방 종료');

  console.log(fails ? `\n실패 ${fails}건` : '\n모두 통과');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('테스트 오류:', e); process.exit(1); });
