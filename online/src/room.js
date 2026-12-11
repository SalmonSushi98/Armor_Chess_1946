/* Room Durable Object: 방 하나의 좌석·편성·준비·재접속·전투 진행·재경기를 관리한다. */
import { DurableObject } from 'cloudflare:workers';
import { RULES_VERSION, validateFormation, createUnits } from './rules.js';
import { createBattle, beginBattle, applyAction } from './battle.js';

// 서버 난수: 0..n-1 정수 (주사위 결과는 항상 서버가 정한다)
const rng = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const ACTIONS = new Set(['UNIT_MOVE', 'UNIT_ROTATE', 'END_TURN', 'ABILITY_USE', 'ABILITY_SKIP', 'DICE_ROLL_REQ', 'MOVE_CHOICE',
  'ATTACK', 'SHOT_CHOICE', 'EVASION_MOVE', 'EVASION_SKIP', 'EVASION_ROTATE_SKIP']);

const GRACE_MS = 120_000;            // 끊김 유예 시간
const IDLE_TTL_MS = 30 * 60_000;     // 대기·편성 중 방치 시 만료
const BATTLE_TTL_MS = 3 * 60 * 60_000;
const END_TTL_MS = 10 * 60_000;      // 전투 종료 후 보관
const MAX_MSG_BYTES = 20_000;

const other = (s) => (s === 1 ? 2 : 1);

export class Room extends DurableObject {
  /* ---------- 저장/불러오기 ---------- */
  async load() { return (await this.ctx.storage.get('room')) || null; }
  async save(room) { await this.ctx.storage.put('room', room); }

  ttlFor(room) {
    if (room.status === 'BATTLE') return BATTLE_TTL_MS;
    if (room.status === 'RESULT') return END_TTL_MS;
    return IDLE_TTL_MS;
  }

  async scheduleAlarm(room) {
    let next = room.expiresAt;
    for (const s of [1, 2]) {
      const seat = room.seats[s];
      if (seat && !seat.left && !seat.connected && seat.disconnectedAt) next = Math.min(next, seat.disconnectedAt + GRACE_MS);
    }
    await this.ctx.storage.setAlarm(next);
  }

  /* ---------- 전송 ---------- */
  socketsOf(seat) {
    return this.ctx.getWebSockets().filter(ws => {
      const a = ws.deserializeAttachment();
      return a && a.seat === seat;
    });
  }
  sendTo(seat, obj) {
    const msg = JSON.stringify(obj);
    for (const ws of this.socketsOf(seat)) { try { ws.send(msg); } catch { /* ignore */ } }
  }
  broadcast(obj) { this.sendTo(1, obj); this.sendTo(2, obj); }

  /** 본인에게 보이는 방 상태 (상대 편성은 전투 시작 전까지 비공개) */
  publicState(room, seat) {
    const seats = {};
    for (const s of [1, 2]) {
      const x = room.seats[s];
      seats[s] = x ? { occupied: true, connected: x.connected, ready: x.ready, hasFormation: !!x.formation, left: !!x.left } : { occupied: false };
    }
    return {
      code: room.code, status: room.status, rulesVersion: RULES_VERSION, seats,
      myFormation: room.seats[seat] ? room.seats[seat].formation : null,
      units: room.status === 'BATTLE' || room.status === 'RESULT' ? room.units : undefined,
      battle: room.status === 'BATTLE' || room.status === 'RESULT' ? room.battle : undefined,
      seq: room.seq || 0,
      rematch: room.rematch || { 1: false, 2: false },
      result: room.result || null
    };
  }

