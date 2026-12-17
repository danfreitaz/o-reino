export { Lobby } from './lobby';
export { Room } from './room';

export interface Env {
  ASSETS: Fetcher;
  LOBBY: DurableObjectNamespace;
  ROOM: DurableObjectNamespace;
}

const lobby = (env: Env) => env.LOBBY.get(env.LOBBY.idFromName('saguao'));
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const ip = req.headers.get('cf-connecting-ip') || 'local';
    const path = url.pathname;

    if (path === '/ws/lobby') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket esperado', { status: 426 });
      return lobby(env).fetch(req);
    }

    if (path === '/api/rooms' && req.method === 'POST') {
      const r = await lobby(env).fetch('https://l/create', { method: 'POST', headers: { 'x-ip': ip } });
      const b = await r.json<{ code?: string; roomId?: string; error?: string }>();
      if (!r.ok || !b.code || !b.roomId) return json({ error: b.error || 'Falha ao criar o salão.' }, r.status || 500);
      const room = env.ROOM.get(env.ROOM.idFromName(b.roomId));
      await room.fetch('https://r/init', { method: 'POST', body: JSON.stringify({ code: b.code, roomId: b.roomId }) });
      return json({ code: b.code });
    }

    const check = path.match(/^\/api\/rooms\/(\d{4})$/);
    if (check) {
      const r = await lobby(env).fetch(`https://l/resolve?code=${check[1]}`, { headers: { 'x-ip': ip } });
      const b = await r.json<{ roomId?: string; error?: string }>();
      if (!b.roomId) return json({ error: b.error }, r.status);
      const room = env.ROOM.get(env.ROOM.idFromName(b.roomId));
      const s = await room.fetch('https://r/peek');
      return json(await s.json());
    }

    const ws = path.match(/^\/ws\/room\/(\d{4})$/);
    if (ws) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket esperado', { status: 426 });
      const r = await lobby(env).fetch(`https://l/resolve?code=${ws[1]}`, { headers: { 'x-ip': ip } });
      const b = await r.json<{ roomId?: string; error?: string }>();
      if (!b.roomId) {
        // Responde pelo próprio WebSocket, para o cliente mostrar o motivo
        const pair = new WebSocketPair();
        pair[1].accept();
        pair[1].send(JSON.stringify({ t: 'fatal', code: r.status === 429 ? 'limite' : 'inexistente', msg: b.error }));
        pair[1].close(4000, 'fim');
        return new Response(null, { status: 101, webSocket: pair[0] });
      }
      return env.ROOM.get(env.ROOM.idFromName(b.roomId)).fetch(req);
    }

    if (path.startsWith('/api/') || path.startsWith('/ws/')) return json({ error: 'Rota inexistente.' }, 404);
    return env.ASSETS.fetch(req);
  },
};
