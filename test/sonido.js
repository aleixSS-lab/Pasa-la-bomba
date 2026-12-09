'use strict';
// Prueba del sonido del cliente (public/js/sound.js), sin navegador: qué suena con cada suceso, tic de la mecha,
// preferencia guardada, y que el audio no se crea (ni suena nada) hasta un gesto del usuario y estando silenciado.
// Uso: npm test (se ejecuta después de test/ajustes.js) o node test/sonido.js

const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ok = (text) => console.log(`  ✓ ${text}`);

// Un AudioContext falso que solo cuenta lo que se crea y se programa.
function fakeAudio() {
  const log = { contexts: 0, oscillators: 0, noises: 0, starts: 0, resumes: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { log.starts++; }, stop() {} });
  class AudioContext {
    constructor() { log.contexts++; this.currentTime = 0; this.state = 'suspended'; this.sampleRate = 8000; this.destination = {}; }
    resume() { log.resumes++; this.state = 'running'; return Promise.resolve(); }
    createGain() { return node(); }
    createOscillator() { log.oscillators++; return node(); }
    createBiquadFilter() { return node(); }
    createBuffer() { return { getChannelData: () => new Float32Array(8000) }; }
    createBufferSource() { log.noises++; return node(); }
  }
  return { AudioContext, log };
}

function load(storage) {
  const audio = fakeAudio();
  const elements = {
    'btn-sound': { attrs: {}, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(e, f) { this.listeners[e] = f; } },
    'sound-state': { textContent: '' },
  };
  const windowListeners = {};
  const sandbox = {
    console,
    t: (key) => ({ sound_on: 'sí', sound_off: 'no' }[key] || key),
    document: { getElementById: (id) => elements[id] },
    window: { AudioContext: audio.AudioContext, addEventListener: (e, f) => { windowListeners[e] = f; }, removeEventListener: (e) => { delete windowListeners[e]; } },
    localStorage: storage,
  };
  vm.createContext(sandbox);
  const source = fs.readFileSync(path.join(__dirname, '../public/js/sound.js'), 'utf8')
    .replace('const Sound', 'var Sound').replace(/if \(typeof module[\s\S]*$/, '');
  const Sound = vm.runInContext(`${source}; Sound`, sandbox);
  return { Sound, audio, elements, windowListeners, sandbox };
}

const memory = (initial) => { const data = { ...initial }; return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data }; };

console.log('G) Sonido (cliente)');
const me = 'yo';

