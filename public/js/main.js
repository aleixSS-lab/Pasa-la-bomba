'use strict';
// Conexión con el servidor y control de las pantallas (inicio, sala de espera, partida, resultados).

const socket = io();
const $ = (id) => document.getElementById(id);

let room = null;        // último estado de la sala recibido del servidor
let screen = 'home';
let hudKey = '';        // para no repintar el marcador si no ha cambiado nada
let bannerText = '';
let warned = false;     // aviso de «quedan 5 segundos» ya dado en esta bomba
let toastTimer = null;
let sprintCooldown = 1;  // segundos totales de esprint + recarga (los envía el servidor)
let sprintWasWaiting = false;
let sprintKey = '';

applyI18n();
document.querySelectorAll('img[data-icon]').forEach((img) => { img.src = Game.iconURL(img.dataset.icon); });

const setVisualTheme = (theme) => {
  document.body.dataset.theme = ['forest', 'desert', 'ruins'].includes(theme) ? theme : 'forest';
};
const homeTheme = () => document.querySelector('input[name="theme"]:checked')?.value || 'forest';
setVisualTheme(homeTheme());

function updateModeInstructions() {
  const coinRush = document.querySelector('input[name="mode"]:checked')?.value === 'coinRush';
  $('how-bomb').hidden = coinRush;
  $('how-coin').hidden = !coinRush;
}
document.querySelectorAll('input[name="mode"]').forEach((input) => input.addEventListener('change', updateModeInstructions));
document.querySelectorAll('input[name="theme"]').forEach((input) => input.addEventListener('change', () => setVisualTheme(input.value)));
updateModeInstructions();

// Recuperar el apodo de la última vez y el código si se entra con un enlace de invitación.
try { $('name').value = localStorage.getItem('bomba-name') || ''; } catch (e) { /* sin almacenamiento */ }
const invited = new URLSearchParams(location.search).get('sala');
if (invited) $('code').value = invited.toUpperCase().slice(0, 4);
$('name').focus();

// Si el máster ha abierto el juego con localhost, el enlace de invitación tiene que llevar
// la dirección del portátil en la red local; si no, en el PC del invitado apuntaría a sí mismo.
let shareOrigin = location.origin;
let shareNote = '';
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  shareNote = t('share_local_only');
  fetch('api/lan')
    .then((r) => r.json())
    .then((info) => {
      if (!info.addresses.length) return;
      shareOrigin = `${location.protocol}//${info.addresses[0]}:${location.port || info.port}`;
      shareNote = t('share_lan');
      if (room && room.status === 'lobby') renderLobby();
    })
    .catch(() => { /* se queda el enlace con localhost */ });
}

// ---------- Pantallas ----------

function show(name) {
  if (screen === name) return;
  screen = name;
  for (const s of ['home', 'lobby', 'game', 'results']) $(`screen-${s}`).hidden = s !== name;
  document.body.classList.toggle('playing', name === 'game');
  if (name === 'home') setVisualTheme(homeTheme());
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

function showError(code, target = 'error') {
  $(target).textContent = code ? t(`error_${code}`) : '';
}

// Crea una fila con la figura de color, el apodo y un texto extra.
function playerItem(p, extra) {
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
  name.textContent = p.name;
  li.append(symbol, name);
  if (extra) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = extra;
    li.append(tag);
  }
  if (p.id === socket.id) li.classList.add('me');
  return li;
}

const playerById = (id) => (room ? room.players.find((p) => p.id === id) : null) || { name: '', index: 0 };
const hostName = () => playerById(room.hostId).name;
const isHost = () => room && room.hostId === socket.id;

function renderLobby() {
  setVisualTheme(room.theme);
  $('lobby-code').textContent = room.code;
  $('lobby-theme').textContent = t(`map_${room.theme || 'forest'}`);
  document.querySelectorAll('#lobby-mode-picker input').forEach((input) => {
    input.checked = input.value === (room.mode || 'bomb');
    input.disabled = !isHost();
  });
  document.querySelectorAll('#lobby-map-picker input').forEach((input) => {
    input.checked = input.value === room.theme;
    input.disabled = !isHost();
  });
  const me = room.players.find((p) => p.id === socket.id);
  if (me) {
    $('lobby-shape').value = me.shape || Game.SHAPES[me.index % Game.SHAPES.length];
    $('lobby-color').value = me.color || Game.COLORS[me.index % Game.COLORS.length];
  }
  $('share-url').value = `${shareOrigin}${location.pathname}?sala=${room.code}`;
  $('share-note').textContent = shareNote;
  $('lobby-count').textContent = t('players_count', { n: room.players.length });
  $('lobby-players').replaceChildren(...room.players.map((p) => {
    const tags = [p.id === room.hostId && t('host'), p.id === socket.id && t('you')].filter(Boolean);
    return playerItem(p, tags.join(' · '));
  }));
  const enough = room.players.length >= 2;
  $('btn-start').hidden = !isHost();
  $('btn-start').disabled = !enough;
  $('lobby-status').textContent = !isHost()
    ? t('wait_host', { name: hostName() })
    : t(enough ? 'wait_ready' : 'wait_players');
}

