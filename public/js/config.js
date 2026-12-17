// Configurações da sala: um único lugar. Remover uma opção = apagar a entrada aqui.
export const SETTINGS = [
  { key: 'seats', group: 'Conselho', label: 'Cadeiras à mesa', type: 'choice', main: true,
    options: [{ v: 2, l: 'Duas' }, { v: 3, l: 'Três' }], def: 3,
    help: 'Quantos poderes disputam o reino. Com duas, um dos poderes fica sem dono.' },
  { key: 'turnTime', group: 'Tempo', label: 'Ampulheta por vez', type: 'choice', main: true,
    options: [{ v: 0, l: 'Sem limite' }, { v: 45, l: '45 s' }, { v: 90, l: '90 s' }, { v: 150, l: '150 s' }], def: 90,
    help: 'Quando a areia acaba, o conselheiro real joga por você uma peça razoável.' },
  { key: 'chainRoads', group: 'Regras', label: 'Ruas em sequência', type: 'bool', main: true, def: true,
    help: 'Ruas que se encontram formam uma estrada só e ligam tudo o que tocam.' },
  { key: 'handSize', group: 'Regras', label: 'Peças na mão', type: 'choice', main: false,
    options: [{ v: 3, l: 'Três' }, { v: 4, l: 'Quatro' }], def: 3,
    help: 'Uma mão maior dá mais escolha a cada vez e menos sorte na compra.' },
  { key: 'openObjectives', group: 'Regras', label: 'Objetivos à mostra', type: 'bool', main: false, def: false,
    help: 'Os selos de objetivo ficam abertos desde o início. Sem blefe, só estratégia.' },
  { key: 'liveScore', group: 'Mesa', label: 'Placar dos poderes ao vivo', type: 'bool', main: false, def: true,
    help: 'Mostra durante a partida quanto cada poder já soma no reino.' },
  { key: 'preview', group: 'Mesa', label: 'Prévia das conexões', type: 'bool', main: false, def: true,
    help: 'Antes de assentar a peça, mostra quanto cada poder ganha ou perde ali.' },
];

export const PRESETS = {
  classica: { name: 'Corte Clássica', desc: 'As regras do pergaminho, com ampulheta folgada.', values: {} },
  rapida: { name: 'Conselho Ligeiro', desc: 'Pouco tempo para pensar e mão de três.', values: { turnTime: 45 } },
  aberta: { name: 'Corte Aberta', desc: 'Objetivos revelados e mão de quatro: estratégia pura.', values: { openObjectives: true, handSize: 4 } },
  antiga: { name: 'Lei Antiga', desc: 'Ruas não se encadeiam e não há prévia nem placar ao vivo.', values: { chainRoads: false, preview: false, liveScore: false } },
};

export const defaults = () => Object.fromEntries(SETTINGS.map((s) => [s.key, s.def]));
export function presetValues(k) { return { ...defaults(), ...(PRESETS[k]?.values || {}) }; }

export function validSetting(key, value) {
  const s = SETTINGS.find((x) => x.key === key);
  if (!s) return false;
  if (s.type === 'bool') return typeof value === 'boolean';
  return s.options.some((o) => o.v === value);
}