{
  const { Sound } = load(memory());
  const f = (event) => Sound.soundForEvent(event, me);
  assert.strictEqual(f({ type: 'pass', from: 'a', to: me }), 'receive');
  assert.strictEqual(f({ type: 'bomb', holder: me }), 'receive');
  assert.strictEqual(f({ type: 'pass', from: me, to: 'a' }), 'pass');
  assert.strictEqual(f({ type: 'pass', from: 'a', to: 'b' }), null);
  assert.strictEqual(f({ type: 'explosion', id: 'a' }), 'explosion');
  assert.strictEqual(f({ type: 'gadget', by: me }), 'gadget');
  assert.strictEqual(f({ type: 'gadget', by: 'a' }), null);
  assert.strictEqual(f({ type: 'coin', by: me }), 'coin');
  assert.strictEqual(f({ type: 'coin', by: 'a' }), null);
  assert.strictEqual(f({ type: 'coin', by: me, value: 2 }), 'coin2');
  assert.strictEqual(f({ type: 'gadget', kind: 'swap', by: me, with: 'a' }), 'swap');
  assert.strictEqual(f({ type: 'gadget', kind: 'swap', by: 'a', with: me }), 'swap');
  assert.strictEqual(f({ type: 'gadget', kind: 'swap', by: 'a', with: 'b' }), null);
  assert.strictEqual(f({ type: 'gadget', kind: 'swap', by: me, with: null }), 'gadget');
  assert.strictEqual(f({ type: 'sprint', by: me }), 'sprint');
  assert.strictEqual(f({ type: 'sprint', by: 'a' }), null);
  assert.strictEqual(f({ type: 'zone_warn' }), 'zoneWarn');
  assert.strictEqual(f({ type: 'zone_shrink' }), 'zoneShrink');
  assert.strictEqual(f({ type: 'teleport', by: me }), null);
  assert.strictEqual(f(null), null);
  for (const name of ['receive', 'pass', 'explosion', 'gadget', 'coin', 'coin2', 'swap', 'sprint', 'zoneWarn', 'zoneShrink', 'tick', 'tickFast', 'win', 'over', 'on']) {
    assert.ok(Sound.SOUNDS[name] && Sound.SOUNDS[name].length > 0, `falta la receta de ${name}`);
  }
  ok('cada suceso (pasar y recibir bomba, explosión, gadget, moneda, esprint, zona, victoria) tiene su sonido, y los de otros jugadores no suenan');

  for (const [name, steps] of Object.entries(Sound.SOUNDS)) {
    for (const s of steps) {
      assert.ok(s.d > 0 && s.d <= 1, `${name}: duración`);
      assert.ok(s.g > 0 && s.g <= 1, `${name}: volumen`);
      if (s.noise) assert.ok(s.filter[0] > 0 && s.filter[1] > 0, `${name}: filtro`);
      else assert.ok(s.f[0] > 0 && s.f[1] > 0 && ['sine', 'square', 'triangle', 'sawtooth'].includes(s.type), `${name}: tono`);
    }
  }
  ok('las recetas son válidas: sonidos cortos (1 s como mucho), con frecuencias y volúmenes positivos (los valores de rampa nunca son 0)');

  const bombs = (holder, left) => [{ holder, left, type: 'standard', pause: 0 }];
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs(me, 6.2), me, 0) }, { sound: null, second: 0 });
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs(me, 5), me, 0) }, { sound: 'tick', second: 5 });
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs(me, 4.6), me, 5) }, { sound: null, second: 5 });   // mismo segundo: no repite
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs(me, 3.9), me, 5) }, { sound: 'tick', second: 4 });
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs(me, 2), me, 3) }, { sound: 'tickFast', second: 2 });
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs(me, 0.4), me, 2) }, { sound: 'tickFast', second: 1 });
  assert.deepStrictEqual({ ...Sound.fuseTick(bombs('otro', 3), me, 4) }, { sound: null, second: 0 });
  assert.deepStrictEqual({ ...Sound.fuseTick([], me, 4) }, { sound: null, second: 0 });
  assert.deepStrictEqual({ ...Sound.fuseTick(undefined, me, 4) }, { sound: null, second: 0 });
  const two = [{ holder: 'otro', left: 1 }, { holder: me, left: 4.5 }];
  assert.deepStrictEqual({ ...Sound.fuseTick(two, me, 0) }, { sound: 'tick', second: 5 });
  ok('tic de la mecha: solo con tu bomba, en los últimos 5 s, una vez por segundo y más agudo en los 2 últimos; con dos bombas solo cuenta la tuya');

  assert.strictEqual(Sound.normalizePref('on'), true);
  for (const raw of ['off', '', null, undefined, 'true', '1', '{"x":1}']) assert.strictEqual(Sound.normalizePref(raw), false);
  ok('preferencia guardada: solo «on» activa el sonido; lo roto o ausente deja el silencio');
}

{
  // Silenciado por defecto: no se crea el contexto aunque pasen sucesos.
  const { Sound, audio, elements } = load(memory());
  Sound.init();
  assert.strictEqual(Sound.isEnabled(), false);
  assert.strictEqual(elements['btn-sound'].attrs['aria-pressed'], 'false');
  assert.strictEqual(elements['sound-state'].textContent, 'no');
  Sound.onEvent({ type: 'explosion', id: 'a' }, me);
  Sound.onState({ bombs: [{ holder: me, left: 3 }] }, me);
  Sound.play('win');
  assert.strictEqual(audio.log.contexts, 0);
  assert.strictEqual(audio.log.starts, 0);
  ok('por defecto está silenciado: no se crea el AudioContext y no suena nada');
}

