'use strict';
// Conexión con el servidor y control de las pantallas (inicio, sala de espera, partida, resultados).

const socket = io();
const $ = (id) => document.getElementById(id);

let room = null;        // último estado de la sala recibido del servidor
let series = null;      // estado de la serie tras la última ronda (rondas ganadas, ganador...)
let screen = 'home';
let hudKey = '';        // para no repintar el marcador si no ha cambiado nada
let bannerText = '';
let warned = false;     // aviso de «quedan 5 segundos» ya dado en esta bomba
let toastTimer = null;
let sprintCooldown = 1;  // segundos totales de esprint + recarga (los envía el servidor)
let sprintWasWaiting = false;
let sprintKey = '';
let spectating = false;  // estás mirando una partida sin jugar
let routeMode = false;   // Rutas de monedas: ruta horizontal de plataformas, no el mapa cenital
// Modos que se juegan por monedas (sin bomba): Coin Rush en el mapa y Rutas de monedas en plataformas.
const isCoinMode = (mode) => mode === 'coinRush' || mode === 'coinRoutes';
const urlParams = new URLSearchParams(location.search);
const projector = urlParams.get('proyector') === '1';   // modo proyector (?sala=XXXX&proyector=1): espectador sin leyenda ni esprint
let watchCode = urlParams.get('espectador') === '1' || projector
  ? (urlParams.get('sala') || '').toUpperCase().slice(0, 4) : '';   // sala que se mira (enlace ?sala=XXXX&espectador=1)

// Token de sesión para volver a la misma sala tras refrescar la página (solo vive en esta pestaña).
const SESSION_KEY = 'bomba-session';
const storedToken = () => { try { return sessionStorage.getItem(SESSION_KEY) || ''; } catch (e) { return ''; } };
const storeToken = (token) => { try { sessionStorage.setItem(SESSION_KEY, token); } catch (e) { /* sin almacenamiento */ } };
const clearToken = () => { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* sin almacenamiento */ } };

applyI18n();
Sound.init();      // sonido (apagado por defecto; el botón de silencio y la preferencia guardada)
// Selector de idioma de la portada: el cambio se aplica al momento y se anuncia a los lectores de pantalla.
$('lang').value = currentLang;
$('lang').addEventListener('change', (e) => {
  if (setLang(e.target.value)) announce(t('announce_lang', { name: LANG_NAMES[currentLang] }));
});
// Lo que escribe main.js (no el HTML) se vuelve a escribir en el idioma nuevo.
document.addEventListener('langchange', () => {
  for (const [target, code] of Object.entries(shownErrors)) if (code) showError(code, target);
  if (shareNote) $('share-note').textContent = t(shareNote);
  if (screen === 'home') loadOpenRooms();
  else if (room && screen === 'lobby') renderLobby();
});
Settings.init();   // ajustes de accesibilidad guardados (colores, marcador grande, teclas); va después de applyI18n
document.querySelectorAll('img[data-icon]').forEach((img) => { img.src = Game.iconURL(img.dataset.icon); });

const setVisualTheme = (theme) => {
  document.body.dataset.theme = ['forest', 'desert', 'ruins', 'beach', 'jungle'].includes(theme) ? theme : 'forest';
};
const homeTheme = () => document.querySelector('input[name="theme"]:checked')?.value || 'forest';
setVisualTheme(homeTheme());
const selectedCoinLevel = () => Number(document.querySelector('input[name="coin-level"]:checked')?.value || 1);
try {
  const savedLevel = Number(localStorage.getItem('coin-level') || 1);
  const savedInput = document.querySelector(`input[name="coin-level"][value="${savedLevel}"]`);
  if (savedInput) savedInput.checked = true;
} catch (e) { /* selección predeterminada */ }

function updateModeInstructions() {
  const mode = document.querySelector('input[name="mode"]:checked')?.value;
  const routes = mode === 'coinRoutes';        // Rutas de monedas: plataformas, sin mapa de casillas
  $('how-bomb').hidden = isCoinMode(mode);     // Pasa la bomba y Bomba caliente comparten instrucciones
  $('how-hot').hidden = mode !== 'hotBomb';    // más la línea de lo que cambia en Bomba caliente
  $('how-coin').hidden = mode !== 'coinRush';
  $('how-route').hidden = !routes;
  $('home-coin-level-picker').hidden = !routes;
  document.querySelector('.map-picker').hidden = routes;
}
document.querySelectorAll('input[name="mode"]').forEach((input) => input.addEventListener('change', updateModeInstructions));
document.querySelectorAll('input[name="theme"]').forEach((input) => input.addEventListener('change', () => setVisualTheme(input.value)));
document.querySelectorAll('input[name="coin-level"]').forEach((input) => input.addEventListener('change', () => {
  if (input.checked) { try { localStorage.setItem('coin-level', input.value); } catch (e) { /* sin almacenamiento */ } }
}));
updateModeInstructions();

// Recuperar el apodo de la última vez y el código si se entra con un enlace de invitación.
try { $('name').value = localStorage.getItem('bomba-name') || ''; } catch (e) { /* sin almacenamiento */ }
const invited = new URLSearchParams(location.search).get('sala');
if (invited) $('code').value = invited.toUpperCase().slice(0, 4);
$('name').focus();

// Si el máster ha abierto el juego con localhost, el enlace de invitación tiene que llevar
// la dirección del portátil en la red local; si no, en el PC del invitado apuntaría a sí mismo.
let shareOrigin = location.origin;
let shareNote = '';   // clave de i18n del aviso bajo el enlace
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  shareNote = 'share_local_only';
  fetch('api/lan')
    .then((r) => r.json())
    .then((info) => {
      if (!info.addresses.length) return;
      shareOrigin = `${location.protocol}//${info.addresses[0]}:${location.port || info.port}`;
      shareNote = 'share_lan';
      if (room && room.status === 'lobby') renderLobby();
    })
    .catch(() => { /* se queda el enlace con localhost */ });
}

// ---------- Pantallas ----------

