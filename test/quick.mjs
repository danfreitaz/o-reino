import * as E from '../public/js/engine.js';
console.log('edges', E.EDGES.length, 'cells', E.CELL_IDS.length, 'T', E.TERRAIN_IDS.length, 'bag', E.BAG_LIST.length, 'tri', E.TRIANGLES.length);
// feira: 3 mercados in triangle
const b={'0,0':{t:'castelo'}};
const tri=E.TRIANGLES.find(t=>t.every(id=>E.CELLS[id].kind==='T'));
tri.forEach(id=>b[id]={t:'mercado'});
console.log('feira', JSON.stringify(E.score(b).totals), E.score(b).complexes.length);
// road chain test: fazenda - caminho - caminho - mercado in column q=0? use column q=-1 vertical: sides 2 (up) and 5 (down) => caminho rot 2 => [2,5]
const c={'0,0':{t:'castelo'}, '-1,-1':{t:'fazenda'}, '-1,0':{t:'caminho',rot:2}, '-1,1':{t:'caminho',rot:2}, '-1,2':{t:'mercado'}};
console.log('chain', JSON.stringify(E.score(c).pairs), E.score(c).totals, E.score(c,{chainRoads:false}).totals);
