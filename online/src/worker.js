/* Worker: 방 생성 API + 웹소켓 연결을 방(Durable Object)으로 전달 + 정적 파일 */
import { Room } from './room.js';
export { Room };

// 입장/생성 시도 속도 제한 (Worker 인스턴스 단위의 간이 제한. 강한 제한은 Cloudflare 규칙으로 추가 가능)
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

function newCode() {
  const b = new Uint32Array(1);
  crypto.getRandomValues(b);
  return String(b[0] % 1000000).padStart(6, '0');   // 숫자 6자리 (앞자리 0 허용)
}

// 허용된 출처에서 온 요청인지 (Origin 헤더가 없는 비브라우저 클라이언트·로컬 테스트는 통과)
function originAllowed(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  const list = String(env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
  if (list.includes(origin)) return true;
  try {
    const h = new URL(origin).hostname;
    if (h === 'localhost' || h === '127.0.0.1') return true;                 // 로컬 개발
    if (h === new URL(request.url).hostname) return true;                     // 같은 주소에서 호스팅한 경우
  } catch { /* ignore */ }
  return false;
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  return origin ? { 'access-control-allow-origin': origin, 'vary': 'Origin' } : {};
}

const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...extra } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ip = request.headers.get('cf-connecting-ip') || 'local';

    // 브라우저의 사전 확인 요청(CORS preflight)
    if (url.pathname === '/api/rooms' && request.method === 'OPTIONS') {
      if (!originAllowed(request, env)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: {
        ...corsHeaders(request), 'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    }

    // 배포 확인용: 브라우저 주소창에 /api/health 를 열면 이 JSON이 보여야 최신 Worker가 동작 중이다
    if (url.pathname === '/api/health') {
      return json({ ok: true, version: 'v28.3', allowedOrigins: String(env.ALLOWED_ORIGINS || ''), hasRoomBinding: !!env.ROOM }, 200, corsHeaders(request));
    }

    // 방 만들기: POST /api/rooms { token }
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      if (!originAllowed(request, env)) return json({ error: 'FORBIDDEN_ORIGIN' }, 403);
      const cors = corsHeaders(request);
      if (limited('create:' + ip, 10, 60_000)) return json({ error: 'RATE_LIMITED' }, 429, cors);
      let body = null;
      try { body = await request.json(); } catch { /* ignore */ }
      const token = body && body.token;
      if (typeof token !== 'string' || token.length < 16 || token.length > 64) return json({ error: 'BAD_REQUEST' }, 400, cors);
      try {
        for (let i = 0; i < 8; i++) {
          const code = newCode();
          const stub = env.ROOM.get(env.ROOM.idFromName(code));
          const res = await stub.fetch('https://room/create', {
            method: 'POST', body: JSON.stringify({ code, token })
          });
          if (res.ok) return json({ code }, 200, cors);
        }
      } catch (e) {
        // 방 서버(Durable Object) 오류: 원인을 응답에 담아 클라이언트가 볼 수 있게 한다
        return json({ error: 'ROOM_ERROR', detail: String((e && e.message) || e).slice(0, 200) }, 500, cors);
      }
      return json({ error: 'UNAVAILABLE' }, 503, cors);
    }

    // 입장: GET /ws/123456 (웹소켓)
    const m = url.pathname.match(/^\/ws\/(\d{6})$/);
    if (m) {
      if (!originAllowed(request, env)) return new Response('forbidden', { status: 403 });
      if (limited('join:' + ip, 20, 60_000)) return new Response('rate limited', { status: 429 });
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(request);
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'NOT_FOUND', method: request.method, path: url.pathname }, 404, corsHeaders(request));
    }

    return env.ASSETS.fetch(request);
  }
};
