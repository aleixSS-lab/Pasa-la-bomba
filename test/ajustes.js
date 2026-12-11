'use strict';
// Prueba de los ajustes de accesibilidad del cliente (public/js/settings.js), sin navegador:
// validación de lo guardado, cambio de teclas (repetidas, reservadas), textos de ayuda y teclas de Game.
// Uso: npm test (se ejecuta después de test/smoke.js) o node test/ajustes.js

const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ok = (text) => console.log(`  ✓ ${text}`);
const plain = (value) => JSON.parse(JSON.stringify(value));   // los objetos del contexto aislado tienen otro prototipo

// Textos reales de i18n.js y la función t(): se cargan en un contexto aislado.
const sandbox = { console, document: { documentElement: { dataset: {} } }, window: { devicePixelRatio: 1 } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/js/i18n.js'), 'utf8').replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), sandbox);
const Settings = vm.runInContext(
  `${fs.readFileSync(path.join(__dirname, '../public/js/settings.js'), 'utf8').replace('const Settings', 'var Settings').replace(/if \(typeof module[\s\S]*$/, '')}; Settings`,
  sandbox,
);

console.log('F) Ajustes de accesibilidad (cliente)');

const def = Settings.normalize(null);
assert.strictEqual(def.palette, 'normal');
assert.strictEqual(def.bigHud, false);
assert.strictEqual(def.reduceFx, false);
assert.deepStrictEqual(plain(def.keys), { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'Space', jump: 'KeyE' });
ok('sin nada guardado salen los valores de siempre: colores normales, marcador normal, WASD, Espacio y E (salto)');

assert.strictEqual(Settings.normalize({ palette: 'rosa' }).palette, 'normal');
assert.strictEqual(Settings.normalize({ palette: 'contrast', bigHud: true }).palette, 'contrast');
assert.strictEqual(Settings.normalize({ bigHud: 'sí' }).bigHud, false);
assert.strictEqual(Settings.normalize({ reduceFx: true }).reduceFx, true);
assert.strictEqual(Settings.normalize({ reduceFx: 'sí' }).reduceFx, false);
ok('paleta desconocida o marcador con un valor raro: se ignoran');

const custom = { up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL', sprint: 'KeyF', jump: 'KeyG' };
assert.deepStrictEqual(plain(Settings.normalize({ keys: custom }).keys), custom);
// Ajustes guardados antes del salto (sin «jump»): se conservan y el salto toma la primera tecla libre (E, o Q si la E ya está).
const old = { up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL', sprint: 'KeyF' };
assert.deepStrictEqual(plain(Settings.normalize({ keys: old }).keys), { ...old, jump: 'KeyE' });
assert.deepStrictEqual(plain(Settings.normalize({ keys: { ...old, sprint: 'KeyE' } }).keys), { ...old, sprint: 'KeyE', jump: 'KeyQ' });
assert.deepStrictEqual(plain(Settings.normalize({ keys: { ...custom, sprint: 'KeyI' } }).keys), plain(def.keys));
assert.deepStrictEqual(plain(Settings.normalize({ keys: { ...custom, up: 'ArrowUp' } }).keys), plain(def.keys));
assert.deepStrictEqual(plain(Settings.normalize({ keys: { ...custom, up: '<script>' } }).keys), plain(def.keys));
assert.deepStrictEqual(plain(Settings.normalize({ keys: { up: 'KeyI' } }).keys), plain(def.keys));
ok('teclas guardadas: se aceptan las válidas; repetidas, flechas, basura o incompletas devuelven las de siempre');

const s = Settings.normalize(null);
assert.deepStrictEqual(plain(Settings.assignKey(s, 'sprint', 'KeyF', 'F')), { ok: true });
assert.strictEqual(s.keys.sprint, 'KeyF');
assert.strictEqual(Settings.keyLabel(s, 'sprint'), 'F');
const dup = Settings.assignKey(s, 'up', 'KeyA');
assert.deepStrictEqual(plain(dup), { ok: false, reason: 'used', other: 'left' });
assert.strictEqual(s.keys.up, 'KeyW');
for (const code of ['ArrowLeft', 'Tab', 'Escape', 'ShiftLeft', 'ControlRight', 'Dead!', 'Digit1', 'Numpad4']) {   // 1 a 4: emotes
  assert.strictEqual(Settings.assignKey(s, 'up', code).ok, false, code);
}
assert.strictEqual(Settings.assignKey(s, 'salto', 'KeyZ').ok, false);
ok('cambiar una tecla: se guarda con su nombre; repetida, reservada o de una acción que no existe se rechaza sin cambiar nada');

const base = Settings.normalize(null);
assert.strictEqual(Settings.keyLabel(base, 'sprint'), 'Espacio');
assert.strictEqual(Settings.keyLabel(base, 'up'), 'W');
assert.deepStrictEqual(plain(Settings.keyVars(base)), { move: 'W A S D', sprint: 'Espacio', jump: 'E' });
Settings.assignKey(base, 'up', 'KeyI', 'I');
assert.strictEqual(Settings.keyVars(base).move, 'I A S D');
assert.strictEqual(sandbox.t('controls_hint', Settings.keyVars(base)), 'Muévete con I A S D o con las flechas · Espacio: esprint · 1 a 4: emotes');
ok('la pista del juego usa las teclas elegidas (y por defecto dice lo de siempre)');

// Game: setKeys cambia qué tecla manda cada cosa (se prueba con el módulo real y un teclado simulado).
const gsandbox = {
  console, performance: { now: () => 0 }, cancelAnimationFrame() {}, requestAnimationFrame: () => 1,
  window: { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1 },
  document: {},
};
vm.createContext(gsandbox);
const Game = vm.runInContext(`${fs.readFileSync(path.join(__dirname, '../public/js/game.js'), 'utf8').replace('const Game', 'var Game')}; Game`, gsandbox);
assert.deepStrictEqual(plain(Game.DEFAULT_KEYS), { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'Space', jump: 'KeyE' });
assert.deepStrictEqual(plain(Settings.DEFAULT_KEYS), plain(Game.DEFAULT_KEYS));
ok('las teclas por defecto de los ajustes y de Game coinciden');

for (const name of Settings.PALETTES) Game.setPalette(name);
Game.setPalette('inexistente');
Game.setKeys(custom);
Game.setKeys({});
ok('Game.setPalette y Game.setKeys aceptan todas las paletas y un objeto vacío');

console.log('Ajustes: todo correcto');
