import { DurableObject } from 'cloudflare:workers';
import type { Env } from './index';
// @ts-ignore módulos JS compartilhados com o navegador
import { newGame, applyAction, viewFor } from '../public/js/engine.js';
// @ts-ignore
import { decide, thinkTime, pickStyle, LEVELS } from '../public/js/bot.js';
// @ts-ignore
import { SETTINGS, PRESETS, defaults, presetValues, validSetting } from '../public/js/config.js';

type Kind = 'empty' | 'human' | 'bot';
interface Seat {
  kind: Kind; pid?: string; name?: string; ready?: boolean; connected?: boolean;
  lastSeen?: number; joinedAt?: number; level?: string; left?: boolean;
}
interface State {
  code: string; roomId: string; createdAt: number; isPublic: boolean; hostPid: string | null;
  seats: Seat[]; config: Record<string, any>; status: 'lobby' | 'playing' | 'over';
  game: any; seatOf: number[]; styles: string[]; kicked: string[];
  turnStart: number; deadline: number; botAt: number; lastActive: number; games: number;
}

const MAX_SEATS = 3;
const SUB_AFTER = 15_000;      // quem caiu: o conselheiro joga por ele após 15 s na vez dele
const SEAT_GRACE = 60_000;     // na sala de espera, a vaga de quem caiu fica guardada por 60 s
const HOST_GRACE = 20_000;     // anfitrião ausente por 20 s passa a coroa adiante
const EMPTY_CLOSE = 90_000;    // salão sem ninguém conectado fecha após 90 s
const BOT_NAMES = ['Sir Aldo', 'Dama Brites', 'Frei Anselmo', 'Mestre Gonçalo', 'Dona Urraca', 'Conde Vasco', 'Irmã Leonor', 'Barão Tristão'];

const clean = (s: unknown, n = 18) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