// Marcador: en Coin Rush se ordena por monedas cada vez que llega una puntuación nueva.
function renderHud(state) {
  const players = [...state.players];
  const coinMode = state.mode === 'coinRush';
  if (coinMode) players.sort((a, b) => (b.coins || 0) - (a.coins || 0)
    || (playerById(a.id).index || 0) - (playerById(b.id).index || 0));
  const highScore = coinMode ? Math.max(0, ...players.map((p) => p.coins || 0)) : 0;
  const key = `${state.mode}|${state.bomb.holder}|${state.bomb.type}|${players.map((p) => `${p.id}${p.alive ? 1 : 0}${p.coins || 0}`).join()}`;
  if (key === hudKey) return;
  hudKey = key;
  $('hud').classList.toggle('coin-mode', coinMode);
  $('hud').setAttribute('aria-label', t(coinMode ? 'coin_leaderboard' : 'scoreboard'));
  let place = 0;
  let lastCoins = null;
  $('hud').replaceChildren(...players.map((s, index) => {
    if (coinMode && s.coins !== lastCoins) place = index + 1;
    lastCoins = s.coins;
    const hasBomb = s.id === state.bomb.holder;
    const extra = state.mode === 'coinRush'
      ? `${place === 1 ? t('podium_first') : t('podium_place', { n: place })} · ${t('coin_score', { n: s.coins || 0 })}`
      : (hasBomb ? t(`bomb_type_${state.bomb.type || 'standard'}`) : (s.alive ? '' : t('tag_out')));
    const li = playerItem({ ...playerById(s.id), id: s.id }, extra);
    li.classList.toggle('coin-leader', coinMode && highScore > 0 && (s.coins || 0) === highScore);
    li.classList.toggle('podium-first', coinMode && index === 0 && highScore > 0);
    li.classList.toggle('bomb', hasBomb);
    if (hasBomb) {
      const icon = document.createElement('img');
      icon.className = 'hud-icon';
      icon.src = Game.iconURL('bomb', state.bomb.type || 'standard');
      icon.alt = '';
      li.querySelector('.tag').before(icon);
    }
    li.classList.toggle('out', !s.alive);
    return li;
  }));
  $('hint').textContent = t(Game.isSpectator() ? 'spectator_hint' : 'controls_hint');
}

// Cartel superior con la cuenta atrás de la bomba.
function renderBanner(state) {
  if (state.mode === 'coinRush') {
    const text = t('coin_timer', { n: state.timeLeft || 0 });
    $('banner').textContent = text;
    $('banner').classList.remove('danger');
    bannerText = text;
    return;
  }
  const mine = state.bomb.holder === socket.id;
  let text;
  if (!state.bomb.holder) text = t('bomb_wait', { n: Math.ceil(state.bomb.pause) });
  else {
    const type = t(`bomb_type_${state.bomb.type || 'standard'}`);
    text = mine
      ? t('bomb_you_type', { type, n: Math.ceil(state.bomb.left) })
      : t('bomb_other_type', { name: playerById(state.bomb.holder).name, type, n: Math.ceil(state.bomb.left) });
  }
  if (text === bannerText) return;
  bannerText = text;
  $('banner').textContent = text;
  $('banner').classList.toggle('danger', mine);

  if (mine && !warned && state.bomb.left <= 5) {
    warned = true;
    announce(t('announce_5s'));
  }
}