function show(name) {
  if (screen === name) return;
  screen = name;
  if (name !== 'game' && replayDone) stopReplay();
  for (const s of ['home', 'lobby', 'game', 'results']) $(`screen-${s}`).hidden = s !== name;
  document.body.classList.toggle('playing', name === 'game');
  if (name !== 'game') document.body.classList.remove('projector');
  if (name === 'home') setVisualTheme(homeTheme());
  watchOpenRooms();
  // Llevar el foco al título de la pantalla nueva ayuda a teclado y lectores de pantalla.
  const heading = $(`screen-${name}`).querySelector('h1');
  if (heading) heading.focus();
}

// Mensaje para lectores de pantalla.
function announce(text) {
  $('live').textContent = text;
}

// Mensaje para lectores de pantalla y, además, visible un par de segundos durante la partida.
function notify(text) {
  announce(text);
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2500);
}

const shownErrors = {};   // último código de error de cada cartel, para traducirlo de nuevo si cambia el idioma
function showError(code, target = 'error') {
  shownErrors[target] = code || null;
  $(target).textContent = code ? t(`error_${code}`) : '';
}

// ---------- Ping ----------

const pings = {};   // id de jugador -> milisegundos, según los últimos datos del servidor
const pingLevel = (ms) => (ms < 80 ? 'good' : ms < 200 ? 'ok' : 'bad');

// Rellena el indicador de un jugador: barras (3, 2 o 1) y milisegundos como texto; el nivel va también en el texto accesible.
function paintPing(el, ms) {
  if (typeof ms !== 'number') { el.hidden = true; return; }
  const level = pingLevel(ms);
  el.hidden = false;
  el.className = `ping ping-${level}`;
  el.setAttribute('aria-label', t('ping_label', { n: ms, level: t(`ping_${level}`) }));
  el.replaceChildren();
  const bars = document.createElement('span');
  bars.className = 'bars';
  bars.setAttribute('aria-hidden', 'true');
  bars.textContent = { good: '▂▄▆', ok: '▂▄', bad: '▂' }[level];
  el.append(bars, document.createTextNode(t('ping_ms', { n: ms })));
}

function pingElement(id) {
  const el = document.createElement('span');
  el.dataset.ping = id;
  el.setAttribute('role', 'img');
  paintPing(el, pings[id]);
  return el;
}

// Mide la latencia con los eventos ping/pong y se la manda al servidor, que la reparte a la sala.
const sendPing = () => { if (socket.id) socket.emit('ping', Date.now()); };
setInterval(sendPing, 2000);
socket.on('connect', sendPing);
socket.on('pong', (sent) => {
  if (typeof sent !== 'number') return;
  const ms = Math.max(0, Date.now() - sent);
  pings[socket.id] = ms;
  socket.emit('latency', { ms });
  document.querySelectorAll(`[data-ping="${socket.id}"]`).forEach((el) => paintPing(el, ms));   // el propio, sin esperar al servidor
});
socket.on('pings', (data) => {
  Object.assign(pings, data);
  document.querySelectorAll('[data-ping]').forEach((el) => paintPing(el, pings[el.dataset.ping]));
});

// Crea una fila con la figura de color, el apodo y un texto extra.
function playerItem(p, extra, withPing = false) {
  const li = document.createElement('li');
  const symbol = document.createElement('span');
  symbol.className = 'symbol';
  const shapeIndex = Game.SHAPES.indexOf(p.shape);
  symbol.textContent = Game.SYMBOLS[shapeIndex >= 0 ? shapeIndex : p.index % Game.SHAPES.length];
  symbol.style.color = p.color || Game.COLORS[p.index % Game.COLORS.length];
  symbol.setAttribute('role', 'img');
  symbol.setAttribute('aria-label', `${t(`shape_${p.shape || Game.SHAPES[p.index % Game.SHAPES.length]}`)}, ${p.color || Game.COLORS[p.index % Game.COLORS.length]}`);
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = p.bot ? `${p.name} (${t('tag_bot')})` : p.name;
  li.append(symbol, name);
  if (withPing && !p.bot) li.append(pingElement(p.id));
  const tagText = [extra, p.away && t('tag_away')].filter(Boolean).join(' · ');
  if (tagText) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = tagText;
    li.append(tag);
  }
  if (p.away) li.classList.add('away');
  if (p.id === socket.id) li.classList.add('me');
  return li;
}

const playerById = (id) => (room ? room.players.find((p) => p.id === id) : null) || { name: '', index: 0 };
const hostName = () => playerById(room.hostId).name;
const isHost = () => room && room.hostId === socket.id;

// Estadísticas de la sala: victorias, veces eliminado y monedas acumuladas en las partidas jugadas aquí (el servidor
// las suma al acabar cada partida y las guarda solo en memoria). Ordenadas por victorias y, a igualdad, por monedas.
// Solo se enseñan cuando ya se ha jugado alguna partida.
function renderRoomStats() {
  const list = room.players.filter((p) => p.games > 0)
    .sort((a, b) => (b.wins - a.wins) || (b.coinsTotal - a.coinsTotal) || a.name.localeCompare(b.name));
  $('room-stats').hidden = !list.length;
  $('room-stats-body').replaceChildren(...list.map((p) => {
    const tr = document.createElement('tr');
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = p.id === socket.id ? `${p.name} (${t('you')})` : p.name;
    tr.append(name, ...[p.games, p.wins, p.outs, p.coinsTotal].map((n) => {
      const td = document.createElement('td');
      td.textContent = n || 0;
      return td;
    }));
    return tr;
  }));
}

