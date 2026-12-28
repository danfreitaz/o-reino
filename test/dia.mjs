// Regras do Reino do Dia: ordem pela data, saída assentada, porto na fila e total.
import assert from 'node:assert/strict';
import * as E from '../public/js/engine.js';
import { decide } from '../public/js/bot.js';

// Ordem fixa: se este teste quebrar, os reinos já jogados mudaram. Suba DAY_VERSION de propósito ou desfaça a mudança.
const ref = E.newDayGame('2027-01-14');
const refOrder = [...E.OPENING_CELLS.map((c) => ref.board[c].t), ...ref.players[0].hand, ...ref.bag].join(' ');
assert.equal(refOrder, 'quartel joelho fazenda taverna caminho cruzamento praca quartel igreja torre mercado casa joelho taverna torre mercado casa caminho mercado fazenda porto quartel casa');
assert.deepEqual(E.newDayGame('2027-01-14'), ref);

// Fuso do reino: 02h30 UTC ainda é o dia anterior na Bahia
assert.equal(E.dayKey(new Date('2027-01-15T02:30:00Z')), '2027-01-14');
assert.equal(E.dayKey(new Date('2027-01-15T03:00:00Z')), '2027-01-15');

let portoCedo = 0; const plays = new Set(); const orders = new Set();
for (let i = 0; i < 365; i++) {
  const key = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
  const g = E.newDayGame(key);
  const raw = E.shuffle(E.BAG_LIST, E.rng(E.daySeed(key)));
  const saida = E.OPENING_CELLS.map((c) => g.board[c].t);
  assert.ok(!saida.includes('porto'));
  if (raw.slice(0, 3).includes('porto')) { portoCedo++; assert.equal(g.players[0].hand[0], 'porto'); }
  assert.equal([...saida, ...g.players[0].hand, ...g.bag].sort().join(), E.BAG_LIST.slice().sort().join());
  orders.add(raw.join());
  const rnd = E.rng(i);
  while (g.phase !== 'over') {
    // o bot pede um poder: alterna entre os três só para percorrer partidas inteiras
    const v = E.viewFor(g, 0); v.players[0].power = E.POWERS[g.moveNo % 3];
    if (!E.applyAction(g, 0, decide(v, 'bom', 'cauteloso', rnd)).ok) assert.ok(E.applyAction(g, 0, { type: 'pass' }).ok);
  }
  plays.add(g.log.filter((m) => !m.pass).length);
  assert.equal(g.result.pts[0], E.dayTotal(g.result.totals));
}
assert.ok(portoCedo > 0); assert.equal(orders.size, 365);
assert.ok([...plays].every((n) => n === 15 || n === 16));

assert.equal(E.dayTotal([7, 9, 2]), 22); assert.equal(E.dayTotal([5, 4, -1]), 6);
for (const [n, t] of [[-3, 'Escudeiro'], [19, 'Escudeiro'], [20, 'Cavaleiro'], [23, 'Cavaleiro'], [24, 'Barão'], [28, 'Conde'], [31, 'Duque'], [33, 'Duque'], [34, 'Rei']]) assert.equal(E.dayRank(n), t);

// Os outros modos seguem iguais: sem saída, só o castelo no mapa
const solo = E.newGame({ players: [{ id: 'a', name: 'a' }], seed: 7, powers: ['social'] });
assert.deepEqual(Object.keys(solo.board), ['0,0']); assert.equal(solo.bag.length, 20);
console.log('Reino do Dia: ok');