// Indicador del esprint: listo, en uso o recargando, con una barra que se llena.
function renderSprint(state) {
  const me = state.players.find((p) => p.id === socket.id);
  const box = $('sprint');
  box.hidden = !me || !me.alive;
  if (box.hidden) return;
  const active = me.fx.includes('s');
  const wait = me.sw;
  const key = `${active}|${wait}`;
  if (key === sprintKey) return;
  sprintKey = key;
  let text;
  if (active) text = t('sprint_active');
  else if (wait > 0) text = t('sprint_wait', { n: Math.ceil(wait) });
  else text = t('sprint_ready');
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

function renderResultsControls() {
  $('btn-again').hidden = !isHost();
  $('results-status').textContent = isHost() ? '' : t('wait_host_again', { name: hostName() });
}

// ---------- Acciones del usuario ----------

function enterRoom(event, payload) {
  showError(null);
  const name = $('name').value.trim();
  if (!name) return showError('invalid_name');
  try { localStorage.setItem('bomba-name', name); } catch (e) { /* sin almacenamiento */ }
  socket.emit(event, { name, ...payload }, (res) => { if (!res.ok) showError(res.error); });
}

$('btn-create').addEventListener('click', () => {
  const theme = document.querySelector('input[name="theme"]:checked').value;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  enterRoom('create_room', { theme, mode });
});

document.querySelectorAll('#lobby-map-picker input').forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    socket.emit('set_theme', { theme: input.value }, (res) => {
      showError(res && res.ok ? null : (res && res.error), 'lobby-error');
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
  room = null;
  Game.stop();
  show('home');
}
$('btn-leave').addEventListener('click', leave);
$('btn-leave2').addEventListener('click', leave);
$('btn-again').addEventListener('click', () => socket.emit('back_to_lobby'));

// ---------- Mensajes del servidor ----------

socket.on('room_update', (data) => {
  const before = room && room.code === data.code ? room.players : [];
  room = data;
  setVisualTheme(data.theme);

  // Anunciar quién entra y quién sale.
  if (before.length) {
    const was = new Set(before.map((p) => p.id));
    const now = new Set(data.players.map((p) => p.id));
    data.players.filter((p) => !was.has(p.id)).forEach((p) => announce(t('announce_joined', { name: p.name })));
    before.filter((p) => !now.has(p.id)).forEach((p) => announce(t('announce_left', { name: p.name })));
  }

  if (data.status === 'lobby') {
    showError(null, 'lobby-error');
    renderLobby();
    show('lobby');
  } else if (data.status === 'finished') {
    renderResultsControls();
  }
});

socket.on('game_start', (data) => {
  hudKey = '';
  bannerText = '';
  sprintKey = '';
  sprintWasWaiting = false;
  sprintCooldown = data.sprintCooldown || 1;
  setVisualTheme(data.theme);
  $('toast').hidden = true;
  show('game');
  Game.start(data, socket.id, (input) => socket.emit('input', input));
  renderHud({ mode: data.mode, players: data.players, bomb: { holder: null, type: null } });
  announce(t('announce_start'));
});

socket.on('state', (state) => {
  Game.onState(state);
  renderHud(state);
  renderBanner(state);
  renderSprint(state);
});

socket.on('game_event', (event) => {
  Game.onEvent(event);
  const me = socket.id;
  if (event.type === 'bomb' || event.type === 'pass') {
    const to = event.type === 'bomb' ? event.holder : event.to;
    if (event.type === 'bomb') warned = false;
    if (to === me) notify(t('announce_bomb_you'));
    else if (event.from === me) notify(t('announce_passed', { name: playerById(to).name }));
    else announce(t('announce_bomb_other', { name: playerById(to).name }));
  } else if (event.type === 'explosion') {
    notify(event.id === me ? t('announce_out_you') : t('announce_out_other', { name: playerById(event.id).name }));
    if (event.effectType === 'frozen') announce(t('announce_freeze_bomb'));
    if (event.effectType === 'explosive') announce(t('announce_explosive_bomb'));
    if (event.bombType === 'mystery') announce(t('announce_mystery_bomb'));
  } else if (event.type === 'gadget' && event.by === me) {
    notify(t(`announce_${event.kind}`));
  } else if (event.type === 'teleport' && event.by === me) {
    notify(t('announce_teleport'));
  } else if (event.type === 'coin' && event.by === me) {
    notify(t('coin_collected'));
  }
});

socket.on('game_over', (result) => {
  Game.stop();
  const winners = result.winners || [];
  const title = result.mode === 'coinRush'
    ? (winners.length > 1 ? t('coin_tie') : t('coin_win', { name: result.winner }))
    : (winners.length > 1 ? t('bomb_tie') : (result.winnerId === socket.id ? t('win_you') : t('win_other', { name: result.winner })));
  $('results-title').textContent = title;
  const byName = new Map((room ? room.players : []).map((p) => [p.name, p]));
  $('ranking').replaceChildren(...result.players.map((p) => {
    const info = byName.get(p.name) || { index: 0 };
    return playerItem({ ...info, name: p.name }, t(p.place === 1 ? 'tag_winner' : (p.eliminated ? 'tag_out' : 'tag_winner')));
  }));
  $('result-stats').replaceChildren(...result.players.map((p) => {
    const row = playerItem({ ...(byName.get(p.name) || { index: 0 }), name: p.name }, '');
    const stats = (result.statistics || []).find((item) => item.name === p.name) || {};
    const metrics = document.createElement('span');
    metrics.className = 'result-metrics';
    const fields = result.mode === 'coinRush'
      ? [['coins', 'stat_coins'], ['survivalTime', 'stat_survival'], ['boosts', 'stat_boosts'], ['teleports', 'stat_teleports'], ['traps', 'stat_traps'], ['distance', 'stat_distance'], ['wins', 'stat_wins']]
      : [['survivalTime', 'stat_survival'], ['boosts', 'stat_boosts'], ['teleports', 'stat_teleports'], ['traps', 'stat_traps'], ['eliminations', 'stat_eliminations'], ['bombsPassed', 'stat_bombs_passed'], ['bombsReceived', 'stat_bombs_received'], ['distance', 'stat_distance'], ['wins', 'stat_wins']];
    metrics.textContent = fields.map(([key, label]) => t(label, { n: stats[key] || 0 })).join(' · ');
    row.append(metrics);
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
  $('api-link').href = `api/games/${result.id}`;
  if (room) renderResultsControls();
  show('results');
  announce(title);
});

socket.on('disconnect', () => {
  room = null;
  Game.stop();
  show('home');
  showError('connection_lost');
});
