'use strict';
// Servidor: sirve la web, gestiona salas y partidas por WebSocket y expone la API REST.

const express = require('express');
const http = require('http');
const os = require('os');
const crypto = require('crypto');
const path = require('path');
const { Server } = require('socket.io');
const CONFIG = require('./config');
const game = require('./game');

const PORT = process.env.PORT || 3000;
// Carpeta con el cliente (HTML, CSS, JS). Por defecto, la de al lado del servidor; PUBLIC_DIR permite
// ponerla en otro sitio (por ejemplo junto al .exe). Dentro del .exe, __dirname apunta al sistema de
// archivos virtual de pkg y la carpeta va incluida (ver «assets» en package.json).
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(__dirname, '..', 'public');
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_OPEN_ROOMS = 20;      // salas que devuelve como máximo GET /api/rooms
const PING_BROADCAST_MS = 2000; // cada cuánto se reparte a cada sala el ping de sus jugadores
const PING_MIN_GAP_MS = 500;    // un cliente no puede dar su ping más a menudo que esto
const EMOTE_COUNT = 4;          // emotes rápidos: 0 a 3 (las caras las dibuja el cliente)
const EMOTE_GAP_MS = 2000;      // como mucho un emote cada 2 s por jugador (lo que dura la burbuja)
const MAX_SPECTATORS = 8;   // espectadores por sala (no cuentan como jugadores)
const TOKEN_RE = /^[0-9a-f]{32}$/;   // forma del token de sesión (16 bytes aleatorios en hexadecimal)
const SERIES_OPTIONS = [1, 3, 5];   // partida única, al mejor de 3 o al mejor de 5
const winsNeeded = (best) => Math.floor(best / 2) + 1;   // rondas que hay que ganar para llevarse la serie

const rooms = new Map();    // código -> sala activa
const results = new Map();  // código -> resultado de la última partida terminada
const liveSockets = new Map(); // id -> socket conectado (para poder echar al socket anterior de un jugador que reconecta)
const sessions = new Map(); // token de sesión -> { code, id } del jugador al que pertenece (para reconectar tras refrescar)

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(PUBLIC_DIR));

// Endpoint que devuelve el estado de una partida y quién ha ganado.
app.get('/api/games/:id', (req, res) => {
  const id = String(req.params.id).toUpperCase();
  const room = rooms.get(id);
  const data = room ? summary(room) : results.get(id);
  if (!data) return res.status(404).json({ error: 'game_not_found' });
  res.json(data);
});

// Lista de salas abiertas para la pantalla de inicio. Solo salas en la sala de espera, públicas y con hueco.
// Nunca incluye apodos, ids de socket ni nada que no sea ya la configuración pública de la sala.
app.get('/api/rooms', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ rooms: openRooms().slice(0, MAX_OPEN_ROOMS).map(openRoomInfo), max: MAX_PLAYERS });
});

// Direcciones del portátil en la red local, para que el máster pueda invitar por IP en el plan B.
// Se descartan los adaptadores virtuales (VirtualBox, WSL, Hyper-V, VMware, Docker...) y las
// direcciones sin red (169.254.x.x); las de una red real van primero (192.168.x.x, 10.x, 172.16-31.x).
const VIRTUAL_ADAPTER = /virtual|vbox|vmware|vmnet|vethernet|hyper-v|wsl|docker|loopback|bluetooth|tailscale|zerotier|npcap|tap-/i;

function lanAddresses() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    if (VIRTUAL_ADAPTER.test(name)) continue;
    for (const net of list || []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      if (net.address.startsWith('169.254.') || net.address.startsWith('192.168.56.')) continue;
      found.push(net.address);
    }
  }
  const rank = (a) => (a.startsWith('192.168.') ? 0 : a.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(a) ? 2 : 3);
  return found.sort((a, b) => rank(a) - rank(b));
}

// Direcciones para invitar a otros jugadores desde este portátil (lo usa el enlace de invitación del cliente).
app.get('/api/lan', (req, res) => {
  res.json({ addresses: lanAddresses(), port: Number(PORT) });
});

// ---------- Utilidades de sala ----------

