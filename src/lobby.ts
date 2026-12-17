import { DurableObject } from 'cloudflare:workers';
import type { Env } from './index';

export interface RoomInfo {
  code: string; name: string; host: string; filled: number; seats: number; status: 'aguardando' | 'em partida'; mode: string;
}
interface Entry { roomId: string; isPublic: boolean; info: RoomInfo | null; updatedAt: number }

const STALE_MS = 6 * 3600 * 1000;

// Saguão: reserva códigos de 4 números, mapeia código -> sala e mantém a lista pública ao vivo.
export class Lobby extends DurableObject<Env> {
  rooms = new Map<string, Entry>();
  hits = new Map<string, number[]>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<Record<string, Entry>>('rooms');
      if (saved) for (const [k, v] of Object.entries(saved)) this.rooms.set(k, v);
    });
  }

  private async save() { await this.ctx.storage.put('rooms', Object.fromEntries(this.rooms)); }

  // Limite simples por IP: no máximo `max` eventos em `win` ms
  private limited(key: string, max: number, win: number) {
    const now = Date.now();
    const arr = (this.hits.get(key) || []).filter((t) => now - t < win);
    if (arr.length >= max) { this.hits.set(key, arr); return true; }
    arr.push(now); this.hits.set(key, arr);
    if (this.hits.size > 5000) this.hits.clear();
    return false;
  }

  private publicList() {
    const now = Date.now();
    const out: RoomInfo[] = [];
    for (const [code, e] of this.rooms) {
      if (now - e.updatedAt > STALE_MS) { this.rooms.delete(code); continue; }
      if (e.isPublic && e.info) out.push(e.info);
    }
    return out.sort((a, b) => (a.status === b.status ? a.code.localeCompare(b.code) : a.status === 'aguardando' ? -1 : 1));
  }

  private broadcast() {
    const msg = JSON.stringify({ t: 'rooms', rooms: this.publicList() });
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(msg); } catch { /* fechado */ } }
  }

  private newCode() {
    for (let i = 0; i < 200; i++) {
      const c = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      if (!this.rooms.has(c)) return c;
    }
    return null;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (req.headers.get('Upgrade') === 'websocket') {
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].send(JSON.stringify({ t: 'rooms', rooms: this.publicList() }));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    const ip = req.headers.get('x-ip') || '?';
    const json = (o: unknown, status = 200) => Response.json(o, { status });

    if (url.pathname === '/create') {
      if (this.limited('c:' + ip, 6, 60_000)) return json({ error: 'Muitas salas criadas em pouco tempo. Aguarde um minuto.' }, 429);
      const code = this.newCode();
      if (!code) return json({ error: 'O reino está lotado de salões. Tente daqui a pouco.' }, 503);
      const roomId = crypto.randomUUID();
      this.rooms.set(code, { roomId, isPublic: true, info: null, updatedAt: Date.now() });
      await this.save();
      return json({ code, roomId });
    }
    if (url.pathname === '/resolve') {
      const code = url.searchParams.get('code') || '';
      if (this.limited('r:' + ip, 30, 60_000)) return json({ error: 'Muitas tentativas seguidas. Aguarde um minuto.' }, 429);
      const e = this.rooms.get(code);
      if (!e) return json({ error: 'Não existe salão com esse código.' }, 404);
      return json({ roomId: e.roomId });
    }
    if (url.pathname === '/update') {
      const b = await req.json<{ code: string; info: RoomInfo; isPublic: boolean }>();
      const e = this.rooms.get(b.code);
      if (!e) return json({ ok: false });
      const changed = JSON.stringify(e.info) !== JSON.stringify(b.info) || e.isPublic !== b.isPublic;
      e.info = b.info; e.isPublic = b.isPublic; e.updatedAt = Date.now();
      await this.save();
      if (changed) this.broadcast();
      return json({ ok: true });
    }
    if (url.pathname === '/remove') {
      const b = await req.json<{ code: string }>();
      const was = this.rooms.get(b.code);
      this.rooms.delete(b.code);
      await this.save();
      if (was?.isPublic) this.broadcast();
      return json({ ok: true });
    }
    if (url.pathname === '/recode') {
      const b = await req.json<{ code: string }>();
      const e = this.rooms.get(b.code);
      const code = this.newCode();
      if (!e || !code) return json({ error: 'Não foi possível gerar outro código.' }, 400);
      this.rooms.delete(b.code);
      this.rooms.set(code, { ...e, info: e.info ? { ...e.info, code } : null, updatedAt: Date.now() });
      await this.save();
      if (e.isPublic) this.broadcast();
      return json({ code });
    }
    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, msg: string | ArrayBuffer) {
    if (msg === 'ping') ws.send('pong');
  }
  async webSocketClose(ws: WebSocket) { try { ws.close(); } catch { /* ok */ } }
}