{
  // El botón (un gesto) activa, crea el contexto, suena, guarda y se puede volver a silenciar.
  const storage = memory();
  const { Sound, audio, elements } = load(storage);
  Sound.init();
  elements['btn-sound'].listeners.click();
  assert.strictEqual(Sound.isEnabled(), true);
  assert.strictEqual(storage.data['bomba-sonido'], 'on');
  assert.strictEqual(elements['btn-sound'].attrs['aria-pressed'], 'true');
  assert.strictEqual(elements['sound-state'].textContent, 'sí');
  assert.strictEqual(audio.log.contexts, 1);
  assert.ok(audio.log.starts > 0, 'el botón confirma con un sonido');
  const before = audio.log.starts;
  Sound.onEvent({ type: 'explosion', id: 'a' }, me);
  assert.ok(audio.log.starts > before, 'con el sonido activo, la explosión suena');
  assert.ok(audio.log.noises > 0 && audio.log.oscillators > 0);
  Sound.onEvent({ type: 'gadget', by: 'otro' }, me);
  Sound.onState({ bombs: [{ holder: me, left: 4.2 }] }, me);
  assert.strictEqual(audio.log.contexts, 1, 'solo un contexto');
  elements['btn-sound'].listeners.click();
  assert.strictEqual(Sound.isEnabled(), false);
  assert.strictEqual(storage.data['bomba-sonido'], 'off');
  assert.strictEqual(elements['btn-sound'].attrs['aria-pressed'], 'false');
  const silent = audio.log.starts;
  Sound.onEvent({ type: 'explosion', id: 'a' }, me);
  assert.strictEqual(audio.log.starts, silent, 'silenciado otra vez');
  ok('el botón activa (crea el contexto con ese gesto, guarda «on», aria-pressed=true) y vuelve a silenciar');
}

{
  // Preferencia «on» guardada: no se crea el contexto hasta el primer gesto.
  const { Sound, audio, windowListeners } = load(memory({ 'bomba-sonido': 'on' }));
  Sound.init();
  assert.strictEqual(Sound.isEnabled(), true);
  assert.strictEqual(audio.log.contexts, 0, 'sin gesto no hay AudioContext');
  Sound.onEvent({ type: 'explosion', id: 'a' }, me);
  assert.strictEqual(audio.log.starts, 0);
  assert.ok(windowListeners.pointerdown && windowListeners.keydown);
  windowListeners.pointerdown();
  assert.strictEqual(audio.log.contexts, 1);
  assert.strictEqual(windowListeners.pointerdown, undefined, 'el gesto se escucha una sola vez');
  Sound.onEvent({ type: 'explosion', id: 'a' }, me);
  assert.ok(audio.log.starts > 0);
  ok('con «on» guardado, el AudioContext espera al primer gesto del usuario y luego suena');
}

{
  // Sin localStorage (lanza) o sin Web Audio: no rompe nada.
  const broken = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  const { Sound, audio, elements } = load(broken);
  Sound.init();
  assert.strictEqual(Sound.isEnabled(), false);
  elements['btn-sound'].listeners.click();
  assert.strictEqual(Sound.isEnabled(), true);
  assert.strictEqual(audio.log.contexts, 1);

  const none = load(memory());
  delete none.sandbox.window.AudioContext;
  none.Sound.init();
  none.elements['btn-sound'].listeners.click();
  none.Sound.onEvent({ type: 'explosion', id: 'a' }, me);
  none.Sound.play('win');
  ok('sin localStorage o sin Web Audio, el juego sigue sin errores');
}

console.log('Sonido: todo correcto');