function renderLobby() {
  setVisualTheme(room.theme);
  $('lobby-code').textContent = room.code;
  const coinMode = room.mode === 'coinRoutes';   // en las rutas se elige ruta en vez de mapa y tamaño
  $('lobby-theme').textContent = coinMode ? t(`coin_level_${room.coinLevel || 1}`) : t(`map_${room.theme || 'forest'}`);
  $('lobby-map-picker').hidden = coinMode;
  $('lobby-size-picker').hidden = coinMode;
  $('lobby-coin-level-picker').hidden = !coinMode;
  document.querySelectorAll('#lobby-coin-level-picker input').forEach((input) => {
    input.checked = Number(input.value) === (room.coinLevel || 1);
    input.disabled = !isHost();
  });
  document.querySelectorAll('#lobby-mode-picker input').forEach((input) => {
    input.checked = input.value === (room.mode || 'bomb');
    input.disabled = !isHost();
  });
  document.querySelectorAll('#lobby-map-picker input').forEach((input) => {
    input.checked = input.value === room.theme;
    input.disabled = !isHost();
  });
  const mapSize = room.mapSize || 'normal';
  $('lobby-size').textContent = t(`size_name_${mapSize}`);
  document.querySelectorAll('#lobby-size-picker input').forEach((input) => {
    input.checked = input.value === mapSize;
    input.disabled = !isHost();
  });
  $('size-note').textContent = t(isHost() ? 'size_note_host' : 'size_note_guest');
  document.querySelectorAll('#lobby-series-picker input').forEach((input) => {
    input.checked = Number(input.value) === (room.series || 1);
    input.disabled = !isHost();
  });
  $('series-note').textContent = t(isHost() ? 'series_note_host' : 'series_note_guest');
  const me = room.players.find((p) => p.id === socket.id);
  document.querySelector('.skin-picker').hidden = !me;   // un espectador no elige figura
  if (me) {
    $('lobby-shape').value = me.shape || Game.SHAPES[me.index % Game.SHAPES.length];
    $('lobby-color').value = me.color || Game.COLORS[me.index % Game.COLORS.length];
  }
  $('share-url').value = `${shareOrigin}${location.pathname}?sala=${room.code}`;
  $('share-note').textContent = shareNote ? t(shareNote) : '';
  $('lobby-count').textContent = t('players_count', { n: room.players.length });
  $('lobby-players').replaceChildren(...room.players.map((p) => {
    const tags = [p.id === room.hostId && t('host'), p.id === socket.id && t('you')].filter(Boolean);
    return playerItem(p, tags.join(' · '), true);
  }));
  renderRoomStats();
  $('lobby-public').checked = !!room.isPublic;
  $('lobby-public').disabled = !isHost();
  $('public-note').hidden = isHost();
  $('public-note').textContent = t(room.isPublic ? 'public_room_guest_on' : 'public_room_guest_off');
  const enough = room.players.length >= (coinMode ? 1 : 2);
  $('bot-controls').hidden = !isHost();
  $('bot-note').hidden = !isHost();
  $('btn-add-bot').disabled = room.players.length >= 8;
  $('btn-remove-bot').disabled = !room.players.some((p) => p.bot);
  $('btn-start').hidden = !isHost();
  $('btn-start').disabled = !enough;
  $('lobby-status').textContent = !isHost()
    ? t('wait_host', { name: hostName() })
    : t(enough ? 'wait_ready' : 'wait_players');
}

// Marcador: en Coin Rush se ordena por monedas cada vez que llega una puntuación nueva.
function renderHud(state) {
  const players = [...state.players];
  const coinMode = isCoinMode(state.mode);
  if (coinMode) players.sort((a, b) => (b.coins || 0) - (a.coins || 0)
    || (playerById(a.id).index || 0) - (playerById(b.id).index || 0));
  const highScore = coinMode ? Math.max(0, ...players.map((p) => p.coins || 0)) : 0;
  const bombs = state.bombs || [];
  const bombOf = (id) => bombs.find((b) => b.holder === id);   // nadie lleva dos bombas
  const key = `${state.mode}|${bombs.map((b) => `${b.holder}:${b.type}`).join()}|${players.map((p) => `${p.id}${p.alive ? 1 : 0}${p.coins || 0}`).join()}`;
  if (key === hudKey) return;
  hudKey = key;
  $('hud').classList.toggle('coin-mode', coinMode);
  $('hud').setAttribute('aria-label', t(coinMode ? 'coin_leaderboard' : 'scoreboard'));
  let place = 0;
  let lastCoins = null;
  $('hud').replaceChildren(...players.map((s, index) => {
    if (coinMode && s.coins !== lastCoins) place = index + 1;
    lastCoins = s.coins;
    const bomb = bombOf(s.id);
    const hasBomb = Boolean(bomb);
    const extra = isCoinMode(state.mode)
      ? `${place === 1 ? t('podium_first') : t('podium_place', { n: place })} · ${t('coin_score', { n: s.coins || 0 })}`
      : (hasBomb ? t(`bomb_type_${bomb.type || 'standard'}`) : (s.alive ? '' : t('tag_out')));
    const li = playerItem({ ...playerById(s.id), id: s.id }, extra, true);
    li.classList.toggle('coin-leader', coinMode && highScore > 0 && (s.coins || 0) === highScore);
    li.classList.toggle('podium-first', coinMode && index === 0 && highScore > 0);
    li.classList.toggle('bomb', hasBomb);
    if (hasBomb) {
      const icon = document.createElement('img');
      icon.className = 'hud-icon';
      icon.src = Game.iconURL('bomb', bomb.type || 'standard');
      icon.alt = '';
      li.querySelector('.tag').before(icon);
    }
    li.classList.toggle('out', !s.alive);
    return li;
  }));
  $('hint').textContent = coinMode && routeMode
    ? t('coin_route_controls')
    : t(spectating ? 'spectator_watch_hint' : (Game.isSpectator() ? 'spectator_hint' : 'controls_hint'), Settings.keyVars());
}

// Cartel superior con la cuenta atrás de la bomba.
function renderBanner(state) {
  if (isCoinMode(state.mode)) {
    const text = t('coin_timer', { n: state.timeLeft || 0, mode: t(MODE_NAMES[state.mode]).toUpperCase() });
    $('banner').textContent = text;
    $('banner').classList.remove('danger');
    bannerText = text;
    return;
  }
  // Una o dos bombas en juego; solo cuentan las que ya tienen portador.
  const running = (state.bombs || []).filter((b) => b.holder);
  const mine = running.some((b) => b.holder === socket.id);
  let text;
  if (!running.length) text = t('bomb_wait', { n: Math.ceil(Math.min(...(state.bombs || [{ pause: 0 }]).map((b) => b.pause))) });
  else if (running.length === 1) {
    const [bomb] = running;
    const type = t(`bomb_type_${bomb.type || 'standard'}`);
    text = mine
      ? t('bomb_you_type', { type, n: Math.ceil(bomb.left) })
      : t('bomb_other_type', { name: playerById(bomb.holder).name, type, n: Math.ceil(bomb.left) });
  } else {
    // Con varias bombas, una línea corta: cuántas hay y de quién es cada una con su tiempo.
    const list = running.map((b) => (b.holder === socket.id
      ? t('bomb_multi_you', { n: Math.ceil(b.left) })
      : t('bomb_multi_other', { name: playerById(b.holder).name, n: Math.ceil(b.left) }))).join(' · ');
    text = t('bomb_multi', { count: running.length, list });
  }
  const myBomb = running.find((b) => b.holder === socket.id);
  if (!myBomb) warned = false;   // el aviso de los 5 s vuelve a sonar con la siguiente bomba que recibas
  if (text === bannerText) return;
  bannerText = text;
  $('banner').textContent = text;
  $('banner').classList.toggle('danger', mine);

  if (myBomb && !warned && myBomb.left <= 5) {
    warned = true;
    announce(t('announce_5s'));
  }
}