function newCode() {
  let code;
  do {
    code = Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

// Salas a las que se puede entrar desde la lista: esperando, públicas y con hueco. Las más llenas primero.
function openRooms() {
  return [...rooms.values()]
    .filter((r) => r.isPublic && !r.tutorial && r.status === 'lobby' && r.players.size < MAX_PLAYERS)
    .sort((a, b) => b.players.size - a.players.size);
}

function openRoomInfo(room) {
  return { code: room.code, mode: room.mode, theme: room.theme, coinLevel: room.coinLevel, mapSize: room.mapSize, series: room.series, players: room.players.size };
}

function cleanName(value) {
  if (typeof value !== 'string') return null;
  const name = value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 12);
  return name || null;
}

// Lo que ven los clientes de una sala.
function publicRoom(room) {
  return {
    code: room.code,
    theme: room.theme,
    mapSize: room.mapSize,
    coinLevel: room.coinLevel,
    mode: room.mode || 'bomb',
    series: room.series,
    hostId: room.hostId,
    status: room.status,
    isPublic: !!room.isPublic,
    players: [...room.players.values()].map(({ pingAt, ...p }) => p),
  };
}

// Estado de la serie (al mejor de 1, 3 o 5): rondas ganadas por cada jugador y, si ya la hay, quién la gana.
// Con empate en la última ronda pueden ganar la serie varios jugadores a la vez.
function seriesInfo(room) {
  return {
    best: room.series,
    round: room.round,
    needed: winsNeeded(room.series),
    over: room.seriesOver,
    winner: room.seriesOver ? room.seriesWinners.join(', ') : null,
    winners: room.seriesOver ? room.seriesWinners : [],
    scores: [...room.players.values()].map((p) => ({ name: p.name, wins: room.seriesWins.get(p.id) || 0 })),
  };
}

function resetSeries(room) {
  room.round = 0;
  room.seriesWins.clear();
  room.seriesWinners = [];
  room.seriesOver = false;
}

// Suma una victoria de serie a cada ganador de la ronda; la serie acaba cuando alguien llega a las necesarias.
function scoreSeriesRound(room, winnerIds) {
  if (room.series === 1) return;
  for (const id of winnerIds) room.seriesWins.set(id, (room.seriesWins.get(id) || 0) + 1);
  const best = Math.max(0, ...[...room.players.values()].map((p) => room.seriesWins.get(p.id) || 0));
  if (best < winsNeeded(room.series)) return;
  room.seriesOver = true;
  room.seriesWinners = [...room.players.values()].filter((p) => (room.seriesWins.get(p.id) || 0) === best).map((p) => p.name);
}

// Lo que devuelve la API REST. Los jugadores van ordenados por puesto: primero los vivos,
// después los eliminados empezando por el que más aguantó.
function summary(room) {
  const mode = room.mode || 'bomb';
  const list = [...room.players.values()].map((p) => {
    const inGame = room.game && room.game.players.get(p.id);
    const raw = inGame ? inGame.stats : {};
    return {
      id: p.id,
      name: p.name,
      bot: !!p.bot,
      alive: inGame ? inGame.alive : true,
      out: inGame ? inGame.outOrder : 0,
      coins: inGame ? inGame.coins : 0,
      stats: {
        survivalTime: Math.round((raw.survivalTime || 0) * 10) / 10,
        boosts: raw.boosts || 0,
        teleports: raw.teleports || 0,
        traps: raw.traps || 0,
        bombsPassed: raw.bombsPassed || 0,
        bombsReceived: raw.bombsReceived || 0,
        eliminations: raw.eliminations || 0,
        distance: Math.round((raw.distance || 0) / game.TILE),
        coins: inGame ? inGame.coins : 0,
        wins: p.wins || 0,
      },
    };
  });
  list.sort((a, b) => game.isCoinMode(mode)
    ? (b.coins - a.coins) || (b.stats.distance - a.stats.distance)
    : (Number(b.alive) - Number(a.alive)) || (b.out - a.out));
  let previousScore = null;
  let place = 0;
  const ranked = list.map((p, index) => {
    const score = game.isCoinMode(mode) ? p.coins : (p.alive ? Infinity : p.out);
    if (index === 0 || score !== previousScore) place = index + 1;
    previousScore = score;
    return { name: p.name, bot: p.bot, place, eliminated: !p.alive, coins: p.coins, stats: p.stats };
  });
  const awards = [];
  const awardMost = (key, getter) => {
    const eligible = list.filter((p) => getter(p) > 0);
    if (!eligible.length) return;
    const max = Math.max(...eligible.map(getter));
    eligible.filter((p) => getter(p) === max).forEach((p) => awards.push({ key, player: p.name }));
  };
  awardMost('fastest', (p) => p.stats.survivalTime > 0 ? p.stats.distance / p.stats.survivalTime : 0);
  awardMost('boostCollector', (p) => p.stats.boosts);
  awardMost('longestSurvival', (p) => p.stats.survivalTime);
  awardMost('teleporter', (p) => p.stats.teleports);
  awardMost('trapper', (p) => p.stats.traps);
  if (!game.isCoinMode(mode)) {
    awardMost('bombMagnet', (p) => p.stats.bombsReceived);
    const unlucky = list.filter((p) => !p.alive && p.out > 0).sort((a, b) => a.out - b.out)[0];
    if (unlucky) awards.push({ key: 'unlucky', player: unlucky.name });
  }
  return {
    id: room.code,
    status: room.status,  // lobby | playing | finished
    mode,
    theme: room.theme,
    mapSize: room.mapSize,
    bombSeconds: room.tutorial ? CONFIG.TUTORIAL_BOMB_SECONDS : CONFIG.BOMB_SECONDS,
    modeSeconds: CONFIG.COIN_RUSH_SECONDS,
    players: room.game ? ranked.map((p) => ({ name: p.name, bot: p.bot, place: p.place, eliminated: p.eliminated }))
      : list.map((p) => ({ name: p.name, bot: p.bot, place: null, eliminated: false })),
    statistics: room.game ? list.map((p) => ({ name: p.name, coins: p.coins, eliminated: !p.alive, place: ranked.find((r) => r.name === p.name).place, ...p.stats })) : [],
    eliminationOrder: list.filter((p) => !p.alive).sort((a, b) => a.out - b.out).map((p) => p.name),
    winner: room.winner,
    winners: room.winners || [],
    awards,
    series: seriesInfo(room),
  };
}

// Ficha de un jugador nuevo de la sala: primer hueco libre de color y forma.
function newPlayer(room, id, name, extra = {}) {
  const used = new Set([...room.players.values()].map((p) => p.index));
  let index = 0;
  while (used.has(index)) index++;
  return {
    id,
    name,
    index,
    wins: 0,
    // Estadísticas de la sala (sesión 45): se suman al acabar cada partida, solo en memoria, mientras siga en la sala.
    games: 0,        // partidas jugadas
    outs: 0,         // veces eliminado (le explotó una bomba)
    coinsTotal: 0,   // monedas recogidas en Coin Rush
    shape: game.SHAPES[index % game.SHAPES.length],
    color: game.SKIN_COLORS[index % game.SKIN_COLORS.length],
    ...extra,
  };
}

const humansIn = (room) => [...room.players.values()].filter((p) => !p.bot);

function addPlayer(room, socket, name) {
  room.players.set(socket.id, newPlayer(room, socket.id, name));
  // Token secreto de la sesión: solo lo recibe este jugador (nunca va en `room_update`) y sirve para volver a la sala.
  const token = crypto.randomBytes(16).toString('hex');
  room.tokens.set(socket.id, token);
  sessions.set(token, { code: room.code, id: socket.id });
  socket.join(room.code);
  socket.data.code = room.code;
  io.to(room.code).emit('room_update', publicRoom(room));
  return token;
}

// Cierra la sala: para la partida, los periodos de gracia y los tokens, y avisa a los espectadores.
function closeRoom(room) {
  clearInterval(room.timer);
  for (const timer of room.graceTimers.values()) clearTimeout(timer);
  for (const token of room.tokens.values()) sessions.delete(token);
  if (room.spectators.size) {
    io.to(room.code).emit('room_closed');
    for (const id of room.spectators.keys()) {
      const watcher = liveSockets.get(id);
      if (watcher) { watcher.leave(room.code); watcher.data.code = null; watcher.data.spectator = false; }
    }
  }
  rooms.delete(room.code);
}

// Saca a un jugador de la sala para siempre (se va, o se le acaba el periodo de gracia).
function dropPlayer(room, id) {
  clearTimeout(room.graceTimers.get(id));
  room.graceTimers.delete(id);
  sessions.delete(room.tokens.get(id));
  room.tokens.delete(id);
  room.players.delete(id);
  room.seriesWins.delete(id);
  if (room.game) room.game.players.delete(id);

  // Una sala sin personas se cierra aunque queden bots: sin nadie que mire, no tiene sentido seguir.
  const humans = humansIn(room);
  if (humans.length === 0) return closeRoom(room);
  // Si se va el máster, lo es la siguiente persona (nunca un bot).
  if (room.hostId === id) room.hostId = humans[0].id;
  io.to(room.code).emit('room_update', publicRoom(room));
}

// Salida voluntaria o cambio de sala: un jugador se va ya; un espectador, simplemente deja de mirar.
function removePlayer(socket) {
  const room = rooms.get(socket.data.code);
  if (!room) return;
  socket.leave(room.code);
  socket.data.code = null;
  if (room.spectators.delete(socket.id)) return;
  dropPlayer(room, socket.id);
}

// Un jugador pierde la conexión (refrescar la página, un corte de red): se conserva RECONNECT_GRACE_SECONDS.
// En partida su bola se queda quieta y no se elimina; si vuelve con su token, recupera su sitio.
function startGrace(room, id) {
  const player = room.players.get(id);
  if (!player || player.bot || room.graceTimers.has(id)) return;
  player.away = true;
  const inGame = room.game && room.game.players.get(id);
  if (inGame) inGame.input = { up: false, down: false, left: false, right: false, sprint: false, jump: false };
  room.graceTimers.set(id, setTimeout(() => {
    room.graceTimers.delete(id);
    if (rooms.get(room.code) === room && room.players.has(id)) dropPlayer(room, id);
  }, CONFIG.RECONNECT_GRACE_SECONDS * 1000));
  io.to(room.code).emit('room_update', publicRoom(room));
}

// Cambia el id de un jugador por el del socket nuevo en todos los sitios donde aparece (conservando el orden).
function renamePlayer(room, oldId, newId) {
  const rekey = (map) => {
    const entries = [...map.entries()].map(([key, value]) => [key === oldId ? newId : key, value]);
    map.clear();
    for (const [key, value] of entries) map.set(key, value);
  };
  rekey(room.players);
  room.players.get(newId).id = newId;
  rekey(room.seriesWins);
  rekey(room.tokens);
  if (room.hostId === oldId) room.hostId = newId;
  if (room.winnerId === oldId) room.winnerId = newId;
  if (room.game) {
    rekey(room.game.players);
    const inGame = room.game.players.get(newId);
    if (inGame) inGame.id = newId;
    for (const b of room.game.bombs) if (b.holderId === oldId) b.holderId = newId;
  }
}

// ---------- Partida ----------

// Lo que recibe un cliente al empezar la ronda y al volver a una partida en curso (reconexión o espectador).
function gameStartData(room) {
  return {
    tile: game.TILE,
    cols: room.game.cols,
    rows: room.game.rows,
    mapSize: room.mapSize,
    radius: room.game.route ? CONFIG.COIN_ROUTE_PLAYER_RADIUS + 4 : game.RADIUS,
    gadgetRadius: game.GADGET_RADIUS,
    theme: room.theme,
    mode: room.mode,
    coinLevel: room.coinLevel,
    route: room.game.route,
    series: room.series,
    round: room.round,
    modeSeconds: CONFIG.COIN_RUSH_SECONDS,
    magnetRadius: CONFIG.MAGNET_RADIUS * game.TILE, // para dibujar el alcance del imán
    coins: [...room.game.coins.values()],
    landmark: room.game.landmark,
    ponds: room.game.ponds,
    bombSeconds: room.tutorial ? CONFIG.TUTORIAL_BOMB_SECONDS : CONFIG.BOMB_SECONDS,
    tutorial: !!room.tutorial,          // «Aprender a jugar»: el cliente enseña los pasos
    bombCount: room.game.bombs.length,   // 1, o 2 con 6 o más jugadores
    sprintCooldown: CONFIG.SPRINT_SECONDS + CONFIG.SPRINT_COOLDOWN,
    walls: room.game.walls.map((row) => row.map((w) => (w ? '1' : '0')).join('')),
    gadgets: [...room.game.gadgets.values()],
    zone: game.zoneInfo(room.game),   // null hasta que la zona segura empieza a encogerse
    players: [...room.game.players.values()].map((p) => ({
      id: p.id, name: p.name, index: p.index, shape: p.shape, color: p.color,
      x: p.x, y: p.y, alive: p.alive, fx: game.effectsOf(room.game, p),
    })),
  };
}

function startGame(room) {
  room.game = game.createGame([...room.players.values()], room.theme, room.mode, room.mapSize, { tutorial: room.tutorial, coinLevel: room.coinLevel });
  room.status = 'playing';
  room.winner = null;
  room.winners = [];

  io.to(room.code).emit('game_start', gameStartData(room));

  room.timer = setInterval(() => tick(room), game.TICK_MS);
}

function tick(room) {
  const g = room.game;
  const { events, winnerId, winnerIds } = game.step(g, game.TICK_MS / 1000);
  for (const event of events) io.to(room.code).emit('game_event', event);

  io.to(room.code).emit('state', {
    mode: g.mode,
    zone: game.zoneInfo(g),
    timeLeft: game.isCoinMode(g.mode) ? Math.max(0, Math.ceil(CONFIG.COIN_RUSH_SECONDS - g.time)) : null,
    players: [...g.players.values()].map((p) => ({
      id: p.id, x: Math.round(p.x), y: Math.round(p.y), alive: p.alive, fx: game.effectsOf(g, p),
      sw: game.sprintWait(g, p),   // segundos para poder esprintar otra vez
      coins: p.coins,
      finished: !!p.routeFinished,
    })),
    // Una o dos bombas en juego, cada una con su portador y su tiempo.
    bombs: g.bombs.map((b) => ({
      holder: b.holderId,
      type: b.type,
      left: Math.max(0, Math.round(b.left * 10) / 10),
      pause: Math.max(0, Math.round(b.pause * 10) / 10),
    })),
  });

  if (winnerId !== null) {
    clearInterval(room.timer);
    room.status = 'finished';
    room.winners = (winnerIds || [winnerId]).map((id) => g.players.get(id)).filter(Boolean).map((p) => p.name);
    room.winners.forEach((name) => {
      const player = [...room.players.values()].find((p) => p.name === name);
      if (player) player.wins++;
    });
    for (const p of g.players.values()) {   // estadísticas de la sala: se acumulan partida a partida
      const member = room.players.get(p.id);
      if (!member) continue;
      member.games++;
      if (!p.alive) member.outs++;
      member.coinsTotal += p.stats.coins;
    }
    room.winner = room.winners.length > 1 ? room.winners.join(', ') : (room.winners[0] || '');
    room.winnerId = winnerId;
    scoreSeriesRound(room, (winnerIds || [winnerId]).filter((id) => g.players.has(id)));
    results.set(room.code, summary(room));
    if (results.size > 100) results.delete(results.keys().next().value);
    io.to(room.code).emit('game_over', { ...summary(room), winnerId });
    io.to(room.code).emit('room_update', publicRoom(room));
  }
}

// ---------- Eventos de los clientes ----------

io.on('connection', (socket) => {
  liveSockets.set(socket.id, socket);
  const reply = (ack, data) => typeof ack === 'function' && ack(data);
  const myRoom = () => rooms.get(socket.data.code);

  // Crea una sala nueva con el socket como máster (la usan create_room y quick_match).
  const openNewRoom = (name, theme, mode, isPublic, coinLevel = 1) => {
    const level = Math.max(1, Math.min(CONFIG.COIN_RUSH_LEVEL_COUNT, Math.floor(Number(coinLevel) || 1)));
    const room = {
      code: newCode(), theme, mode, coinLevel: level, mapSize: CONFIG.DEFAULT_MAP_SIZE, hostId: socket.id, status: 'lobby', isPublic,
      players: new Map(), game: null, timer: null, winner: null, winners: [],
      series: 1, round: 0, seriesWins: new Map(), seriesWinners: [], seriesOver: false, nextBotId: 1,
      winnerId: null, tokens: new Map(), graceTimers: new Map(), spectators: new Map(),
    };
    rooms.set(room.code, room);
    const token = addPlayer(room, socket, name);
    return { room, token };
  };
  const themeOf = (data) => (game.MAP_THEMES.includes(data && data.theme) ? data.theme : 'forest');
  const modeOf = (data) => (game.GAME_MODES.includes(data && data.mode) ? data.mode : 'bomb');

  socket.on('create_room', (data, ack) => {
    const name = cleanName(data && data.name);
    if (!name) return reply(ack, { ok: false, error: 'invalid_name' });
    removePlayer(socket);
    // Por defecto la sala es privada: solo se entra con el código.
    const { room, token } = openNewRoom(name, themeOf(data), modeOf(data), !!data && data.public === true, data && data.coinLevel);
    reply(ack, { ok: true, code: room.code, token });
  });

  // «Aprender a jugar»: sala privada solo para quien la crea, con un bot, en el mapa pequeño y en Pasa la bomba.
  // La partida empieza al momento. Nadie más puede unirse ni mirarla (para los demás, la sala no existe).
  socket.on('start_tutorial', (data, ack) => {
    const name = cleanName(data && data.name);
    if (!name) return reply(ack, { ok: false, error: 'invalid_name' });
    removePlayer(socket);
    const { room, token } = openNewRoom(name, themeOf(data), 'bomb', false);
    room.tutorial = true;
    room.mapSize = 'small';
    const id = `bot-${room.nextBotId++}`;
    room.players.set(id, newPlayer(room, id, 'Bot 1', { bot: true }));
    resetSeries(room);
    room.round = 1;
    startGame(room);
    reply(ack, { ok: true, code: room.code, token });
  });

  // «Partida rápida»: entra en la sala abierta más llena en la que el apodo esté libre o, si no hay ninguna, crea una pública.
  socket.on('quick_match', (data, ack) => {
    const name = cleanName(data && data.name);
    if (!name) return reply(ack, { ok: false, error: 'invalid_name' });
    removePlayer(socket);
    const free = openRooms().find((r) => ![...r.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase()));
    if (free) {
      const token = addPlayer(free, socket, name);
      return reply(ack, { ok: true, code: free.code, created: false, token });
    }
      const { room, token } = openNewRoom(name, themeOf(data), modeOf(data), true, data && data.coinLevel);
    reply(ack, { ok: true, code: room.code, created: true, token });
  });

  socket.on('join_room', (data, ack) => {
    const name = cleanName(data && data.name);
    if (!name) return reply(ack, { ok: false, error: 'invalid_name' });
    const code = typeof (data && data.code) === 'string' ? data.code.trim().toUpperCase() : '';
    const room = rooms.get(code);
    if (!room || (room.tutorial && !room.players.has(socket.id))) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.players.has(socket.id)) return reply(ack, { ok: true, code, token: room.tokens.get(socket.id) });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (room.players.size >= MAX_PLAYERS) return reply(ack, { ok: false, error: 'room_full' });
    const taken = [...room.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase());
    if (taken) return reply(ack, { ok: false, error: 'name_taken' });
    removePlayer(socket);
    const token = addPlayer(room, socket, name);
    reply(ack, { ok: true, code, token });
  });

  // Volver a la sala tras refrescar la página o perder la conexión, con el token que se recibió al entrar.
  // Solo quien conoce el token (aleatorio y nunca publicado) recupera ese jugador; si su socket anterior
  // seguía conectado (pestaña duplicada, o la desconexión aún no se había notado), se le quita el sitio.
  socket.on('resume_session', (data, ack) => {
    const token = data && data.token;
    if (typeof token !== 'string' || !TOKEN_RE.test(token)) return reply(ack, { ok: false, error: 'invalid_session' });
    const session = sessions.get(token);
    const room = session && rooms.get(session.code);
    if (!room || !room.players.has(session.id)) {
      sessions.delete(token);
      return reply(ack, { ok: false, error: 'session_expired' });
    }
    if (session.id === socket.id) return reply(ack, { ok: true, code: room.code });   // ya es este socket
    removePlayer(socket);   // por si este socket estaba en otra sala
    const old = liveSockets.get(session.id);
    if (old) {
      old.leave(room.code);
      old.data.code = null;
      old.emit('session_replaced');
    }
    clearTimeout(room.graceTimers.get(session.id));
    room.graceTimers.delete(session.id);
    delete room.players.get(session.id).away;
    renamePlayer(room, session.id, socket.id);
    session.id = socket.id;
    socket.join(room.code);
    socket.data.code = room.code;
    io.to(room.code).emit('room_update', publicRoom(room));
    if (room.status === 'playing') socket.emit('game_start', { ...gameStartData(room), resumed: true });
    else if (room.status === 'finished') socket.emit('game_over', { ...summary(room), winnerId: room.winnerId });
    reply(ack, { ok: true, code: room.code });
  });

  // Entrar a una sala en curso solo para mirar: recibe la partida como los jugadores, pero no juega ni cuenta en la sala.
  socket.on('spectate_room', (data, ack) => {
    const code = typeof (data && data.code) === 'string' ? data.code.trim().toUpperCase() : '';
    const room = rooms.get(code);
    if (!room || room.tutorial) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.players.has(socket.id) || room.spectators.has(socket.id)) return reply(ack, { ok: true, code });
    if (room.status !== 'playing') return reply(ack, { ok: false, error: 'game_not_in_progress' });
    if (room.spectators.size >= MAX_SPECTATORS) return reply(ack, { ok: false, error: 'spectators_full' });
    removePlayer(socket);
    room.spectators.set(socket.id, true);
    socket.join(room.code);
    socket.data.code = room.code;
    socket.emit('room_update', publicRoom(room));
    socket.emit('game_start', { ...gameStartData(room), spectating: true });
    reply(ack, { ok: true, code });
  });

  socket.on('start_game', (ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (room.players.size < (game.isCoinMode(room.mode) ? 1 : MIN_PLAYERS)) return reply(ack, { ok: false, error: 'need_players' });
    resetSeries(room);
    room.round = 1;
    startGame(room);
    reply(ack, { ok: true });
  });

  // El máster añade o quita bots (jugadores del servidor) en la sala de espera. Cuentan como jugadores.
  socket.on('add_bot', (ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (room.players.size >= MAX_PLAYERS) return reply(ack, { ok: false, error: 'room_full' });
    const names = new Set([...room.players.values()].map((p) => p.name.toLowerCase()));
    let n = 1;
    while (names.has(`bot ${n}`)) n++;
    const id = `bot-${room.nextBotId++}`;
    room.players.set(id, newPlayer(room, id, `Bot ${n}`, { bot: true }));
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  socket.on('remove_bot', (ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    const bots = [...room.players.values()].filter((p) => p.bot);
    if (!bots.length) return reply(ack, { ok: false, error: 'no_bots' });
    const last = bots[bots.length - 1];
    room.players.delete(last.id);
    room.seriesWins.delete(last.id);
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  // El máster elige en la sala de espera si se juega una partida única o al mejor de 3 o de 5.
  socket.on('set_series', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (!SERIES_OPTIONS.includes(data && data.best)) return reply(ack, { ok: false, error: 'invalid_series' });
    room.series = data.best;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  // Siguiente ronda de una serie que todavía no tiene ganador (solo el máster).
  socket.on('next_round', (ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'finished' || room.series === 1 || room.seriesOver) {
      return reply(ack, { ok: false, error: 'no_next_round' });
    }
    if (room.players.size < (game.isCoinMode(room.mode) ? 1 : MIN_PLAYERS)) return reply(ack, { ok: false, error: 'need_players' });
    room.round++;
    startGame(room);
    reply(ack, { ok: true });
  });

  socket.on('set_theme', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (!game.MAP_THEMES.includes(data && data.theme)) return reply(ack, { ok: false, error: 'invalid_theme' });
    room.theme = data.theme;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  // El máster elige en la sala de espera el tamaño del mapa (pequeño, normal o grande). Se conserva al volver a la sala.
  socket.on('set_map_size', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (!data || typeof data.size !== 'string' || !game.MAP_SIZES.includes(data.size)) {
      return reply(ack, { ok: false, error: 'invalid_map_size' });
    }
    room.mapSize = data.size;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  socket.on('set_game_mode', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (!game.GAME_MODES.includes(data && data.mode)) return reply(ack, { ok: false, error: 'invalid_mode' });
    room.mode = data.mode;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  socket.on('set_coin_level', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    const level = data && data.level;
    if (!Number.isInteger(level) || level < 1 || level > CONFIG.COIN_RUSH_LEVEL_COUNT) {
      return reply(ack, { ok: false, error: 'invalid_coin_level' });
    }
    room.coinLevel = level;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  // El máster marca su sala como pública (sale en la lista de salas abiertas) o privada (solo con código).
  socket.on('set_visibility', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.hostId !== socket.id) return reply(ack, { ok: false, error: 'not_host' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    if (!data || typeof data.public !== 'boolean') return reply(ack, { ok: false, error: 'invalid_visibility' });
    room.isPublic = data.public;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  // Ping: el cliente envía `ping` con su hora, el servidor contesta `pong` con la misma hora, el cliente mide
  // la ida y vuelta y envía `latency` con los milisegundos; el servidor lo reparte a la sala con `pings`.
  socket.on('ping', (sent) => socket.emit('pong', typeof sent === 'number' ? sent : null));
  socket.on('latency', (data) => {
    const room = myRoom();
    const player = room && room.players.get(socket.id);
    const ms = data && data.ms;
    if (!player || typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return;
    const now = Date.now();
    if (now - (player.pingAt || 0) < PING_MIN_GAP_MS) return;
    player.pingAt = now;
    player.ping = Math.min(Math.round(ms), 9999);
  });

  socket.on('customize_player', (data, ack) => {
    const room = myRoom();
    if (!room) return reply(ack, { ok: false, error: 'room_not_found' });
    if (room.status !== 'lobby') return reply(ack, { ok: false, error: 'game_in_progress' });
    const player = room.players.get(socket.id);
    const shape = data && data.shape;
    const color = typeof (data && data.color) === 'string' ? data.color.toLowerCase() : '';
    if (!player || !game.SHAPES.includes(shape) || !/^#[0-9a-f]{6}$/.test(color)) {
      return reply(ack, { ok: false, error: 'invalid_skin' });
    }
    player.shape = shape;
    player.color = color;
    io.to(room.code).emit('room_update', publicRoom(room));
    reply(ack, { ok: true });
  });

  socket.on('back_to_lobby', () => {
    const room = myRoom();
    if (!room || room.hostId !== socket.id || room.status !== 'finished') return;
    room.status = 'lobby';
    room.game = null;
    resetSeries(room);   // volver a la sala cierra la serie: el formato se mantiene, las victorias no
    io.to(room.code).emit('room_update', publicRoom(room));
  });

  socket.on('input', (data) => {
    const room = myRoom();
    const player = room && room.status === 'playing' && room.game.players.get(socket.id);
    if (!player || !data || typeof data !== 'object') return;
    // El esprint es una petición: se guarda hasta que el bucle la atiende, aunque llegue otro mensaje antes.
    const sprint = !!data.sprint || player.input.sprint;
    // Salto: en el mapa es el salto guardado, una petición que se guarda hasta que el bucle la atiende (igual que el
    // esprint); en las rutas de plataformas es una tecla que se mantiene pulsada, así que vale lo último que llega.
    const jump = room.game.route ? !!data.jump : (!!data.jump || player.input.jump);
    player.input = { up: !!data.up, down: !!data.down, left: !!data.left, right: !!data.right, sprint, jump };
  });

  // Emotes rápidos (teclas 1 a 4): un menú fijo de cuatro caras, nunca texto libre (no es un chat). Solo jugadores
  // de una partida en curso (también eliminados; los espectadores no) y como mucho uno cada EMOTE_GAP_MS.
  socket.on('emote', (data) => {
    const room = myRoom();
    const player = room && room.status === 'playing' && room.players.get(socket.id);
    const emote = data && data.emote;
    if (!player || !Number.isInteger(emote) || emote < 0 || emote >= EMOTE_COUNT) return;
    const now = Date.now();
    if (now - (player.emoteAt || 0) < EMOTE_GAP_MS) return;
    player.emoteAt = now;
    io.to(room.code).emit('game_event', { type: 'emote', by: socket.id, emote });
  });

  socket.on('leave_room', () => removePlayer(socket));
  socket.on('disconnect', () => {
    liveSockets.delete(socket.id);
    const room = myRoom();
    if (room && room.players.has(socket.id)) startGrace(room, socket.id);   // jugador: se le guarda el sitio unos segundos
    else removePlayer(socket);                                              // espectador o sin sala
  });
});

// Cada pocos segundos, cada sala recibe el ping de sus jugadores (solo personas que ya lo han medido).
function broadcastPings() {
  for (const room of rooms.values()) {
    const pings = {};
    for (const p of room.players.values()) if (!p.bot && typeof p.ping === 'number') pings[p.id] = p.ping;
    if (Object.keys(pings).length) io.to(room.code).emit('pings', pings);
  }
}
setInterval(broadcastPings, PING_BROADCAST_MS).unref();

// ---------- Arranque ----------

function start(port = PORT) {
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (require.main === module) {
  start().then(() => {
    console.log(`\nPasa la bomba en marcha:`);
    console.log(`  En este portátil:  http://localhost:${PORT}`);
    for (const address of lanAddresses()) console.log(`  En la red local:   http://${address}:${PORT}`);
    console.log('\nSi otro PC no puede entrar por esa dirección, el cortafuegos de Windows está bloqueando Node.js:');
    console.log('permítelo para redes privadas (Windows lo pregunta la primera vez) o usa start.bat (túnel) o la web de Render.');
    console.log('\nPulsa Ctrl+C para parar el servidor.\n');
  });
}

module.exports = { start, io, server, lanAddresses };