  /* ---------- 접속 ---------- */
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/create') {
      if (await this.load()) return new Response('exists', { status: 409 });
      const { code, token } = await request.json();
      const room = {
        code, status: 'LOBBY', expiresAt: Date.now() + IDLE_TTL_MS, units: null, result: null,
        // 방장(1P)은 방 생성 시점의 토큰으로 미리 좌석 확보 → 누가 먼저 접속해도 방장이 1P
        seats: { 1: { token, connected: false, disconnectedAt: Date.now(), ready: false, formation: null }, 2: null }
      };
      await this.save(room);
      await this.scheduleAlarm(room);
      return new Response('ok');
    }

    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ seat: 0 });
    const room = await this.load();
    if (!room || room.status === 'CLOSED') {
      pair[1].send(JSON.stringify({ t: 'ERROR', code: 'ROOM_NOT_FOUND' }));
      pair[1].close(1000, 'not found');
    }
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  /* ---------- 메시지 ---------- */
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG_BYTES) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;

    const att = ws.deserializeAttachment() || { seat: 0 };
    // 간이 속도 제한: 1초 20개 초과 시 무시
    const now = Date.now();
    const win = att.win && now - att.win < 1000 ? att.win : now;
    const cnt = win === att.win ? (att.cnt || 0) + 1 : 1;
    if (cnt > 20) { ws.send(JSON.stringify({ t: 'ERROR', code: 'RATE_LIMITED' })); return; }
    ws.serializeAttachment({ ...att, win, cnt });

    const room = await this.load();
    if (!room || room.status === 'CLOSED') {
      ws.send(JSON.stringify({ t: 'ERROR', code: 'ROOM_NOT_FOUND' })); ws.close(1000, 'not found'); return;
    }

    if (m.t === 'JOIN') return this.onJoin(ws, room, m);
    if (!att.seat) return;   // JOIN 전에는 아무것도 못 함
    const seat = att.seat;

    switch (m.t) {
      case 'SET_FORMATION': return this.onSetFormation(room, seat, m);
      case 'READY': return this.onReady(room, seat, m);
      case 'LEAVE': return this.onLeave(room, seat);
      case 'FORFEIT': return this.onForfeit(room, seat, 'forfeit');
      case 'REMATCH_REQUEST': return this.onRematch(room, seat);
      default:
        if (ACTIONS.has(m.t)) return this.onAction(room, seat, m);
        ws.send(JSON.stringify({ t: 'ERROR', code: 'INVALID_PHASE' }));
    }
  }

  async onJoin(ws, room, m) {
    const err = (code) => { ws.send(JSON.stringify({ t: 'ERROR', code })); ws.close(1000, code); };
    if (m.rulesVersion !== RULES_VERSION) return err('VERSION_MISMATCH');
    if (typeof m.token !== 'string' || m.token.length < 16 || m.token.length > 64) return err('ROOM_NOT_FOUND');

    let seat = [1, 2].find(s => room.seats[s] && room.seats[s].token === m.token) || 0;
    if (seat && room.seats[seat].left) return err('ROOM_NOT_FOUND');   // 이미 방을 나간 좌석은 돌아올 수 없다
    let isNew = false;
    if (!seat) {
      // 새 참가자: 비어 있는 2P 자리에만 입장 (없는 방/가득 찬 방/만료 방은 모두 같은 오류)
      if (!room.seats[2] && (room.status === 'LOBBY' || room.status === 'FORMATION')) {
        seat = 2; isNew = true;
        room.seats[2] = { token: m.token, connected: false, disconnectedAt: Date.now(), ready: false, formation: null };
      } else return err('ROOM_NOT_FOUND');
    }

    // 같은 좌석의 이전 연결은 닫는다 (새로고침·다중 탭)
    for (const old of this.socketsOf(seat)) { if (old !== ws) { try { old.close(4000, 'replaced'); } catch { /* ignore */ } } }
    ws.serializeAttachment({ seat });

    const wasDisconnected = !room.seats[seat].connected && !isNew && room.seats[seat].disconnectedAt && room.seats[seat].everJoined;
    room.seats[seat].connected = true;
    room.seats[seat].disconnectedAt = null;
    room.seats[seat].everJoined = true;
    if (room.status === 'LOBBY' && room.seats[1] && room.seats[1].everJoined && room.seats[2] && room.seats[2].everJoined) {
      room.status = 'FORMATION';
    }
    room.expiresAt = Date.now() + this.ttlFor(room);
    await this.save(room);
    await this.scheduleAlarm(room);

    ws.send(JSON.stringify({ t: 'JOINED', seat, room: this.publicState(room, seat) }));
    if (isNew) this.sendTo(other(seat), { t: 'OPPONENT_JOINED' });
    else if (wasDisconnected) this.sendTo(other(seat), { t: 'OPPONENT_RECONNECTED' });
    this.broadcastRoomUpdate(room);
  }

  broadcastRoomUpdate(room) {
    for (const s of [1, 2]) this.sendTo(s, { t: 'ROOM_UPDATE', room: this.publicState(room, s) });
  }

  async onSetFormation(room, seat, m) {
    if (room.status !== 'FORMATION' || room.seats[seat].ready) return this.sendTo(seat, { t: 'ERROR', code: 'INVALID_PHASE' });
    const v = validateFormation(m.formation, seat);
    if (!v.ok) return this.sendTo(seat, { t: 'ERROR', code: 'BAD_FORMATION', message: v.reason });
    room.seats[seat].formation = v.formation;
    await this.save(room);
    this.broadcastRoomUpdate(room);
  }

  async onReady(room, seat, m) {
    if (room.status !== 'FORMATION') return this.sendTo(seat, { t: 'ERROR', code: 'INVALID_PHASE' });
    const want = !!m.ready;
    if (want && !room.seats[seat].formation) return this.sendTo(seat, { t: 'ERROR', code: 'BAD_FORMATION', message: '편성을 먼저 저장하세요' });
    room.seats[seat].ready = want;

    if (want && room.seats[other(seat)] && room.seats[other(seat)].ready) {
      // 양쪽 준비 완료 → 편성 동시 공개 + 전투 시작
      await this.startMatch(room, false);
      return;
    }
    await this.save(room);
    this.broadcastRoomUpdate(room);
  }

  /* 같은 편성으로 새 전투를 시작한다 (최초 시작·재경기 공용). 재경기면 seq를 이어서 증가시키고 MATCH_START에 rematch 표시 */
  async startMatch(room, rematch) {
    room.status = 'BATTLE';
    room.result = null;
    room.rematch = { 1: false, 2: false };
    room.units = createUnits({ 1: room.seats[1].formation, 2: room.seats[2].formation });
    room.battle = createBattle(room.units);
    const events = beginBattle(room.battle);
    room.seq = rematch ? (room.seq || 0) + 1 : 1;
    room.expiresAt = Date.now() + this.ttlFor(room);
    await this.save(room);
    await this.scheduleAlarm(room);
    this.broadcast({ t: 'MATCH_START', units: room.units, firstPlayer: 1, rulesVersion: RULES_VERSION, state: room.battle, events, seq: room.seq, rematch });
  }

  /* 재경기: 양쪽이 모두 요청해야 같은 편성으로 다시 시작한다 */
  async onRematch(room, seat) {
    if (room.status !== 'RESULT' || !room.battle) return this.sendTo(seat, { t: 'ERROR', code: 'INVALID_PHASE' });
    const o = other(seat);
    if (!room.seats[o] || room.seats[o].left || room.seats[seat].left) {
      return this.sendTo(seat, { t: 'ERROR', code: 'ILLEGAL_ACTION', message: '상대가 방을 나가 재경기를 할 수 없습니다.' });
    }
    room.rematch = room.rematch || { 1: false, 2: false };
    room.rematch[seat] = true;
    if (room.rematch[1] && room.rematch[2]) return this.startMatch(room, true);
    room.expiresAt = Date.now() + this.ttlFor(room);
    await this.save(room);
    await this.scheduleAlarm(room);
    this.broadcast({ t: 'REMATCH_UPDATE', rematch: room.rematch });
  }

  /* 결과 단계에서 좌석 하나가 방을 떠남: 둘 다 떠나면 방 삭제, 아니면 남은 쪽에 알리고 재경기를 막는다 */
  async leaveAfterResult(room, seat) {
    room.seats[seat].left = true;
    room.seats[seat].connected = false;
    room.rematch = { 1: false, 2: false };
    for (const ws of this.socketsOf(seat)) { try { ws.close(1000, 'left'); } catch { /* ignore */ } }
    const o = other(seat);
    if (!room.seats[o] || room.seats[o].left) return this.closeRoom(room, 'left');
    await this.save(room);
    await this.scheduleAlarm(room);
    this.sendTo(o, { t: 'OPPONENT_LEFT', afterResult: true });
    this.broadcast({ t: 'REMATCH_UPDATE', rematch: room.rematch });
    this.broadcastRoomUpdate(room);
  }

  async onLeave(room, seat) {
    if (room.status === 'BATTLE') return this.onForfeit(room, seat, 'leave');
    if (room.status === 'RESULT') return this.leaveAfterResult(room, seat);
    if (seat === 1) return this.closeRoom(room, 'host_left');
    room.seats[2] = null;
    room.status = 'LOBBY';
    room.seats[1].ready = false;
    await this.save(room);
    for (const ws of this.socketsOf(2)) { try { ws.close(1000, 'left'); } catch { /* ignore */ } }
    this.sendTo(1, { t: 'OPPONENT_LEFT' });
    this.broadcastRoomUpdate(room);
  }

  /* 전투 행동: 규칙 검증·주사위·상태 변경은 모두 서버(battle.js)가 처리하고 결과(이벤트+전체 상태)를 양쪽에 보낸다 */
  async onAction(room, seat, m) {
    if (room.status !== 'BATTLE' || !room.battle) return this.sendTo(seat, { t: 'ERROR', code: 'INVALID_PHASE' });
    const res = applyAction(room.battle, seat, m, rng);
    if (!res.ok) return this.sendTo(seat, { t: 'ERROR', code: res.code, message: res.message });
    room.seq = (room.seq || 0) + 1;
    room.expiresAt = Date.now() + this.ttlFor(room);
    const over = room.battle.gameOver;
    if (over) {
      room.status = 'RESULT';
      room.result = room.battle.result;
      room.expiresAt = Date.now() + END_TTL_MS;
    }
    await this.save(room);
    await this.scheduleAlarm(room);
    this.broadcast({ t: 'EVENTS', seq: room.seq, events: res.events, state: room.battle });
    if (over) this.broadcast({ t: 'GAME_OVER', result: room.result, state: room.battle });
  }

  async onForfeit(room, seat, reason) {
    if (room.status !== 'BATTLE') return;
    if (room.battle) { room.battle.gameOver = true; room.battle.pending = null; }
    room.status = 'RESULT';
    room.result = { winner: other(seat), reason };
    room.rematch = { 1: false, 2: false };
    if (reason === 'forfeit' || reason === 'leave') room.seats[seat].left = true;   // 기권·퇴장한 쪽은 방을 떠난 것으로 본다
    room.expiresAt = Date.now() + END_TTL_MS;
    await this.save(room);
    await this.scheduleAlarm(room);
    this.broadcast({ t: 'GAME_OVER', result: room.result, state: room.battle || undefined });
    this.broadcastRoomUpdate(room);
  }

  async closeRoom(room, reason) {
    room.status = 'CLOSED';
    this.broadcast({ t: 'ROOM_CLOSED', reason });
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(1000, 'closed'); } catch { /* ignore */ } }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();   // 방 데이터 삭제 → 같은 코드를 다시 쓸 수 있음
  }

  /* ---------- 연결 종료 / 알람 ---------- */
  async webSocketClose(ws) { await this.onDisconnect(ws); }
  async webSocketError(ws) { await this.onDisconnect(ws); }

  async onDisconnect(ws) {
    const att = ws.deserializeAttachment();
    if (!att || !att.seat) return;
    const room = await this.load();
    if (!room || room.status === 'CLOSED') return;
    // 같은 좌석의 다른 연결이 남아 있으면(교체된 경우) 끊김으로 보지 않는다
    if (this.socketsOf(att.seat).some(x => x !== ws)) return;
    const s = room.seats[att.seat];
    if (!s || !s.connected) return;
    s.connected = false;
    if (s.left) { await this.save(room); return; }   // 기권·퇴장으로 이미 떠난 좌석: 끊김 알림·유예 없음
    s.disconnectedAt = Date.now();
    await this.save(room);
    await this.scheduleAlarm(room);
    this.sendTo(other(att.seat), { t: 'OPPONENT_DISCONNECTED', graceMs: GRACE_MS });
    this.broadcastRoomUpdate(room);
  }

  async alarm() {
    const room = await this.load();
    if (!room || room.status === 'CLOSED') return;
    const now = Date.now();
    if (now >= room.expiresAt) return this.closeRoom(room, 'expired');

    for (const s of [1, 2]) {
      const seat = room.seats[s];
      if (!seat || seat.left || seat.connected || !seat.disconnectedAt || now < seat.disconnectedAt + GRACE_MS) continue;
      if (room.status === 'BATTLE') return this.onForfeit(room, s, 'disconnect');
      if (room.status === 'RESULT') return this.leaveAfterResult(room, s);
      if (s === 1) return this.closeRoom(room, 'host_left');
      room.seats[2] = null; room.status = 'LOBBY'; room.seats[1].ready = false;
      await this.save(room);
      this.sendTo(1, { t: 'OPPONENT_LEFT' });
      this.broadcastRoomUpdate(room);
    }
    await this.scheduleAlarm(room);
  }
}