// Indicador del esprint: listo, en uso o recargando, con una barra que se llena.
function renderSprint(state) {
  const me = state.players.find((p) => p.id === socket.id);
  const box = $('sprint');
  if (routeMode) { box.hidden = true; return; }
  box.hidden = !me || !me.alive;
  if (box.hidden) return;
  const active = me.fx.includes('s');
  const wait = me.sw;
  const hasJump = me.fx.includes('j');   // salto guardado: se avisa bajo la barra del esprint, con su tecla
  const key = `${active}|${wait}|${hasJump}`;
  if (key === sprintKey) return;
  sprintKey = key;
  $('jump-state').hidden = !hasJump;
  if (hasJump) $('jump-state').textContent = t('jump_ready', Settings.keyVars());
  let text;
  if (active) text = t('sprint_active');
  else if (wait > 0) text = t('sprint_wait', { n: Math.ceil(wait) });
  else text = t('sprint_ready', Settings.keyVars());
  $('sprint-state').textContent = text;
  $('sprint-fill').style.width = `${Math.round((1 - Math.min(1, wait / sprintCooldown)) * 100)}%`;
  box.classList.toggle('ready', !active && wait === 0);
  // Aviso para lector de pantalla cuando vuelve a estar listo (solo tras haberlo usado).
  if (wait > 0) sprintWasWaiting = true;
  else if (sprintWasWaiting) {
    sprintWasWaiting = false;
    announce(t('announce_sprint_ready'));
  }
}

// ¿Hay una serie en marcha que necesita otra ronda?
const seriesGoesOn = () => series && series.best > 1 && !series.over;

function renderResultsControls() {
  $('btn-next').hidden = !isHost() || !seriesGoesOn();
  $('btn-again').hidden = !isHost();
  let status = '';
  if (!isHost()) status = t(seriesGoesOn() ? 'wait_host_next' : 'wait_host_again', { name: hostName() });
  else if (seriesGoesOn()) status = t('series_leave_note');
  $('results-status').textContent = status;
}

// ---------- Acciones del usuario ----------

function enterRoom(event, payload) {
  showError(null);
  const name = $('name').value.trim();
  if (!name) return showError('invalid_name');
  try { localStorage.setItem('bomba-name', name); } catch (e) { /* sin almacenamiento */ }
  socket.emit(event, { name, ...payload }, (res) => {
    if (!res.ok) return showError(res.error);
    spectating = false;
    if (res.token) storeToken(res.token);
  });
}

$('btn-create').addEventListener('click', () => {
  const theme = document.querySelector('input[name="theme"]:checked').value;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  enterRoom('create_room', { theme, mode, coinLevel: selectedCoinLevel(), public: $('public-room').checked });
});

// «Aprender a jugar»: el servidor crea una sala privada con un bot en el mapa pequeño y empieza la partida al momento.
// Si no hay apodo escrito se usa uno genérico, para que el tutorial no pida nada antes de empezar.
$('btn-tutorial').addEventListener('click', () => {
  const theme = document.querySelector('input[name="theme"]:checked').value;
  showError(null);
  const name = $('name').value.trim() || t('tutorial_default_name');
  socket.emit('start_tutorial', { name, theme }, (res) => {
    if (!res.ok) return showError(res.error);
    spectating = false;
    if (res.token) storeToken(res.token);
  });
});

// ---------- Tutorial ----------
// Los pasos se marcan solos con lo que ya llega del servidor (state y game_event): moverse un par de casillas,
// esprintar, pisar un gadget y pasar la bomba. Se pueden hacer en cualquier orden; el «actual» es el primero sin hacer.
const TUTORIAL_STEPS = ['move', 'sprint', 'gadget', 'pass'];
const TUTORIAL_MOVE_PX = 80;   // dos casillas: basta para ver que se ha movido
let tutorial = null;           // { done: Set, start: {x, y} | null } mientras se juega el tutorial

function tutorialCurrent() {
  return TUTORIAL_STEPS.find((step) => !tutorial.done.has(step)) || null;
}

function renderTutorial() {
  $('tutorial').hidden = !tutorial;
  if (!tutorial) return;
  const current = tutorialCurrent();
  const n = current ? TUTORIAL_STEPS.indexOf(current) + 1 : TUTORIAL_STEPS.length;
  $('tutorial-title').textContent = t('tutorial_title', { n, total: TUTORIAL_STEPS.length });
  $('tutorial-steps').replaceChildren(...TUTORIAL_STEPS.map((step) => {
    const li = document.createElement('li');
    const done = tutorial.done.has(step);
    li.className = done ? 'done' : (step === current ? 'current' : '');
    li.textContent = (done ? '✓ ' : '') + t(`tutorial_step_${step}`, Settings.keyVars()) + (done ? ` ${t('tutorial_done')}` : '');
    if (step === current) li.setAttribute('aria-current', 'step');
    return li;
  }));
  $('tutorial-finished').hidden = !!current;
}

function tutorialDone(step) {
  if (!tutorial || tutorial.done.has(step)) return;
  tutorial.done.add(step);
  renderTutorial();
  const current = tutorialCurrent();
  announce(current ? t('announce_tutorial_step', { text: t(`tutorial_step_${current}`, Settings.keyVars()) }) : t('tutorial_finished'));
}

function tutorialOnState(state) {
  if (!tutorial || tutorial.done.has('move')) return;
  const me = state.players && state.players.find((p) => p.id === socket.id);
  if (!me) return;
  if (!tutorial.start) tutorial.start = { x: me.x, y: me.y };
  else if (Math.hypot(me.x - tutorial.start.x, me.y - tutorial.start.y) > TUTORIAL_MOVE_PX) tutorialDone('move');
}

