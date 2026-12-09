'use strict';
// Sonido del juego con la Web Audio API: todo se sintetiza al vuelo, sin archivos ni dependencias.
// Reglas (CLAUDE.md, sesión 27, ampliación 21):
//  - Silenciado por defecto. La preferencia se guarda en localStorage (clave bomba-sonido) con try/catch.
//  - El AudioContext solo se crea tras un gesto del usuario (pulsar el botón, o la primera pulsación/tecla
//    si ya había activado el sonido en otra visita), porque los navegadores bloquean el audio antes.
//  - Volumen moderado (MASTER) y sonidos cortos. Ningún sonido es la única señal: cada aviso ya tiene
//    su cartel visual y su anuncio para lectores de pantalla (aria-live).
// La parte que decide qué suena (soundForEvent, fuseTick, normalizePref) no toca el navegador y se prueba
// desde Node (test/sonido.js).

const Sound = (() => {
  const STORAGE_KEY = 'bomba-sonido';
  const MASTER = 0.22;          // volumen general (0 a 1): bajo a propósito
  const MIN_GAP = 0.05;         // segundos mínimos entre dos sonidos iguales, para que no se amontonen
  const FUSE_SECONDS = 5;       // la mecha empieza a hacer tic en los últimos 5 s

  // Receta de cada sonido: lista de pasos que empiezan en `at` segundos.
  // Tono: { f: [inicio, fin] Hz, d: duración, type, g: volumen }. Ruido: { noise: true, filter: [inicio, fin] Hz, d, g }.
  const SOUNDS = {
    on:        [{ f: [660, 660], d: 0.09, type: 'sine', g: 0.8 }, { at: 0.09, f: [880, 880], d: 0.12, type: 'sine', g: 0.8 }],
    pass:      [{ f: [420, 700], d: 0.12, type: 'square', g: 0.5 }],
    receive:   [{ f: [330, 330], d: 0.1, type: 'square', g: 0.6 }, { at: 0.13, f: [330, 330], d: 0.1, type: 'square', g: 0.6 }],
    explosion: [{ noise: true, filter: [2400, 120], d: 0.7, g: 1 }, { f: [140, 35], d: 0.6, type: 'sine', g: 1 }],
    coin:      [{ f: [988, 988], d: 0.07, type: 'sine', g: 0.7 }, { at: 0.07, f: [1319, 1319], d: 0.16, type: 'sine', g: 0.7 }],
    gadget:    [{ f: [523, 784], d: 0.14, type: 'triangle', g: 0.8 }],
    swap:      [{ f: [392, 784], d: 0.1, type: 'triangle', g: 0.8 }, { at: 0.1, f: [784, 392], d: 0.1, type: 'triangle', g: 0.8 }],
    coin2:     [{ f: [988, 988], d: 0.06, type: 'sine', g: 0.7 }, { at: 0.06, f: [1319, 1319], d: 0.06, type: 'sine', g: 0.7 }, { at: 0.12, f: [1760, 1760], d: 0.16, type: 'sine', g: 0.7 }],
    tick:      [{ f: [880, 880], d: 0.05, type: 'square', g: 0.45 }],
    tickFast:  [{ f: [1320, 1320], d: 0.06, type: 'square', g: 0.6 }],
    zoneWarn:  [{ f: [196, 196], d: 0.18, type: 'triangle', g: 0.9 }, { at: 0.26, f: [196, 196], d: 0.18, type: 'triangle', g: 0.9 }],
    zoneShrink: [{ f: [400, 90], d: 0.55, type: 'sawtooth', g: 0.45 }],
    sprint:    [{ noise: true, filter: [500, 2600], d: 0.3, g: 0.55 }],
    win:       [523, 659, 784, 1047].map((f, i) => ({ at: i * 0.13, f: [f, f], d: i === 3 ? 0.5 : 0.16, type: 'triangle', g: 0.9 })),
    over:      [{ f: [392, 392], d: 0.18, type: 'triangle', g: 0.7 }, { at: 0.2, f: [262, 262], d: 0.4, type: 'triangle', g: 0.7 }],
  };

  // ---------- Lógica sin navegador ----------

  // Lo guardado: solo 'on' activa el sonido; cualquier otra cosa (nada, basura) es silencio.
  const normalizePref = (raw) => raw === 'on';

  // Qué sonido corresponde a un suceso de la partida, o null si ese suceso no suena. `me` es mi id de socket.
  function soundForEvent(event, me) {
    if (!event) return null;
    switch (event.type) {
      case 'bomb':
      case 'pass': {
        const to = event.type === 'bomb' ? event.holder : event.to;
        if (to === me) return 'receive';
        return event.from === me ? 'pass' : null;   // la bomba de otros no suena: ya está el marcador y el aviso
      }
      case 'explosion': return 'explosion';
      case 'gadget':
        if (event.kind === 'swap' && event.with) return event.by === me || event.with === me ? 'swap' : null;   // suena a los dos que cambian de sitio
        return event.by === me ? 'gadget' : null;
      case 'coin': return event.by === me ? (event.value > 1 ? 'coin2' : 'coin') : null;
      case 'sprint': return event.by === me ? 'sprint' : null;
      case 'zone_warn': return 'zoneWarn';
      case 'zone_shrink': return 'zoneShrink';
      default: return null;
    }
  }

  // Tic de la mecha: si llevo una bomba con 5 s o menos, suena una vez por cada segundo que cambia.
  // `last` es el segundo del último tic (o 0). Devuelve { sound, second } y second:0 si no hay mecha.
  function fuseTick(bombs, me, last) {
    const mine = (bombs || []).find((b) => b.holder === me && b.left > 0 && b.left <= FUSE_SECONDS);
    if (!mine) return { sound: null, second: 0 };
    const second = Math.ceil(mine.left);
    if (second === last) return { sound: null, second };
    return { sound: second <= 2 ? 'tickFast' : 'tick', second };
  }

  // ---------- Audio (solo en el navegador) ----------

  let enabled = false;
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let lastFuse = 0;
  const lastPlayed = {};

  function load() {
    try { return normalizePref(localStorage.getItem(STORAGE_KEY)); } catch (e) { return false; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) { /* sin almacenamiento: vale en esta sesión */ }
  }

  // Crea (una vez) el contexto de audio. Solo se llama desde un gesto del usuario.
  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => {}); return ctx; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function noise() {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);   // 1 s de ruido blanco, se repite
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    return src;
  }

  function playStep(step, start) {
    const at = start + (step.at || 0);
    const end = at + step.d;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(step.g, at + 0.01);        // entrada rápida sin clic
    gain.gain.exponentialRampToValueAtTime(0.0001, end);              // y se apaga suave
    let source;
    if (step.noise) {
      source = noise();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(step.filter[0], at);
      filter.frequency.exponentialRampToValueAtTime(step.filter[1], end);
      source.connect(filter);
      filter.connect(gain);
    } else {
      source = ctx.createOscillator();
      source.type = step.type;
      source.frequency.setValueAtTime(step.f[0], at);
      if (step.f[1] !== step.f[0]) source.frequency.exponentialRampToValueAtTime(step.f[1], end);
      source.connect(gain);
    }
    gain.connect(master);
    source.start(at);
    source.stop(end + 0.02);
  }

  // Reproduce un sonido por su nombre. No hace nada si está silenciado o el navegador aún no ha dado permiso.
  function play(name) {
    if (!enabled || !ctx || !SOUNDS[name] || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    if (lastPlayed[name] !== undefined && now - lastPlayed[name] < MIN_GAP) return;
    lastPlayed[name] = now;
    try { for (const step of SOUNDS[name]) playStep(step, now + 0.01); } catch (e) { /* el audio nunca debe romper la partida */ }
  }

  const onEvent = (event, me) => play(soundForEvent(event, me));

  function onState(state, me) {
    const result = fuseTick(state && state.bombs, me, lastFuse);
    lastFuse = result.second;
    if (result.sound) play(result.sound);
  }

  const reset = () => { lastFuse = 0; };

  // ---------- Botón de silencio ----------

  function render() {
    const button = document.getElementById('btn-sound');
    if (!button) return;
    button.setAttribute('aria-pressed', String(enabled));
    document.getElementById('sound-state').textContent = t(enabled ? 'sound_on' : 'sound_off');
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    save();
    if (enabled) { ensureContext(); play('on'); }
    lastFuse = 0;
    render();
  }

  function init() {
    enabled = load();
    const button = document.getElementById('btn-sound');
    if (button) button.addEventListener('click', () => setEnabled(!enabled));
    render();
    if (typeof document.addEventListener === 'function') document.addEventListener('langchange', render);   // el «sí/no» sigue el idioma elegido
    // Si el sonido ya estaba activado de otra visita, el contexto se crea en el primer gesto del usuario.
    if (enabled) {
      const unlock = () => { ensureContext(); window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
      window.addEventListener('pointerdown', unlock, true);
      window.addEventListener('keydown', unlock, true);
    }
  }

  return { init, play, onEvent, onState, reset, setEnabled, isEnabled: () => enabled, soundForEvent, fuseTick, normalizePref, SOUNDS, STORAGE_KEY };
})();

if (typeof module !== 'undefined') module.exports = Sound;
