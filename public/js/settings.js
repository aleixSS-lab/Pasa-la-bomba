'use strict';
// Ajustes de accesibilidad del jugador: paleta de colores, marcador grande y teclas.
// Se guardan en este navegador (localStorage, con try/catch: puede no haberlo) y se aplican con variables CSS
// (atributo data-palette en <html>), con una clase en <body> y con Game.setPalette / Game.setKeys en el canvas.
// La lógica (validar, cambiar una tecla) no toca el DOM, para poder probarla desde Node (test/ajustes.js).

const Settings = (() => {
  const STORAGE_KEY = 'bomba-ajustes';
  const PALETTES = ['normal', 'contrast', 'colorblind'];
  const ACTIONS = ['up', 'left', 'down', 'right', 'sprint', 'jump'];   // en este orden se enseñan en la pista («W A S D»)
  const DEFAULT_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'Space', jump: 'KeyE' };
  const DEFAULT_LABELS = { up: 'W', down: 'S', left: 'A', right: 'D', sprint: null, jump: 'E' };   // null: se traduce («Espacio»)
  // Teclas para el salto guardado si alguien ya tenía la E en otra acción (ajustes guardados antes de la sesión 45).
  const JUMP_FALLBACKS = ['KeyE', 'KeyQ', 'KeyF', 'KeyR', 'KeyX', 'KeyC'];
  // Las flechas siempre mueven (CLAUDE.md 6.4) y no se pueden asignar a otra cosa; con Tab y Escape se navega y se cancela.
  // Las teclas 1 a 4 son de los emotes rápidos (main.js) y tampoco se pueden asignar.
  const RESERVED = /^(Arrow(Up|Down|Left|Right)|Tab|Escape|ContextMenu|CapsLock|(Shift|Control|Alt|Meta|OS)(Left|Right)|(Digit|Numpad)[1-4])$/;
  const CODE = /^[A-Za-z0-9]{1,20}$/;

  let state = defaults();

  function defaults() {
    return { palette: 'normal', bigHud: false, reduceFx: false, keys: { ...DEFAULT_KEYS }, labels: { ...DEFAULT_LABELS } };
  }

  const isUsable = (code) => typeof code === 'string' && CODE.test(code) && !RESERVED.test(code);

  // Convierte lo leído del almacenamiento en unos ajustes válidos; lo que no sirve vuelve a su valor por defecto.
  function normalize(raw) {
    const out = defaults();
    if (!raw || typeof raw !== 'object') return out;
    if (PALETTES.includes(raw.palette)) out.palette = raw.palette;
    out.bigHud = raw.bigHud === true;
    out.reduceFx = raw.reduceFx === true;
    const keys = raw.keys && typeof raw.keys === 'object' ? raw.keys : {};
    const labels = raw.labels && typeof raw.labels === 'object' ? raw.labels : {};
    const seen = new Set();
    const picked = {};
    for (const action of ACTIONS) {
      let code = keys[action];
      // Ajustes guardados antes de existir el salto: se le da la primera tecla libre de la lista, sin tocar las demás.
      if (action === 'jump' && code === undefined) code = JUMP_FALLBACKS.find((c) => !seen.has(c));
      if (!isUsable(code) || seen.has(code)) return out;   // un solo dato roto o repetido: se devuelven las teclas de siempre
      seen.add(code);
      picked[action] = code;
    }
    out.keys = picked;
    for (const action of ACTIONS) {
      const label = labels[action];
      out.labels[action] = typeof label === 'string' && label.trim().length > 0 && label.length <= 12 ? label : null;
    }
    return out;
  }

  // Intenta asignar una tecla a una acción. Devuelve { ok: true } o { ok: false, reason, other? }.
  function assignKey(settings, action, code, label) {
    if (!ACTIONS.includes(action)) return { ok: false, reason: 'action' };
    if (!isUsable(code)) return { ok: false, reason: 'reserved' };
    const other = ACTIONS.find((a) => a !== action && settings.keys[a] === code);
    if (other) return { ok: false, reason: 'used', other };
    settings.keys[action] = code;
    settings.labels[action] = label || null;
    return { ok: true };
  }

  // Nombre legible de la tecla de una acción («W», «Espacio», «F»...).
  function keyLabel(settings, action) {
    const code = settings.keys[action];
    const label = settings.labels[action];
    if (label) return label;
    if (code === 'Space') return t('key_space');
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return code.slice(5);
    return code;
  }

  // Textos de «Muévete con…» con las teclas de ahora.
  function keyVars(settings = state) {
    return {
      move: ['up', 'left', 'down', 'right'].map((a) => keyLabel(settings, a)).join(' '),
      sprint: keyLabel(settings, 'sprint'),
      jump: keyLabel(settings, 'jump'),
    };
  }

  function load() {
    try { return normalize(JSON.parse(localStorage.getItem(STORAGE_KEY))); } catch (e) { return defaults(); }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* sin almacenamiento: vale en esta sesión */ }
  }

  // ---------- Interfaz (solo en el navegador) ----------

  const $ = (id) => document.getElementById(id);
  let capturing = null;       // acción cuya tecla se está esperando
  let swallowSpaceUp = false; // Espacio asignado sobre el propio botón: que su soltado no lo vuelva a pulsar

  function apply() {
    const root = document.documentElement;
    if (state.palette === 'normal') delete root.dataset.palette;
    else root.dataset.palette = state.palette;
    document.body.classList.toggle('big-hud', state.bigHud);
    Game.setPalette(state.palette);
    Game.setReduceEffects(state.reduceFx);
    Game.setKeys(state.keys);
  }

  // Textos que dependen de las teclas (pista, «Cómo se juega»): se vuelven a escribir con las de ahora.
  function refreshTexts() {
    for (const el of document.querySelectorAll('[data-keys]')) el.textContent = t(el.dataset.i18n, keyVars());
    document.querySelectorAll('#key-list button[data-action]').forEach(renderKeyButton);
  }

  function renderKeyButton(button) {
    const action = button.dataset.action;
    const waiting = capturing === action;
    const name = keyLabel(state, action);
    button.textContent = waiting ? t('keys_press') : name;
    button.setAttribute('aria-label', t(waiting ? 'keys_button_waiting' : 'keys_button', { action: t(`key_${action}`), key: name }));
  }

  const say = (text) => { $('keys-status').textContent = text; };

  function stopCapture() {
    capturing = null;
    document.querySelectorAll('#key-list button[data-action]').forEach(renderKeyButton);
  }

  function onKeyButtonKey(e) {
    if (!capturing || e.repeat) return;
    if (e.code === 'Tab') { stopCapture(); return; }   // Tab sigue moviendo el foco
    e.preventDefault();
    if (e.code === 'Escape') { stopCapture(); say(t('keys_cancelled')); return; }
    const label = e.key && e.key.length === 1 && e.key.trim() ? e.key.toUpperCase() : null;   // el espacio se nombra con keys_space
    const result = assignKey(state, capturing, e.code, label);
    if (!result.ok) {
      say(result.reason === 'used' ? t('keys_used', { action: t(`key_${result.other}`) }) : t('keys_reserved'));
      return;   // se sigue esperando otra tecla
    }
    const action = capturing;
    swallowSpaceUp = e.code === 'Space';
    stopCapture();
    save();
    apply();
    refreshTexts();
    say(t('keys_saved', { action: t(`key_${action}`), key: keyLabel(state, action) }));
  }

  function init() {
    state = load();
    // Controles: se rellenan con lo guardado.
    document.querySelectorAll('input[name="palette"]').forEach((input) => {
      input.checked = input.value === state.palette;
      input.addEventListener('change', () => { state.palette = input.value; save(); apply(); });
    });
    $('opt-big-hud').checked = state.bigHud;
    $('opt-big-hud').addEventListener('change', (e) => { state.bigHud = e.target.checked; save(); apply(); });
    $('opt-reduce-fx').checked = state.reduceFx;
    $('opt-reduce-fx').addEventListener('change', (e) => { state.reduceFx = e.target.checked; save(); apply(); });
    document.querySelectorAll('#key-list button[data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        capturing = button.dataset.action;
        document.querySelectorAll('#key-list button[data-action]').forEach(renderKeyButton);
        say(t('keys_waiting', { action: t(`key_${capturing}`) }));
      });
      button.addEventListener('keydown', onKeyButtonKey);
      button.addEventListener('keyup', (e) => {
        if (swallowSpaceUp && e.code === 'Space') { e.preventDefault(); swallowSpaceUp = false; }
      });
      button.addEventListener('blur', () => { if (capturing === button.dataset.action) stopCapture(); });
    });
    $('btn-keys-reset').addEventListener('click', () => {
      state.keys = { ...DEFAULT_KEYS };
      state.labels = { ...DEFAULT_LABELS };
      save();
      apply();
      refreshTexts();
      say(t('keys_reset_done'));
    });
    apply();
    refreshTexts();
    // Al cambiar de idioma, applyI18n ha borrado los textos con teclas: se escriben otra vez (y se limpia el aviso viejo).
    document.addEventListener('langchange', () => { refreshTexts(); say(''); });
  }

  return { init, keyVars: (settings) => keyVars(settings || state), normalize, assignKey, keyLabel, PALETTES, ACTIONS, DEFAULT_KEYS };
})();

if (typeof module !== 'undefined') module.exports = Settings;