function tutorialOnEvent(event) {
  if (!tutorial) return;
  const me = socket.id;
  if (event.type === 'sprint' && event.by === me) tutorialDone('sprint');
  else if (event.type === 'gadget' && event.by === me) tutorialDone('gadget');
  else if (event.type === 'pass' && event.from === me) tutorialDone('pass');
}

$('btn-tutorial-exit').addEventListener('click', () => leave());
document.addEventListener('langchange', renderTutorial);

// Partida rápida: el servidor entra en una sala abierta o crea una pública con el mapa y el modo elegidos.
$('btn-quick').addEventListener('click', () => {
  const theme = document.querySelector('input[name="theme"]:checked').value;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  showError(null);
  const name = $('name').value.trim();
  if (!name) return showError('invalid_name');
  try { localStorage.setItem('bomba-name', name); } catch (e) { /* sin almacenamiento */ }
  socket.emit('quick_match', { name, theme, mode, coinLevel: selectedCoinLevel() }, (res) => {
    if (!res.ok) return showError(res.error);
    announce(t(res.created ? 'announce_quick_created' : 'announce_quick_joined', { code: res.code }));
  });
});

const MODE_NAMES = { bomb: 'mode_bomb', coinRush: 'mode_coin_rush', hotBomb: 'mode_hot_bomb', coinRoutes: 'mode_coin_routes' };

// Lista de salas abiertas (se actualiza sola mientras se está en la pantalla de inicio).
let openRoomsTimer = null;
async function loadOpenRooms(manual = false) {
  let data;
  try {
    data = await (await fetch('api/rooms', { cache: 'no-store' })).json();
  } catch (e) {
    $('open-rooms-status').textContent = t('open_rooms_error');
    return;
  }
  const list = data.rooms || [];
  $('open-rooms-status').textContent = !list.length ? t('open_rooms_none')
    : (list.length === 1 ? t('open_rooms_count_one') : t('open_rooms_count', { n: list.length }));
  $('open-rooms').replaceChildren(...list.map((r) => {
    const li = document.createElement('li');
    const info = document.createElement('span');
    info.textContent = t('open_room_info', {
      code: r.code, mode: t(MODE_NAMES[r.mode] || 'mode_bomb'), map: t(`map_${r.theme}`),
      size: t(`size_name_${r.mapSize}`), players: r.players, max: data.max || 8,
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = t('join_open_room');
    button.setAttribute('aria-label', t('join_open_room_label', { code: r.code }));
    button.addEventListener('click', () => enterRoom('join_room', { code: r.code }));
    li.append(info, button);
    return li;
  }));
  if (manual) announce($('open-rooms-status').textContent);
}
$('btn-refresh-rooms').addEventListener('click', () => loadOpenRooms(true));
function watchOpenRooms() {
  clearInterval(openRoomsTimer);
  openRoomsTimer = null;
  if (screen !== 'home') return;
  loadOpenRooms();
  openRoomsTimer = setInterval(loadOpenRooms, 5000);
}
watchOpenRooms();

$('lobby-public').addEventListener('change', () => {
  const value = $('lobby-public').checked;
  socket.emit('set_visibility', { public: value }, (res) => {
    showError(res && res.ok ? null : (res && res.error), 'lobby-error');
    if (res && res.ok) announce(t(value ? 'announce_public_on' : 'announce_public_off'));
  });
});

document.querySelectorAll('#lobby-map-picker input').forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    socket.emit('set_theme', { theme: input.value }, (res) => {
      showError(res && res.ok ? null : (res && res.error), 'lobby-error');
    });
  });
});

document.querySelectorAll('#lobby-size-picker input').forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    socket.emit('set_map_size', { size: input.value }, (res) => {
      showError(res && res.ok ? null : (res && res.error), 'lobby-error');
      if (res && res.ok) announce(t('announce_map_size', { name: t(`size_name_${input.value}`) }));
    });
  });
});

document.querySelectorAll('#lobby-mode-picker input').forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    socket.emit('set_game_mode', { mode: input.value }, (res) => {
      showError(res && res.ok ? null : (res && res.error), 'lobby-error');
    });
  });
});

document.querySelectorAll('#lobby-coin-level-picker input').forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    socket.emit('set_coin_level', { level: Number(input.value) }, (res) => {
      showError(res && res.ok ? null : (res && res.error), 'lobby-error');
      if (res && res.ok) announce(t('announce_coin_level', { name: t(`coin_level_${input.value}`) }));
    });
  });
});

document.querySelectorAll('#lobby-series-picker input').forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    socket.emit('set_series', { best: Number(input.value) }, (res) => {
      showError(res && res.ok ? null : (res && res.error), 'lobby-error');
      if (res && res.ok) announce(t('announce_series', { name: t(`series_name_${input.value}`) }));
    });
  });
});

$('btn-add-bot').addEventListener('click', () => {
  socket.emit('add_bot', (res) => showError(res && res.ok ? null : (res && res.error), 'lobby-error'));
});
$('btn-remove-bot').addEventListener('click', () => {
  socket.emit('remove_bot', (res) => showError(res && res.ok ? null : (res && res.error), 'lobby-error'));
});

function saveSkin() {
  if (!room) return;
  socket.emit('customize_player', { shape: $('lobby-shape').value, color: $('lobby-color').value }, (res) => {
    showError(res && res.ok ? null : (res && res.error), 'lobby-error');
  });
}
$('lobby-shape').addEventListener('change', saveSkin);
$('lobby-color').addEventListener('change', saveSkin);

$('form-home').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  if (!code) return showError('missing_code');
  enterRoom('join_room', { code });
});

$('btn-start').addEventListener('click', () => {
  socket.emit('start_game', (res) => showError(res.ok ? null : res.error, 'lobby-error'));
});

$('btn-copy').addEventListener('click', async () => {
  const field = $('share-url');
  try {
    await navigator.clipboard.writeText(field.value);
  } catch (e) {
    field.select();
    document.execCommand('copy');
  }
  announce(t('copied'));
  $('btn-copy').textContent = t('copied');
  setTimeout(() => { $('btn-copy').textContent = t('copy'); }, 2000);
});

