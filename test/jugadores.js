'use strict';
// Prueba de cómo se distinguen los jugadores en el mapa (public/js/game.js), sin navegador y sin red:
// marcas de cada jugador (tú, bot, dorsal según la paleta) y que el dibujo usa imágenes precreadas (una por jugador, no una por cuadro).
// Uso: npm test (se ejecuta después de test/idiomas.js) o node test/jugadores.js

const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ok = (text) => console.log(`  ✓ ${text}`);
const plain = (value) => JSON.parse(JSON.stringify(value));   // los objetos del contexto aislado tienen otro prototipo

// Un canvas falso: cualquier método del contexto 2D vale y se cuentan las imágenes creadas y las copias (drawImage) y formas.
const counts = { canvases: 0, drawImage: 0, fillText: 0, strokeText: 0 };
function fakeContext() {
  const state = {};
  return new Proxy(state, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'measureText') return (text) => ({ width: String(text).length * 8 });
      if (/^create.*Gradient$/.test(k) || k === 'createPattern') return () => ({ addColorStop() {} });
      if (k === 'drawImage') return () => { counts.drawImage++; };
      if (k === 'fillText') return () => { counts.fillText++; };
      if (k === 'strokeText') return () => { counts.strokeText++; };
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
}
function fakeCanvas() {
  counts.canvases++;
  return { width: 0, height: 0, clientWidth: 1100, clientHeight: 700, getContext: fakeContext, getBoundingClientRect: () => ({ left: 0, top: 0, right: 1100, bottom: 700 }) };
}
const mainCanvas = fakeCanvas();
const sandbox = {
  console, performance: { now: () => 0 }, cancelAnimationFrame() {}, requestAnimationFrame: (fn) => { sandbox.__raf = fn; return 1; },
  ResizeObserver: class { observe() {} disconnect() {} },
  window: { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1 },
  document: {
    getElementById: () => mainCanvas,
    createElement: fakeCanvas,
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
  },
  t: (key) => key,
};
vm.createContext(sandbox);
const Game = vm.runInContext(`${fs.readFileSync(path.join(__dirname, '../public/js/game.js'), 'utf8').replace('const Game', 'var Game')}; Game`, sandbox);

console.log('H) Jugadores distinguibles en el mapa (cliente)');

// Marcas de cada jugador.
const me = { id: 'abc', index: 0, name: 'Yo', color: '#ff6b6b', shape: 'circle' };
const bot = { id: 'bot-3', index: 3, name: 'Bot 1', color: '#f783ac', shape: 'diamond' };
assert.deepStrictEqual(plain(Game.playerMarks(me, 'abc', 'normal')), { me: true, bot: false, dorsal: 0 });
assert.deepStrictEqual(plain(Game.playerMarks(bot, 'abc', 'normal')), { me: false, bot: true, dorsal: 0 });
ok('«tú» y los bots se reconocen (el id de un bot empieza por «bot-») y con la paleta normal no hay dorsal');

for (const pal of ['contrast', 'colorblind']) {
  const seen = new Set();
  for (let index = 0; index < 8; index++) {
    const marks = Game.playerMarks({ id: `j${index}`, index }, 'x', pal);
    assert.strictEqual(marks.dorsal, index + 1);
    seen.add(marks.dorsal);
  }
  assert.strictEqual(seen.size, 8);
}
ok('en alto contraste y daltónicos cada jugador lleva un dorsal distinto (1 a 8), además de figura y color');
assert.strictEqual(Game.playerMarks({ id: 'x' }, 'y', 'contrast').dorsal, 0);
ok('sin número de jugador no se inventa un dorsal');

// Las ocho figuras del juego son distintas entre sí y cada una tiene su símbolo en el marcador.
assert.strictEqual(new Set(Game.SHAPES).size, 8);
assert.strictEqual(new Set(Game.COLORS).size, 8);
assert.strictEqual(Game.SYMBOLS.length, Game.SHAPES.length);
ok('hay 8 figuras y 8 colores distintos, con su símbolo para el marcador');

// Partida de 8 jugadores: las imágenes se crean una vez por jugador, no en cada cuadro.
const names = ['Yo', 'Ana', 'Bot 1', 'Bot 2', 'Bot 3', 'Bot 4', 'Bot 5', 'Bot 6'];
const players = names.map((name, i) => ({
  id: i === 0 ? 'yo' : (i > 1 ? `bot-${i}` : 'h1'), name, index: i, shape: Game.SHAPES[i], color: Game.COLORS[i],
  x: 400 + i * 30, y: 300, alive: true, fx: [],
}));
const data = {
  tile: 40, cols: 24, rows: 18, radius: 12, gadgetRadius: 13, theme: 'forest', mode: 'bomb', ponds: [], landmark: null, coins: [], gadgets: [],
  walls: Array.from({ length: 18 }, () => '0'.repeat(24)), players, bombCount: 1, magnetRadius: 70, zone: null,
};
for (const pal of ['normal', 'contrast', 'colorblind']) {
  Game.setPalette(pal);
  Game.start(data, 'yo', () => {});
  Game.onState({ bombs: [{ holder: 'bot-4', type: 'standard', left: 10 }], players: players.map((p) => ({ id: p.id, x: p.x, y: p.y, alive: true, fx: [] })) });
  sandbox.__raf(1000);   // el primer cuadro crea las imágenes de los 8 jugadores y de sus rótulos...
  const created = counts.canvases;
  const copied = counts.drawImage;
  const texts = counts.fillText + counts.strokeText;
  for (let i = 1; i <= 5; i++) sandbox.__raf(1000 + i * 16);
  assert.strictEqual(counts.canvases, created, `${pal}: no se crean imágenes nuevas en cada cuadro`);
  assert.strictEqual(counts.fillText + counts.strokeText, texts, `${pal}: los apodos no se vuelven a escribir en cada cuadro`);
  assert.ok(counts.drawImage - copied >= 5 * 16, `${pal}: cada cuadro copia el cuerpo y el rótulo de los 8 jugadores`);
  Game.stop();
}
ok('con 8 jugadores y cada paleta, las imágenes (cuerpo y rótulo) se crean una vez y los cuadros siguientes solo las copian');

console.log('Jugadores: todo correcto');