export class Room extends DurableObject<Env> {
  s: State | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get<State>('s')) || null; });
  }

  private async save() { if (this.s) await this.ctx.storage.put('s', this.s); }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/init') {
      const b = await req.json<{ code: string; roomId: string }>();
      if (!this.s) {
        this.s = {
          code: b.code, roomId: b.roomId, createdAt: Date.now(), isPublic: true, hostPid: null,
          seats: Array.from({ length: MAX_SEATS }, () => ({ kind: 'empty' as Kind })), config: defaults(), status: 'lobby',
          game: null, seatOf: [], styles: [], kicked: [], turnStart: 0, deadline: 0, botAt: 0, lastActive: Date.now(), games: 0,
        };
        await this.save();
        await this.reschedule();
      }
      return Response.json({ ok: true });
    }
    if (url.pathname === '/peek') {
      const s = this.s;
      if (!s) return Response.json({ error: 'Não existe salão com esse código.' }, { status: 404 });
      const filled = s.seats.slice(0, s.config.seats).filter((x) => x.kind !== 'empty').length;
      return Response.json({ ok: true, status: s.status, full: filled >= s.config.seats });
    }
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket esperado', { status: 426 });

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    const pid = clean(url.searchParams.get('pid'), 40);
    const name = clean(url.searchParams.get('name')) || 'Viajante';
    const fail = (code: string, msg: string) => {
      server.accept();
      server.send(JSON.stringify({ t: 'fatal', code, msg }));
      server.close(4000, 'fim');
      return new Response(null, { status: 101, webSocket: client });
    };
    const s = this.s;
    if (!s) return fail('inexistente', 'Esse salão já foi fechado.');
    if (!pid || pid.length < 8) return fail('erro', 'Identificador inválido.');
    if (s.kicked.includes(pid)) return fail('removido', 'O anfitrião retirou você deste salão.');

    let idx = s.seats.findIndex((x) => x.kind === 'human' && x.pid === pid);
    if (idx < 0) {
      if (s.status !== 'lobby') return fail('andamento', 'A partida deste salão já começou. Espere a próxima ou procure outro salão.');
      idx = s.seats.findIndex((x, i) => i < s.config.seats && x.kind === 'empty');
      if (idx < 0) return fail('cheia', 'Todas as cadeiras deste salão estão ocupadas.');
      s.seats[idx] = { kind: 'human', pid, name, ready: false, connected: true, joinedAt: Date.now(), lastSeen: Date.now() };
    } else {
      const seat = s.seats[idx];
      // Fecha conexão antiga do mesmo jogador (outra aba)
      for (const ws of this.ctx.getWebSockets(pid)) { try { ws.send(JSON.stringify({ t: 'fatal', code: 'duplicado', msg: 'Você abriu este salão em outra aba.' })); ws.close(4001, 'dup'); } catch { /* ok */ } }
      seat.connected = true; seat.left = false; seat.lastSeen = Date.now();
      if (s.status === 'lobby') seat.name = name;
    }
    if (!s.hostPid || !this.humanSeat(s.hostPid)) s.hostPid = pid;
    s.lastActive = Date.now();
    this.ctx.acceptWebSocket(server, [pid]);
    server.serializeAttachment({ pid });
    await this.commit();
    return new Response(null, { status: 101, webSocket: client });
  }

  private humanSeat(pid: string | null) { return this.s!.seats.find((x) => x.kind === 'human' && x.pid === pid); }

  // ---------- Mensagens ----------
  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const s = this.s; if (!s) return;
    if (raw === 'ping') { ws.send('pong'); return; }
    if (typeof raw !== 'string' || raw.length > 2000) return;
    let m: any; try { m = JSON.parse(raw); } catch { return; }
    const { pid } = ws.deserializeAttachment() as { pid: string };
    const seatIdx = s.seats.findIndex((x) => x.kind === 'human' && x.pid === pid);
    if (seatIdx < 0) return;
    const seat = s.seats[seatIdx];
    seat.lastSeen = Date.now(); seat.connected = true;
    s.lastActive = Date.now();
    const isHost = s.hostPid === pid;
    const err = (msg: string) => ws.send(JSON.stringify({ t: 'error', msg }));
    const lobbyOnly = () => { if (s.status !== 'lobby') { err('Isso só pode ser feito antes da partida.'); return false; } return true; };
    const hostOnly = () => { if (!isHost) { err('Só o anfitrião pode fazer isso.'); return false; } return true; };

    switch (m.t) {
      case 'ready':
        if (!lobbyOnly()) return;
        seat.ready = !!m.v; break;
      case 'config': {
        if (!lobbyOnly() || !hostOnly()) return;
        if (!validSetting(m.key, m.value)) return err('Valor inválido.');
        if (m.key === 'seats' && m.value < MAX_SEATS) {
          const extra = s.seats.slice(m.value);
          if (extra.some((x) => x.kind === 'human')) return err('Há alguém sentado na terceira cadeira. Retire essa pessoa antes de reduzir a mesa.');
          for (let i = m.value; i < MAX_SEATS; i++) s.seats[i] = { kind: 'empty' };
        }
        s.config[m.key] = m.value; this.unready(); break;
      }
      case 'preset': {
        if (!lobbyOnly() || !hostOnly()) return;
        if (!PRESETS[m.key] && m.key !== 'padrao') return err('Predefinição desconhecida.');
        const vals = m.key === 'padrao' ? defaults() : presetValues(m.key);
        vals.seats = s.config.seats; // não mexe nas cadeiras
        s.config = vals; this.unready(); break;
      }
      case 'addBot': {
        if (!lobbyOnly() || !hostOnly()) return;
        const i = Number(m.seat);
        if (!(i >= 0 && i < s.config.seats) || s.seats[i].kind !== 'empty') return err('Essa cadeira não está livre.');
        const used = new Set(s.seats.map((x) => x.name));
        const nm = BOT_NAMES.find((n) => !used.has(n)) || 'Conselheiro';
        s.seats[i] = { kind: 'bot', name: nm, level: LEVELS[m.level] ? m.level : 'normal', ready: true };
        break;
      }
      case 'botLevel': {
        if (!lobbyOnly() || !hostOnly()) return;
        const b = s.seats[Number(m.seat)];
        if (!b || b.kind !== 'bot' || !LEVELS[m.level]) return err('Bot inválido.');
        b.level = m.level; break;
      }
      case 'removeSeat': {
        if (!lobbyOnly() || !hostOnly()) return;
        const i = Number(m.seat); const t = s.seats[i];
        if (!t) return;
        if (t.kind === 'human') {
          if (t.pid === pid) return err('Você não pode retirar a si mesmo. Use "Deixar o salão".');
          s.kicked.push(t.pid!);
          for (const w of this.ctx.getWebSockets(t.pid!)) { try { w.send(JSON.stringify({ t: 'fatal', code: 'removido', msg: 'O anfitrião retirou você deste salão.' })); w.close(4002, 'removido'); } catch { /* ok */ } }
        }
        s.seats[i] = { kind: 'empty' }; break;
      }
      case 'privacy':
        if (!hostOnly()) return;
        s.isPublic = !!m.v; break;
      case 'recode': {
        if (!hostOnly()) return;
        const r = await this.lobby().fetch('https://l/recode', { method: 'POST', body: JSON.stringify({ code: s.code }) });
        const b = await r.json<{ code?: string; error?: string }>();
        if (!b.code) return err(b.error || 'Falha ao trocar o código.');
        s.code = b.code; break;
      }
      case 'start': {
        if (!lobbyOnly() || !hostOnly()) return;
        const occ = s.seats.slice(0, s.config.seats).filter((x) => x.kind !== 'empty');
        if (occ.length < 2) return err('São precisos ao menos dois poderes à mesa. Chame alguém ou sente um bot.');
        const notReady = occ.filter((x) => x.kind === 'human' && x.pid !== pid && !x.ready);
        if (notReady.length) return err(`Aguardando: ${notReady.map((x) => x.name).join(', ')}.`);
        this.startGame(); break;
      }
      case 'move': {
        if (s.status !== 'playing') return err('Não há partida em andamento.');
        const pi = s.seatOf.indexOf(seatIdx);
        const a = m.action || {};
        const action = a.type === 'pass' ? { type: 'pass' } : { type: 'place', piece: clean(a.piece, 12), cell: clean(a.cell, 6), rot: Number(a.rot) | 0 };
        const r = applyAction(s.game, pi, action);
        if (!r.ok) return err(r.error);
        this.afterMove(); break;
      }
      case 'rematch':
        if (s.status !== 'over') return;
        this.backToLobby(); break;
      case 'leave': {
        if (s.status === 'playing') { seat.left = true; seat.connected = false; }
        else s.seats[seatIdx] = { kind: 'empty' };
        try { ws.close(1000, 'saiu'); } catch { /* ok */ }
        this.passHost(); break;
      }
      case 'react': {
        const k = clean(m.k, 12);
        if (!['salve', 'hum', 'bravo', 'ai'].includes(k)) return;
        this.broadcastRaw({ t: 'react', seat: seatIdx, k }); return;
      }
      default: return;
    }
    await this.commit();
  }

  async webSocketClose(ws: WebSocket) { await this.dropped(ws); }
  async webSocketError(ws: WebSocket) { await this.dropped(ws); }
  private async dropped(ws: WebSocket) {
    const s = this.s; if (!s) return;
    const att = ws.deserializeAttachment() as { pid: string } | null;
    if (!att) return;
    // Outra conexão do mesmo jogador ainda aberta?
    const still = this.ctx.getWebSockets(att.pid).some((w) => w !== ws && w.readyState === 1);
    const seat = this.humanSeat(att.pid);
    if (seat && !still) { seat.connected = false; seat.lastSeen = Date.now(); }
    await this.commit();
  }

  // ---------- Partida ----------
  private unready() { for (const x of this.s!.seats) if (x.kind === 'human') x.ready = false; }

  private startGame() {
    const s = this.s!;
    const seatIdx = s.seats.map((x, i) => i).filter((i) => i < s.config.seats && s.seats[i].kind !== 'empty');
    const seed = (crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0;
    s.seatOf = seatIdx;
    s.styles = seatIdx.map(() => pickStyle());
    s.game = newGame({
      seed,
      players: seatIdx.map((i) => ({ id: s.seats[i].pid || `bot${i}`, name: s.seats[i].name, bot: s.seats[i].kind === 'bot' ? s.seats[i].level : null })),
      rules: { chainRoads: s.config.chainRoads, handSize: s.config.handSize },
    });
    s.status = 'playing'; s.games++;
    this.turnBegins();
  }

  private turnBegins() {
    const s = this.s!;
    const now = Date.now();
    s.turnStart = now;
    s.deadline = s.config.turnTime ? now + s.config.turnTime * 1000 : 0;
    const seat = s.seats[s.seatOf[s.game.turn]];
    s.botAt = seat.kind === 'bot' ? now + thinkTime(seat.level, viewFor(s.game, s.game.turn)) : 0;
  }

  private afterMove() {
    const s = this.s!;
    if (s.game.phase === 'over') { s.status = 'over'; s.deadline = 0; s.botAt = 0; return; }
    this.turnBegins();
  }

  // Jogada automática: bot da cadeira, ou conselheiro (nível Normal) por quem caiu ou estourou a ampulheta
  private autoMove(level: string) {
    const s = this.s!;
    const pi = s.game.turn;
    const view = viewFor(s.game, pi);
    const action = decide(view, level, s.styles[pi] || 'oportunista');
    const r = applyAction(s.game, pi, action);
    if (!r.ok) applyAction(s.game, pi, { type: 'pass' });
    this.afterMove();
  }

  private backToLobby() {
    const s = this.s!;
    s.status = 'lobby'; s.game = null; s.seatOf = []; s.deadline = 0; s.botAt = 0;
    s.seats = s.seats.map((x) => (x.kind === 'human' && (x.left || !x.connected) ? { kind: 'empty' as Kind } : x));
    this.unready();
    this.passHost();
  }

  private passHost() {
    const s = this.s!;
    const host = this.humanSeat(s.hostPid);
    if (host && host.connected && !host.left) return;
    const cands = s.seats.filter((x) => x.kind === 'human' && x.connected && !x.left).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
    if (cands.length) s.hostPid = cands[0].pid!;
  }

  // ---------- Relógio ----------
  async alarm() {
    const s = this.s; if (!s) return;
    const now = Date.now();
    if (s.status === 'playing') {
      for (let guard = 0; guard < 6 && s.status === 'playing'; guard++) {
        const seat = s.seats[s.seatOf[s.game.turn]];
        if (seat.kind === 'bot') {
          if (now >= s.botAt) { this.autoMove(seat.level || 'normal'); continue; }
        } else {
          const away = (!seat.connected || seat.left) && now - (seat.lastSeen || 0) >= SUB_AFTER && now - s.turnStart >= 1500;
          if ((s.deadline && now >= s.deadline) || away) { this.autoMove('normal'); continue; }
        }
        break;
      }
    }
    if (s.status === 'lobby') {
      s.seats = s.seats.map((x) => (x.kind === 'human' && !x.connected && now - (x.lastSeen || 0) > SEAT_GRACE ? { kind: 'empty' as Kind } : x));
    }
    const host = this.humanSeat(s.hostPid);
    if (!host || (!host.connected && now - (host.lastSeen || 0) > HOST_GRACE)) this.passHost();
    const anyone = s.seats.some((x) => x.kind === 'human' && x.connected);
    if (!anyone && now - s.lastActive > EMPTY_CLOSE) {
      await this.lobby().fetch('https://l/remove', { method: 'POST', body: JSON.stringify({ code: s.code }) });
      this.s = null;
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.commit();
  }

  private async reschedule() {
    const s = this.s; if (!s) return;
    const now = Date.now();
    const t: number[] = [];
    if (s.status === 'playing') {
      const seat = s.seats[s.seatOf[s.game.turn]];
      if (seat.kind === 'bot') t.push(s.botAt);
      else {
        if (s.deadline) t.push(s.deadline);
        if (!seat.connected || seat.left) t.push(Math.max((seat.lastSeen || 0) + SUB_AFTER, s.turnStart + 1500));
      }
    }
    if (s.status === 'lobby' && s.seats.some((x) => x.kind === 'human' && !x.connected)) t.push(now + 10_000);
    const host = this.humanSeat(s.hostPid);
    if (host && !host.connected) t.push((host.lastSeen || now) + HOST_GRACE + 200);
    if (!s.seats.some((x) => x.kind === 'human' && x.connected)) t.push(s.lastActive + EMPTY_CLOSE + 500);
    const next = t.length ? Math.max(now + 50, Math.min(...t)) : now + 10 * 60_000;
    await this.ctx.storage.setAlarm(next);
  }

  // ---------- Envio ----------
  private lobby() { return this.env.LOBBY.get(this.env.LOBBY.idFromName('saguao')); }

  private roomView(pid: string) {
    const s = this.s!;
    return {
      code: s.code, isPublic: s.isPublic, status: s.status, config: s.config, games: s.games,
      host: s.hostPid === pid,
      you: s.seats.findIndex((x) => x.kind === 'human' && x.pid === pid),
      seats: s.seats.slice(0, s.config.seats).map((x) => ({
        kind: x.kind, name: x.name || null, ready: !!x.ready, connected: x.kind === 'bot' ? true : !!x.connected && !x.left,
        level: x.level || null, host: x.kind === 'human' && x.pid === s.hostPid, left: !!x.left,
      })),
      deadline: s.deadline, serverNow: Date.now(), seatOf: s.seatOf,
    };
  }

  private broadcastRaw(o: unknown) {
    const msg = JSON.stringify(o);
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(msg); } catch { /* fechado */ } }
  }

  private async commit() {
    const s = this.s; if (!s) return;
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment() as { pid: string } | null;
      if (!att) continue;
      const seatIdx = s.seats.findIndex((x) => x.kind === 'human' && x.pid === att.pid);
      if (seatIdx < 0) continue;
      const pi = s.seatOf.indexOf(seatIdx);
      const game = s.game && pi >= 0 ? viewFor(s.game, pi, { openObjectives: s.config.openObjectives }) : null;
      try { ws.send(JSON.stringify({ t: 'state', room: this.roomView(att.pid), game })); } catch { /* fechado */ }
    }
    await this.save();
    await this.reschedule();
    // Avisa o saguão só se a lista pública mudar (o saguão compara)
    const filled = s.seats.slice(0, s.config.seats).filter((x) => x.kind !== 'empty').length;
    const host = this.humanSeat(s.hostPid);
    const info = {
      code: s.code, name: `Salão de ${host?.name || 'alguém'}`, host: host?.name || '—', filled, seats: s.config.seats,
      status: s.status === 'lobby' ? 'aguardando' : 'em partida', mode: PRESET_LABEL(s.config),
    };
    // Só aparece na lista pública se houver alguém de verdade à mesa
    const listed = s.isPublic && s.seats.some((x) => x.kind === 'human' && x.connected && !x.left);
    const key = JSON.stringify([info, listed]);
    if (key !== this.lastInfo) {
      this.lastInfo = key;
      await this.lobby().fetch('https://l/update', { method: 'POST', body: JSON.stringify({ code: s.code, info, isPublic: listed }) });
    }
  }
  lastInfo = '';
}

function PRESET_LABEL(c: Record<string, any>) {
  for (const [k, p] of Object.entries(PRESETS as Record<string, { name: string; values: Record<string, any> }>)) {
    const v = { ...defaults(), ...p.values, seats: c.seats };
    if (SETTINGS.every((st: any) => v[st.key] === c[st.key])) return p.name;
    void k;
  }
  return 'Regras da casa';
}