function leave() {
  socket.emit('leave_room');
  clearToken();
  watchCode = '';
  spectating = false;
  room = null;
  Game.stop();
  show('home');
}
$('btn-leave').addEventListener('click', leave);
$('btn-leave2').addEventListener('click', leave);
// Logo de arriba a la izquierda: desde la portada solo lleva el foco al título; desde la sala o los resultados es «Salir».
function goHome() {
  if (screen === 'home') { $('home-title').focus(); return; }
  leave();
}
$('btn-home').addEventListener('click', goHome);
$('btn-again').addEventListener('click', () => socket.emit('back_to_lobby'));
$('btn-next').addEventListener('click', () => {
  socket.emit('next_round', (res) => showError(res && res.ok ? null : (res && res.error), 'results-error'));
});

// Mirar una partida en curso sin jugar (botón de la portada o enlace con ?espectador=1).
function spectate(code) {
  showError(null);
  if (!code) return showError('missing_code');
  socket.emit('spectate_room', { code }, (res) => {
    if (res && res.ok) { watchCode = code; return; }
    watchCode = '';
    showError(res && res.error);
  });
}
$('btn-spectate').addEventListener('click', () => spectate($('code').value.trim().toUpperCase()));

// Pantalla completa para el espectador (proyector en clase). El texto cambia al entrar y salir, también con Esc.
function renderFullscreen() {
  const key = document.fullscreenElement ? 'fullscreen_off' : 'fullscreen_on';
  $('btn-fullscreen').dataset.i18n = key;
  $('btn-fullscreen').textContent = t(key);
}
$('btn-fullscreen').addEventListener('click', () => {
  const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (done && done.catch) done.catch(() => {});
});
document.addEventListener('fullscreenchange', renderFullscreen);

// ---------- Mensajes del servidor ----------

// Al conectar (también al reconectar tras un corte): volver a la sala con el token guardado o, si no hay, seguir mirando.
socket.on('connect', () => {
  const token = storedToken();
  if (!token) { if (watchCode) spectate(watchCode); return; }
  socket.emit('resume_session', { token }, (res) => {
    if (res && res.ok) return showError(null);
    clearToken();
    if (watchCode) spectate(watchCode);
  });
});

function sessionEnded(code) {
  clearToken();
  watchCode = '';
  spectating = false;
  room = null;
  Game.stop();
  show('home');
  showError(code);
}
socket.on('session_replaced', () => sessionEnded('session_replaced'));
socket.on('room_closed', () => sessionEnded('room_closed'));

socket.on('room_update', (data) => {
  const before = room && room.code === data.code ? room.players : [];
  if (!before.length) sendPing();   // sala nueva: medir ya, sin esperar a los 2 s
  room = data;
  data.players.forEach((p) => { if (typeof p.ping === 'number' && p.id !== socket.id) pings[p.id] = p.ping; });
  setVisualTheme(data.theme);

  // Anunciar quién entra y quién sale.
  if (before.length) {
    const was = new Set(before.map((p) => p.id));
    const now = new Set(data.players.map((p) => p.id));
    data.players.filter((p) => !was.has(p.id)).forEach((p) => announce(t('announce_joined', { name: p.name })));
    before.filter((p) => !now.has(p.id)).forEach((p) => announce(t('announce_left', { name: p.name })));
  }

  if (data.status === 'lobby') {
    series = null;
    showError(null, 'lobby-error');
    renderLobby();
    show('lobby');
  } else if (data.status === 'finished') {
    renderResultsControls();
  } else {
    hudKey = '';   // el marcador refleja también quién está sin conexión
  }
});

socket.on('game_start', (data) => {
  stopReplay();   // si empieza otra ronda mientras se repetía la anterior, se corta (sin enseñar los resultados viejos)
  replayLog = [];
  hudKey = '';
  bannerText = '';
  zoneText = '';
  $('zone-note').hidden = true;
  sprintKey = '';
  sprintWasWaiting = false;
  sprintCooldown = data.sprintCooldown || 1;
  routeMode = Boolean(data.route);
  setVisualTheme(data.theme);
  $('toast').hidden = true;
  const inSeries = data.series > 1;
  $('round-info').textContent = inSeries ? t('round_info', { n: data.round, name: t(`series_name_${data.series}`) }) : '';
  showError(null, 'results-error');
  // La leyenda solo muestra los objetos propios del modo que se juega.
  // Bomba caliente usa los mismos objetos que Pasa la bomba.
  const legendMode = isCoinMode(data.mode) ? 'coinRush' : 'bomb';
  document.querySelectorAll('#screen-game .legend [data-mode]').forEach((li) => { li.hidden = li.dataset.mode !== legendMode; });
  const gameLegend = document.querySelector('#screen-game .legend');
  if (gameLegend) gameLegend.hidden = routeMode;
  spectating = Boolean(data.spectating);
  document.body.classList.toggle('projector', spectating && projector);
  $('btn-fullscreen').hidden = !spectating || !document.fullscreenEnabled;
  tutorial = data.tutorial && !spectating ? { done: new Set(), start: null } : null;
  renderTutorial();
  show('game');
  Game.start(data, socket.id, (input) => socket.emit('input', input));
  Sound.reset();
  renderHud({ mode: data.mode, players: data.players, bombs: [] });
  const twoBombs = !isCoinMode(data.mode) && data.bombCount > 1;
  const startText = data.spectating ? t('announce_spectating') : data.resumed ? t('announce_resumed')
    : (inSeries ? t('announce_round', { n: data.round }) : t(twoBombs ? 'announce_start_two' : 'announce_start'));
  // En el tutorial se anuncia también el primer paso (en el mismo aviso: uno nuevo taparía el anterior).
  announce(tutorial ? `${startText} ${t('announce_tutorial_step', { text: t('tutorial_step_move', Settings.keyVars()) })}` : startText);
});

// Cartel de la zona segura: cuenta atrás en el aviso previo y, después, cuántos pasos lleva. Solo toca el DOM si cambia.
let zoneText = '';
function renderZone(zone) {
  let text = '';
  if (zone) {
    if (zone.n) text = t('zone_warning', { n: Math.ceil(zone.t) });
    else if (zone.step >= zone.steps) text = t('zone_final');
    else if (zone.step > 0) text = t('zone_active', { step: zone.step, steps: zone.steps });
  }
  if (text === zoneText) return;
  zoneText = text;
  const note = $('zone-note');
  note.textContent = text;
  note.hidden = !text;
  note.classList.toggle('warn', !!(zone && zone.n));
}

// ---------- Repetición de la explosión final ----------
// Se guardan los estados y sucesos de los últimos REPLAY_KEEP_MS. Al acabar una partida de Pasa la bomba, antes de los
// resultados, se vuelven a dibujar a cámara lenta los REPLAY_BEFORE_MS previos a la última explosión, con la cámara en ella.
const REPLAY_KEEP_MS = 6000;
const REPLAY_BEFORE_MS = 4000;
const REPLAY_SLOW = 2;            // cámara lenta: el doble de lento
let replayLog = [];               // { at, kind: 'state' | 'event', data }
let replayTimers = [];
let replayDone = null;            // qué hacer al acabar (o saltar) la repetición

function recordReplay(kind, data) {
  if (replayDone) return;         // mientras se repite no se graba
  const at = performance.now();
  replayLog.push({ at, kind, data });
  let drop = 0;
  while (drop < replayLog.length && at - replayLog[drop].at > REPLAY_KEEP_MS) drop++;
  if (drop) replayLog.splice(0, drop);
}

function stopReplay() {
  replayTimers.forEach(clearTimeout);
  replayTimers = [];
  $('replay').hidden = true;
  document.body.classList.remove('replaying');
  document.removeEventListener('keydown', replayKey);
  Game.setFocus(null);
  const done = replayDone;
  replayDone = null;
  return done;
}

function skipReplay() {
  const done = stopReplay();
  if (done) done();
}

function replayKey(e) {
  if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); skipReplay(); }
}
$('btn-skip-replay').addEventListener('click', skipReplay);

// Devuelve true si hay repetición (y llamará a `done` al terminar); false si no hay nada que repetir.
function playReplay(done) {
  let boom = -1;
  for (let i = replayLog.length - 1; i >= 0; i--) if (replayLog[i].kind === 'event' && replayLog[i].data.type === 'explosion') { boom = i; break; }
  if (boom < 0) return false;
  const blast = replayLog[boom];
  const clip = replayLog.filter((item) => item.at >= blast.at - REPLAY_BEFORE_MS);
  const first = clip.findIndex((item) => item.kind === 'state');
  if (first < 0) return false;
  replayLog = [];
  replayDone = done;
  Game.setFocus({ x: blast.data.x, y: blast.data.y });
  $('replay').hidden = false;
  document.body.classList.add('replaying');
  document.addEventListener('keydown', replayKey);
  announce(t('announce_replay'));
  const start = clip[first].at;
  clip.slice(first).forEach((item, i) => {
    replayTimers.push(setTimeout(() => {
      if (item.kind === 'state') { Game.onState(item.data); if (i === 0) Game.snapPlayers(); renderHud(item.data); }
      else Game.onEvent(item.data);   // sin sonidos ni avisos: ya sonaron la primera vez
    }, (item.at - start) * REPLAY_SLOW));
  });
  const end = clip[clip.length - 1].at;
  replayTimers.push(setTimeout(skipReplay, (end - start) * REPLAY_SLOW + 1200));
  return true;
}

socket.on('state', (state) => {
  recordReplay('state', state);
  Game.onState(state);
  tutorialOnState(state);
  Sound.onState(state, socket.id);
  renderZone(state.zone);
  renderHud(state);
  renderBanner(state);
  renderSprint(state);
});

// Emotes rápidos: teclas 1 a 4 (también las del teclado numérico) durante la partida, solo jugadores (no espectadores)
// y no durante la repetición final. El servidor limita la frecuencia y lo reparte como game_event «emote».
const EMOTE_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
document.addEventListener('keydown', (e) => {
  const emote = EMOTE_KEYS[e.code];
  if (emote === undefined || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (screen !== 'game' || spectating || document.body.classList.contains('replaying')) return;
  socket.emit('emote', { emote });
});

socket.on('game_event', (event) => {
  recordReplay('event', event);
  Game.onEvent(event);
  tutorialOnEvent(event);
  const me = socket.id;
  Sound.onEvent(event, me);
  if (event.type === 'bomb' || event.type === 'pass') {
    const to = event.type === 'bomb' ? event.holder : event.to;
    // Bomba caliente: el pase lleva `delta` (segundos que ha perdido la bomba); se añade al aviso.
    const hot = event.delta ? ` ${t('hot_pass_delta', { n: -event.delta })}` : '';
    if (to === me) notify(t('announce_bomb_you') + hot);
    else if (event.from === me) notify(t('announce_passed', { name: playerById(to).name }) + hot);
    else announce(t('announce_bomb_other', { name: playerById(to).name }) + hot);
  } else if (event.type === 'explosion') {
    notify(event.id === me ? t('announce_out_you') : t('announce_out_other', { name: playerById(event.id).name }));
    if (event.effectType === 'frozen') announce(t('announce_freeze_bomb'));
    if (event.effectType === 'explosive') announce(t('announce_explosive_bomb'));
    if (event.bombType === 'mystery') announce(t('announce_mystery_bomb'));
  } else if (event.type === 'gadget' && event.by === me) {
    if (event.kind === 'swap') notify(event.with ? t('announce_swap', { name: playerById(event.with).name }) : t('announce_swap_none'));
    else notify(t(event.kind === 'clock' ? (event.delta > 0 ? 'announce_clock_up' : (event.delta < 0 ? 'announce_clock_down' : 'announce_clock_none')) : `announce_${event.kind}`, Settings.keyVars()));
  } else if (event.type === 'gadget' && event.kind === 'swap' && event.with === me) {
    notify(t('announce_swapped', { name: playerById(event.by).name }));
  } else if (event.type === 'zone_warn') {
    announce(t('announce_zone_warn', { n: event.seconds }));
  } else if (event.type === 'zone_shrink') {
    if (event.pushed.includes(me)) notify(t('announce_zone_pushed'));
    else announce(t('announce_zone_shrunk', { step: event.step, steps: event.steps }));
  } else if (event.type === 'emote') {
    announce(t('announce_emote', { name: event.by === me ? t('you') : playerById(event.by).name, emote: t(`emote_${event.emote}`) }));
  } else if (event.type === 'jump' && event.by === me) {
    notify(t('announce_jumped'));
  } else if (event.type === 'teleport' && event.by === me) {
    notify(t('announce_teleport'));
  } else if (event.type === 'coin' && event.by === me) {
    notify(t(event.value > 1 ? 'coin_collected_2' : 'coin_collected'));
  } else if (event.type === 'route_checkpoint' && event.by === me) {
    announce(t('announce_coin_checkpoint'));
  } else if (event.type === 'route_respawn' && event.by === me) {
    notify(t('announce_coin_fall'));
  } else if (event.type === 'route_finish' && event.by === me) {
    notify(t('announce_coin_finish', { n: event.coins }));
  }
});

socket.on('game_over', (result) => {
  // En Pasa la bomba, antes de los resultados, la repetición a cámara lenta de la última explosión.
  if (!isCoinMode(result.mode) && screen === 'game' && playReplay(() => showResults(result))) return;
  replayLog = [];
  showResults(result);
});

function showResults(result) {
  Game.stop();
  const winners = result.winners || [];
  let title = isCoinMode(result.mode)
    ? (winners.length > 1 ? t('coin_tie', { mode: t(MODE_NAMES[result.mode]) }) : t('coin_win', { name: result.winner, mode: t(MODE_NAMES[result.mode]) }))
    : (winners.length > 1 ? t('bomb_tie') : (result.winnerId === socket.id ? t('win_you') : t('win_other', { name: result.winner })));
  series = result.series;
  const myName = room ? playerById(socket.id).name : '';
  if (series.best > 1) {
    if (!series.over) title = t('round_result', { n: series.round, text: title });
    else if (series.winners.length > 1) title = t('series_tie', { name: series.winner });
    else title = series.winner === myName ? t('series_you') : t('series_other', { name: series.winner });
  }
  $('results-title').textContent = title;
  Sound.play(winners.includes(myName) ? 'win' : 'over');
  const byName = new Map((room ? room.players : []).map((p) => [p.name, p]));
  const statFields = isCoinMode(result.mode)
    ? [
      ['coins', 'stat_short_coins', '🪙'], ['survivalTime', 'stat_short_survival', '⏱️'],
      ['teleports', 'stat_short_teleports', '🌀'], ['boosts', 'stat_short_boosts', '⚡'],
      ['traps', 'stat_short_traps', '🪤'], ['distance', 'stat_short_distance', '👣'], ['wins', 'stat_short_wins', '🏆'],
    ]
    : [
      ['survivalTime', 'stat_short_survival', '⏱️'], ['bombsPassed', 'stat_short_bombs_passed', '📤'],
      ['eliminations', 'stat_short_eliminations', '💥'], ['teleports', 'stat_short_teleports', '🌀'],
      ['boosts', 'stat_short_boosts', '⚡'], ['traps', 'stat_short_traps', '🪤'],
      ['bombsReceived', 'stat_short_bombs_received', '💣'], ['distance', 'stat_short_distance', '👣'], ['wins', 'stat_short_wins', '🏆'],
    ];
  const primaryStats = statFields.slice(0, 4);
  const extraStats = statFields.slice(4);
  const addResultMetric = (container, [key, label, icon], stats) => {
    const tile = document.createElement('div');
    tile.className = 'result-metric';
    tile.setAttribute('role', 'group');
    const value = Number(stats[key]) || 0;
    const displayValue = key === 'survivalTime'
      ? `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`
      : (key === 'distance' ? Math.round(value) : value);
    tile.setAttribute('aria-label', `${t(label)}: ${displayValue}`);
    const iconEl = document.createElement('span');
    iconEl.className = 'result-metric-icon';
    iconEl.setAttribute('aria-hidden', 'true');
    iconEl.textContent = icon;
    const valueEl = document.createElement('strong');
    valueEl.className = 'result-metric-value';
    valueEl.textContent = displayValue;
    const labelEl = document.createElement('span');
    labelEl.className = 'result-metric-label';
    labelEl.textContent = t(label);
    tile.append(iconEl, valueEl, labelEl);
    container.append(tile);
  };
  $('result-stats').replaceChildren(...[...result.players].sort((a, b) => a.place - b.place).map((p) => {
    const row = playerItem({ ...(byName.get(p.name) || { index: 0 }), name: p.name }, '');
    row.classList.add('result-card');
    if (p.place === 1) row.classList.add('result-winner');
    const place = document.createElement('span');
    place.className = 'result-place';
    place.setAttribute('aria-hidden', 'true');
    place.textContent = p.place;
    row.prepend(place);
    const stats = (result.statistics || []).find((item) => item.name === p.name) || {};
    const metrics = document.createElement('div');
    metrics.className = 'result-metrics';
    primaryStats.forEach((field) => addResultMetric(metrics, field, stats));
    row.append(metrics);
    if (extraStats.length) {
      const more = document.createElement('details');
      more.className = 'result-more';
      const summary = document.createElement('summary');
      summary.textContent = t('results_more');
      const extra = document.createElement('div');
      extra.className = 'result-extra';
      extraStats.forEach((field) => addResultMetric(extra, field, stats));
      more.append(summary, extra);
      row.append(more);
    }
    return row;
  }));
  $('result-awards').replaceChildren(...(result.awards || []).map((award) => {
    const item = document.createElement('li');
    const titleEl = document.createElement('strong');
    const playerEl = document.createElement('span');
    titleEl.textContent = t(`award_${award.key}`);
    playerEl.textContent = award.player;
    item.append(titleEl, playerEl);
    return item;
  }));
  $('series-box').hidden = series.best === 1;
  if (series.best > 1) {
    $('series-heading').textContent = t('series_heading', { n: series.needed });
    $('series-scores').replaceChildren(...[...series.scores].sort((a, b) => b.wins - a.wins).map((s) => {
      const info = byName.get(s.name) || { index: 0 };
      const champion = series.over && series.winners.includes(s.name);
      return playerItem({ ...info, name: s.name }, [t('series_wins', { n: s.wins }), champion && t('series_champion')].filter(Boolean).join(' · '));
    }));
  }
  $('api-link').href = `api/games/${result.id}`;
  if (room) renderResultsControls();
  show('results');
  announce(title);
}

socket.on('disconnect', () => {
  room = null;
  Game.stop();
  show('home');
  showError('connection_lost');
});
