'use strict';
// Lógica del juego, sin nada de red: mapa aleatorio, movimiento, bomba, gadgets y victoria.

const CONFIG = require('./config');

const TILE = 40;          // tamaño de una casilla en píxeles
const RADIUS = 12;        // radio del jugador
const GADGET_RADIUS = 13;
const SPEED = 220;        // píxeles por segundo
const TICK_MS = 50;       // el servidor avanza 20 veces por segundo
const GADGET_TYPES = ['trap', 'gum', 'boost'];
const MAP_THEMES = ['forest', 'desert', 'ruins', 'beach', 'jungle'];
// En la playa, el mar ocupa las últimas columnas: desde el 65 % del ancho (columna 26 de 40 en el mapa Normal).
const BEACH_SHORE_FRACTION = 26 / 40;
const beachShoreCol = (cols) => Math.round(cols * BEACH_SHORE_FRACTION);
// hotBomb: Pasa la bomba con −1 s en cada pase; coinRoutes: rutas de plataformas con monedas (sin mapa de casillas)
const GAME_MODES = ['bomb', 'coinRush', 'hotBomb', 'coinRoutes'];
// Modos en los que se juega por monedas (gana quien más tenga al acabar) y no hay bomba.
const isCoinMode = (mode) => mode === 'coinRush' || mode === 'coinRoutes';
const COIN_ROUTE_THEMES = ['ruins', 'forest', 'crystal', 'desert', 'jungle', 'volcano', 'swamp', 'sky', 'temple', 'night'];
const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'pentagon'];
const SKIN_COLORS = ['#ff6b6b', '#4dabf7', '#69db7c', '#f783ac', '#da77f2', '#ff922b', '#38d9a9', '#f1f3f5'];

const POND_LAYOUTS = {
  forest: [
    { x: 8, y: 7, rx: 50, ry: 34, shape: 'oval' },
    { x: 32, y: 7, rx: 72, ry: 44, shape: 'lobed' },
    { x: 8, y: 23, rx: 42, ry: 42, shape: 'round' },
    { x: 32, y: 23, rx: 62, ry: 32, shape: 'bean' },
  ],
  desert: [
    { x: 8, y: 7, rx: 38, ry: 29, shape: 'round' },
    { x: 32, y: 7, rx: 68, ry: 35, shape: 'bean' },
    { x: 8, y: 23, rx: 55, ry: 30, shape: 'oval' },
    { x: 32, y: 23, rx: 42, ry: 42, shape: 'lobed' },
  ],
  ruins: [
    { x: 8, y: 7, rx: 62, ry: 36, shape: 'stepped' },
    { x: 32, y: 7, rx: 44, ry: 44, shape: 'round' },
    { x: 8, y: 23, rx: 74, ry: 34, shape: 'oval' },
    { x: 32, y: 23, rx: 48, ry: 30, shape: 'bean' },
  ],
  beach: [
    { x: 6, y: 7, rx: 20, ry: 16, shape: 'round' },
    { x: 17, y: 8, rx: 23, ry: 14, shape: 'oval' },
    { x: 8, y: 22, rx: 17, ry: 20, shape: 'lobed' },
    { x: 18, y: 21, rx: 22, ry: 15, shape: 'bean' },
  ],
  jungle: [
    { x: 8, y: 7, rx: 25, ry: 18, shape: 'round' },
    { x: 31, y: 7, rx: 29, ry: 17, shape: 'bean' },
    { x: 8, y: 23, rx: 23, ry: 20, shape: 'lobed' },
    { x: 31, y: 23, rx: 26, ry: 16, shape: 'oval' },
  ],
};

const MAP_SIZES = Object.keys(CONFIG.MAP_SIZES);
// Las posiciones de los estanques de abajo están pensadas para el mapa Normal (40×30) y se escalan a los demás tamaños.
const BASE_COLS = 40;
const BASE_ROWS = 30;

const rand = (n) => Math.floor(Math.random() * n);

// Diez rutas laterales de plataformas. Todos los datos son del servidor para que quien juega no pueda
// alterar las colisiones ni el lugar de las monedas desde el navegador.
function createCoinRoute(level) {
  const index = Math.max(1, Math.min(CONFIG.COIN_RUSH_LEVEL_COUNT, Math.floor(Number(level) || 1))) - 1;
  const width = 4640;
  const height = 620;
  const floorY = 500;
  const platforms = [];
  const coins = [];
  const decor = [];
  let coinId = 0;
  for (let section = 0; section < 16; section++) {
    const x = section * 290;
    const gap = section % 5 === 3 || (section + index) % 7 === 5 ? 82 : 34;
    const groundWidth = 290 - gap;
    platforms.push({ x, y: floorY, w: groundWidth, h: height - floorY, kind: 'ground' });

    // Cajones, columnas y rocas que obligan a saltar en vez de caminar en línea recta.
    if (section > 0 && section < 15 && (section + index) % 3 !== 1) {
      const obstacleWidth = 36 + ((section + index) % 3) * 9;
      const obstacleHeight = 32 + ((section * 2 + index) % 2) * 16;
      const obstacleX = x + 158;
      if (obstacleX + obstacleWidth < x + groundWidth - 8) {
        platforms.push({ x: obstacleX, y: floorY - obstacleHeight, w: obstacleWidth, h: obstacleHeight, kind: 'block' });
      }
    }

    // Escalones flotantes y arcos de monedas que invitan a variar la altura del salto.
    const ledgeX = x + 68 + ((section + index) % 2) * 24;
    const ledgeY = floorY - 62 - ((section + index) % 3) * 18;
    platforms.push({ x: ledgeX, y: ledgeY, w: 96, h: 18, kind: 'ledge' });
    for (let coin = 0; coin < 3; coin++) {
      const coinX = ledgeX + 18 + coin * 30;
      const arc = coin === 1 ? 18 : 0;
      coins.push({ id: coinId++, x: coinX, y: ledgeY - 25 - arc, value: 1 });
    }
    if (section % 2 === 0 && x + 240 < x + groundWidth - 10) {
      coins.push({ id: coinId++, x: x + 244, y: floorY - 31, value: 1 });
    }

    const type = index === 0
      ? ['stalactite', 'pillar', 'crystal', 'torch', 'rubble'][(section * 3 + index) % 5]
      : ['tree', 'crystal', 'fern', 'torch', 'arch', 'mushroom'][(section * 3 + index) % 6];
    decor.push({ x: x + 42, y: 120 + ((section * 53 + index * 29) % 130), type, seed: section + index * 17 });
    decor.push({ x: x + 222, y: 170 + ((section * 37 + index * 41) % 110), type: index === 0 ? 'stalactite' : type, seed: section * 5 + index });
  }
  return {
    level: index + 1,
    theme: COIN_ROUTE_THEMES[index],
    width, height, floorY,
    playerHeight: CONFIG.COIN_ROUTE_PLAYER_HEIGHT,
    startX: 58,
    goalX: width - 58,
    checkpoints: Array.from({ length: 5 }, (_, i) => 58 + i * 900),
    platforms, coins, decor,
  };
}

// Genera muros aleatorios y devuelve también las casillas libres alcanzables.
// Si el mapa queda demasiado partido, se descarta y se genera otro.
function generateMap(theme, sizeName) {
  const size = CONFIG.MAP_SIZES[sizeName];
  const { cols, rows } = size;
  const clearance = size.landmarkClearance;
  const layouts = {
    forest: { blocks: 45, minSize: 1, sizeRange: 3 },
    desert: { blocks: 52, minSize: 2, sizeRange: 3 },
    ruins: { blocks: 58, minSize: 1, sizeRange: 2 },
    beach: { blocks: 35, minSize: 2, sizeRange: 2 },
    jungle: { blocks: 58, minSize: 1, sizeRange: 3 },
  };
  const layout = layouts[theme] || layouts.forest;
  const blocks = Math.round(layout.blocks * (cols * rows) / (BASE_COLS * BASE_ROWS));   // muros en proporción al área
  const landmarkCellX = Math.floor(cols / 2);
  const landmarkCellY = Math.floor(rows / 2);
  // Los estanques cambian de sitio con el tamaño del mapa y su radio con `pondScale` (en Normal no cambia nada).
  const outerPonds = (POND_LAYOUTS[theme] || POND_LAYOUTS.forest).map((pond, i) => ({
    id: `pond-${i}`,
    x: (Math.round(pond.x * cols / BASE_COLS) + 0.5) * TILE,
    y: (Math.round(pond.y * rows / BASE_ROWS) + 0.5) * TILE,
    rx: pond.rx * size.pondScale,
    ry: pond.ry * size.pondScale,
    shape: pond.shape,
  }));
  const centerPond = {
    id: 'pond-center',
    x: (landmarkCellX + 0.5) * TILE,
    y: (landmarkCellY + 0.5) * TILE,
    rx: (({ desert: 67, ruins: 57, beach: 24, jungle: 48 })[theme] || 65) * size.pondScale,
    ry: (({ desert: 38, ruins: 37, beach: 17, jungle: 35 })[theme] || 42) * size.pondScale,
    shape: 'oval',
    landmark: true,
  };
  const ponds = [centerPond, ...outerPonds];
  const nearPond = (x, y) => ponds.some((pond) =>
    Math.abs(x - pond.x / TILE + 0.5) <= Math.ceil(pond.rx / TILE) + 1
    && Math.abs(y - pond.y / TILE + 0.5) <= Math.ceil(pond.ry / TILE) + 1);
  for (;;) {
    const shoreCol = beachShoreCol(cols);
    const walls = Array.from({ length: rows }, (_, y) =>
      Array.from({ length: cols }, (_, x) => x === 0 || y === 0 || x === cols - 1 || y === rows - 1
        || (theme === 'beach' && x >= shoreCol)));

    for (let i = 0; i < blocks; i++) {
      const w = layout.minSize + rand(layout.sizeRange);
      const h = layout.minSize + rand(layout.sizeRange);
      const maxStart = theme === 'beach' ? shoreCol - w : cols - 1 - w;
      const x0 = 1 + rand(maxStart);
      const y0 = 1 + rand(rows - 1 - h);
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const nearLandmark = Math.abs(x - landmarkCellX) <= clearance
          && Math.abs(y - landmarkCellY) <= clearance;
        if (!nearLandmark && !nearPond(x, y)) walls[y][x] = true;
      }
    }

    const free = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!walls[y][x]) free.push([x, y]);

    // Relleno por inundación desde una casilla libre cualquiera.
    const start = free[rand(free.length)];
    const seen = new Set([start[1] * cols + start[0]]);
    const reachable = [start];
    for (let i = 0; i < reachable.length; i++) {
      const [x, y] = reachable[i];
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const key = ny * cols + nx;
        if (!walls[ny][nx] && !seen.has(key)) {
          seen.add(key);
          reachable.push([nx, ny]);
        }
      }
    }

    const everyPondReachable = ponds.every((pond) => {
      const x = Math.floor(pond.x / TILE);
      const y = Math.floor(pond.y / TILE);
      return seen.has(y * cols + x);
    });
    if (reachable.length >= free.length * 0.9 && everyPondReachable) {
      const placementCells = reachable.filter(([x, y]) =>
        (Math.abs(x - landmarkCellX) > clearance || Math.abs(y - landmarkCellY) > clearance)
        && !nearPond(x, y));
      return {
        walls,
        cols,
        rows,
        reachable: placementCells,
        landmark: { x: (landmarkCellX + 0.5) * TILE, y: (landmarkCellY + 0.5) * TILE },
        ponds,
      };
    }
  }
}

const center = ([x, y]) => ({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 });
const alivePlayers = (game) => [...game.players.values()].filter((p) => p.alive);

function addGadget(game, type, pos) {
  const gadget = { id: game.nextGadgetId++, type, x: pos.x, y: pos.y };
  game.gadgets.set(gadget.id, gadget);
  return gadget;
}

// Cuántos objetos de un tipo hay en un mapa con `free` casillas libres: `per100` por cada 100 casillas, corregido según
// el tema (`THEME_DENSITY`, para que el mapa Normal de cada tema quede como antes). Nunca menos de uno.
function itemCount(per100, free, theme) {
  return Math.max(1, Math.round(per100 * (free / 100) * (CONFIG.THEME_DENSITY[theme] || 1)));
}

// Gadgets de la partida: los tres de siempre y el hielo en los dos modos y, según el modo, sus objetos propios
// (lupa, escudo, reloj e intercambio en Pasa la bomba; imán y moneda doble en Coin Rush). La cantidad depende de las casillas libres del mapa.
function gadgetList(mode, free, theme) {
  const count = (per100) => itemCount(per100, free, theme);
  const countSpecial = (per100) => Math.max(CONFIG.LENS_MAGNET_MIN, count(per100));   // lupas e imanes: nunca menos del mínimo
  const list = [];
  for (let i = 0; i < count(CONFIG.GADGETS_PER_TYPE); i++) list.push(...GADGET_TYPES);
  for (let i = 0; i < count(CONFIG.ICE_GADGETS); i++) list.push('ice');
  for (let i = 0; i < count(CONFIG.JUMP_GADGETS); i++) list.push('jump');
  if (mode !== 'coinRush') {   // Pasa la bomba y Bomba caliente
    for (let i = 0; i < countSpecial(CONFIG.LENS_GADGETS); i++) list.push('lens');
    for (let i = 0; i < count(CONFIG.SHIELD_GADGETS); i++) list.push('shield');
    for (let i = 0; i < count(CONFIG.CLOCK_GADGETS); i++) list.push('clock');
    for (let i = 0; i < count(CONFIG.SWAP_GADGETS); i++) list.push('swap');
    for (let i = 0; i < count(CONFIG.FOG_GADGETS); i++) list.push('fog');
  }
  if (mode === 'coinRush') {
    for (let i = 0; i < countSpecial(CONFIG.MAGNET_GADGETS); i++) list.push('magnet');
    for (let i = 0; i < count(CONFIG.DOUBLE_GADGETS); i++) list.push('double');
  }
  return list;
}

// Coloca un gadget nuevo en una casilla sin otro gadget y lejos de los jugadores.
function respawnGadget(game, type) {
  let pos = null;
  for (let i = 0; i < 30; i++) {
    pos = center(game.reachable[rand(game.reachable.length)]);
    const taken = [...game.gadgets.values()].some((g) => g.x === pos.x && g.y === pos.y);
    const near = alivePlayers(game).some((p) => Math.hypot(p.x - pos.x, p.y - pos.y) < TILE * 3);
    if (!taken && !near) break;
  }
  return addGadget(game, type, pos);
}

// Crea una partida nueva para la lista de jugadores [{id, name, index}].
// Una bomba: sin portador, con la pausa inicial antes de repartirla.
function newBomb() {
  return { holderId: null, left: 0, pause: CONFIG.START_COUNTDOWN, type: null };
}

// ¿Lleva alguna bomba este jugador? (Nadie lleva dos.)
const holdsBomb = (game, id) => game.bombs.some((b) => b.holderId === id);

function createRoutePlayer(info, pos) {
  return {
    id: info.id, name: info.name, index: info.index,
    shape: SHAPES.includes(info.shape) ? info.shape : SHAPES[info.index % SHAPES.length],
    color: /^#[0-9a-fA-F]{6}$/.test(info.color || '') ? info.color.toLowerCase() : SKIN_COLORS[info.index % SKIN_COLORS.length],
    x: pos.x, y: pos.y, bot: !!info.bot,
    alive: true, outOrder: 0, vx: 0, vy: 0, onGround: true, jumpWasDown: false,
    routeFinished: false, checkpointX: pos.x, coinsTaken: new Set(), coins: 0,
    wins: Number.isInteger(info.wins) ? info.wins : 0,
    stats: { survivalTime: 0, boosts: 0, teleports: 0, traps: 0, bombsPassed: 0, bombsReceived: 0, distance: 0, coins: 0, eliminations: 0 },
    input: { up: false, down: false, left: false, right: false, sprint: false, jump: false },
  };
}

function createGame(playerList, theme = 'forest', mode = 'bomb', size = 'normal', options = {}) {
  if (!MAP_THEMES.includes(theme)) theme = 'forest';
  if (!GAME_MODES.includes(mode)) mode = 'bomb';
  if (!MAP_SIZES.includes(size)) size = 'normal';
  const route = mode === 'coinRoutes' ? createCoinRoute(options.coinLevel) : null;
  const { walls, cols, rows, reachable, landmark, ponds } = route
    ? { walls: [], cols: 40, rows: 30, reachable: [], landmark: null, ponds: [] }
    : generateMap(theme, size);

  // Barajar las casillas alcanzables: las primeras son gadgets, el resto posibles apariciones.
  for (let i = reachable.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [reachable[i], reachable[j]] = [reachable[j], reachable[i]];
  }

  const game = {
    walls, cols, rows, size, reachable, theme, landmark, ponds, mode, route,
    gadgets: new Map(), nextGadgetId: 0,
    coins: new Map(), nextCoinId: 0, pendingCoins: [],
    players: new Map(),
    time: 0,
    outCount: 0,
    tutorial: !!options.tutorial,      // «Aprender a jugar»: bomba más lenta, siempre para una persona y sin zona
    zone: options.tutorial ? null : newZone(mode, cols, rows),   // zona segura que se encoge (solo en Pasa la bomba); null en Coin Rush
    // Bombas en juego (una o dos). Cada una empieza sin portador y con una pausa: al terminar se reparte al azar.
    bombs: Array.from({ length: playerList.length >= CONFIG.TWO_BOMBS_MIN_PLAYERS ? 2 : 1 }, newBomb),
  };

  const gadgetTypes = route ? [] : gadgetList(mode, reachable.length, theme);
  reachable.slice(0, gadgetTypes.length).forEach((cell, i) => addGadget(game, gadgetTypes[i], center(cell)));
  const spawnCells = reachable.slice(gadgetTypes.length);

  // Cada jugador aparece lo más lejos posible de los que ya están colocados.
  const spawns = [];
  for (const info of playerList) {
    if (route) {
      const pos = { x: route.startX, y: route.floorY };
      spawns.push(pos);
      game.players.set(info.id, createRoutePlayer(info, pos));
      continue;
    }
    let best = null;
    let bestDist = -1;
    for (let i = 0; i < 30; i++) {
      const pos = center(spawnCells[rand(spawnCells.length)]);
      const dist = Math.min(Infinity, ...spawns.map((s) => Math.hypot(s.x - pos.x, s.y - pos.y)));
      if (dist > bestDist) {
        best = pos;
        bestDist = dist;
      }
    }
    spawns.push(best);
    game.players.set(info.id, {
      id: info.id, name: info.name, index: info.index,
      shape: SHAPES.includes(info.shape) ? info.shape : SHAPES[info.index % SHAPES.length],
      color: /^#[0-9a-fA-F]{6}$/.test(info.color || '') ? info.color.toLowerCase() : SKIN_COLORS[info.index % SKIN_COLORS.length],
      x: best.x, y: best.y,
      bot: !!info.bot,                    // jugador controlado por el servidor (sin navegador)
      alive: true, outOrder: 0, inPond: false, teleportReadyAt: 0, // eliminación y salto de estanque
      frozenUntil: 0, slowUntil: 0, boostUntil: 0, immuneUntil: 0, lensUntil: 0, magnetUntil: 0,
      iceUntil: 0, vx: 0, vy: 0,          // hielo: hasta cuándo patina y su velocidad actual (con inercia)
      doubleUntil: 0,                     // moneda doble: hasta cuándo cada moneda recogida vale 2
      shieldUntil: 0,                     // escudo: hasta cuándo no pueden pasarle la bomba
      fogUntil: 0,                        // niebla: hasta cuándo los demás no le ven (si no lleva bomba)
      faceX: 1, faceY: 0,                 // última dirección en la que se movió (para el salto)
      jumps: 0,                           // saltos guardados (se lanzan con input.jump)
      sprintUntil: 0, sprintReadyAt: 0,   // esprint: hasta cuándo dura y desde cuándo se puede repetir
      coins: 0,
      wins: Number.isInteger(info.wins) ? info.wins : 0,
      stats: {
        survivalTime: 0, boosts: 0, teleports: 0, traps: 0, bombsPassed: 0,
        bombsReceived: 0, distance: 0, coins: 0, eliminations: 0,
      },
      input: { up: false, down: false, left: false, right: false, sprint: false, jump: false },
    });
  }

  if (route) {
    for (const coin of route.coins) game.coins.set(coin.id, { ...coin });
  } else if (mode === 'coinRush') {
    const coinCells = [...spawnCells];
    const coinCount = itemCount(CONFIG.COINS_PER_100_FREE, reachable.length, theme);
    for (let i = 0; i < coinCount && coinCells.length; i++) {
      const cellIndex = rand(coinCells.length);
      const pos = center(coinCells.splice(cellIndex, 1)[0]);
      const coin = { id: game.nextCoinId++, x: pos.x, y: pos.y };
      game.coins.set(coin.id, coin);
    }
  }

  return game;
}

// ¿Choca con un muro un jugador centrado en (x, y)?
function hitsWall(walls, x, y) {
  const x0 = Math.floor((x - RADIUS) / TILE);
  const x1 = Math.floor((x + RADIUS) / TILE);
  const y0 = Math.floor((y - RADIUS) / TILE);
  const y1 = Math.floor((y + RADIUS) / TILE);
  return walls[y0][x0] || walls[y0][x1] || walls[y1][x0] || walls[y1][x1];
}

// ---------- Zona segura que se encoge ----------
// Solo en Pasa la bomba. La zona es un rectángulo de casillas ([x0, y0, x1, y1], con x1 e y1 excluidos) que empieza siendo
// todo el mapa. Cuando quedan pocos jugadores vivos (o pasa mucho tiempo) se reduce por los cuatro lados en pasos
// proporcionales al tamaño del mapa. Lo de fuera es como un muro: no se puede entrar, y quien se queda fuera al aplicarse
// un paso no muere: el servidor lo recoloca en la casilla libre más cercana de la zona.

function newZone(mode, cols, rows) {
  if (isCoinMode(mode) || !CONFIG.SHRINK_ENABLED) return null;
  return { step: 0, steps: CONFIG.SHRINK_STEPS, active: false, warned: false, nextAt: null, bounds: [0, 0, cols, rows] };
}

// Límites de la zona tras `step` pasos. El primer paso ya quita una casilla por encima del muro del borde.
function zoneBounds(game, step) {
  const cut = (cells) => Math.max(1, Math.round(Math.floor((cells - 2) * (1 - CONFIG.SHRINK_MIN_FRACTION) / 2) * step / CONFIG.SHRINK_STEPS));
  const mx = cut(game.cols);
  const my = cut(game.rows);
  return [1 + mx, 1 + my, game.cols - 1 - mx, game.rows - 1 - my];
}

// ¿Cae la casilla (cx, cy) fuera de la zona segura actual?
function outsideZoneCell(game, cx, cy) {
  const z = game.zone;
  return !!z && z.step > 0 && (cx < z.bounds[0] || cx >= z.bounds[2] || cy < z.bounds[1] || cy >= z.bounds[3]);
}

// ¿Choca con un muro, o se sale de la zona segura, un jugador centrado en (x, y)?
function blockedAt(game, x, y) {
  if (hitsWall(game.walls, x, y)) return true;
  const z = game.zone;
  if (!z || z.step === 0) return false;
  return x - RADIUS < z.bounds[0] * TILE || x + RADIUS > z.bounds[2] * TILE
    || y - RADIUS < z.bounds[1] * TILE || y + RADIUS > z.bounds[3] * TILE;
}

// Aplica el siguiente paso: reduce la zona, deja como casillas de reparto solo las libres que siguen unidas al centro
// (si no, un pasillo cortado dejaría islas a las que nadie llega) y recoloca a quien haya quedado fuera.
function shrinkZone(game, events) {
  const z = game.zone;
  z.step++;
  z.bounds = zoneBounds(game, z.step);
  z.warned = false;
  z.nextAt = z.step < z.steps ? game.time + CONFIG.SHRINK_STEP_SECONDS : null;

  const connected = new Set();
  const start = Math.floor(game.landmark.y / TILE) * game.cols + Math.floor(game.landmark.x / TILE);
  const queue = [start];
  connected.add(start);
  for (let head = 0; head < queue.length; head++) {
    const x = queue[head] % game.cols;
    const y = (queue[head] - x) / game.cols;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const key = ny * game.cols + nx;
      if (game.walls[ny][nx] || outsideZoneCell(game, nx, ny) || connected.has(key)) continue;
      connected.add(key);
      queue.push(key);
    }
  }
  const inside = game.reachable.filter(([x, y]) => connected.has(y * game.cols + x));
  if (inside.length) game.reachable = inside;

  const pushed = [];
  for (const p of alivePlayers(game)) {
    const cell = Math.floor(p.y / TILE) * game.cols + Math.floor(p.x / TILE);
    if (!blockedAt(game, p.x, p.y) && connected.has(cell)) continue;
    const others = alivePlayers(game).filter((o) => o.id !== p.id);
    const dist = (pos) => Math.hypot(pos.x - p.x, pos.y - p.y);
    const spots = game.reachable.map(center);
    const free = spots.filter((pos) => others.every((o) => Math.hypot(o.x - pos.x, o.y - pos.y) >= TILE * 2));
    const best = (free.length ? free : spots).reduce((a, b) => (a === null || dist(b) < dist(a) ? b : a), null);
    if (!best) continue;
    p.x = best.x;
    p.y = best.y;
    p.vx = p.vy = 0;
    p.inPond = false;
    pushed.push(p.id);
  }
  events.push({ type: 'zone_shrink', step: z.step, steps: z.steps, bounds: z.bounds.slice(), pushed });
}

// Cada tick: decide si la zona empieza a encogerse, avisa unos segundos antes de cada paso y lo aplica.
function updateZone(game, events) {
  const z = game.zone;
  if (!z || z.step >= z.steps) return;
  if (!z.active) {
    const crowded = game.outCount > 0 && alivePlayers(game).length <= CONFIG.SHRINK_ALIVE_MAX;
    if (!crowded && game.time < CONFIG.SHRINK_AFTER_SECONDS) return;
    z.active = true;
    z.nextAt = game.time + CONFIG.SHRINK_WARN_SECONDS;
  }
  const left = z.nextAt - game.time;
  if (!z.warned && left <= CONFIG.SHRINK_WARN_SECONDS) {
    z.warned = true;
    events.push({ type: 'zone_warn', step: z.step + 1, steps: z.steps, seconds: Math.max(1, Math.ceil(left)), bounds: zoneBounds(game, z.step + 1) });
  }
  if (left <= 0) shrinkZone(game, events);
}

// Zona para el cliente: null mientras no ha empezado; después, los límites actuales (`b`), los del siguiente paso
// (`n`) y los segundos que faltan (`t`) solo durante el aviso previo.
function zoneInfo(game) {
  const z = game.zone;
  if (!z || !z.active) return null;
  const left = z.nextAt === null ? null : z.nextAt - game.time;
  const warning = left !== null && left <= CONFIG.SHRINK_WARN_SECONDS;
  return {
    b: z.bounds.slice(), step: z.step, steps: z.steps,
    n: warning ? zoneBounds(game, z.step + 1) : null,
    t: warning ? Math.max(0, Math.round(left * 10) / 10) : null,
  };
}

// Esprint: se pide con una pulsación (input.sprint) y se gasta aunque no se pueda usar,
// para que mantener la tecla no lo dispare solo al terminar la recarga.
function trySprint(game, p, events) {
  if (!p.input.sprint) return;
  p.input.sprint = false;
  if (game.time < p.frozenUntil || game.time < p.sprintReadyAt) return;
  p.sprintUntil = game.time + CONFIG.SPRINT_SECONDS;
  p.sprintReadyAt = p.sprintUntil + CONFIG.SPRINT_COOLDOWN;
  events.push({ type: 'sprint', by: p.id });
}

// Salto guardado (sesión 45): al pisar el gadget se guarda y se lanza con una pulsación (input.jump), como el
// esprint. La pulsación se gasta aunque no se pueda saltar. No se salta dentro de una trampa ni parado al recibir la bomba.
function tryJump(game, p, events) {
  if (!p.input.jump) return;
  p.input.jump = false;
  if (p.jumps <= 0 || game.time < p.frozenUntil) return;
  p.jumps--;
  const from = jumpPlayer(game, p);
  events.push({ type: 'jump', by: p.id, from, to: { x: p.x, y: p.y } });
}

function movePlayer(game, p, dt) {
  if (game.time < p.frozenUntil) {
    p.vx = p.vy = 0;
    return;
  }
  const dx = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
  const dy = (p.input.down ? 1 : 0) - (p.input.up ? 1 : 0);
  if (dx || dy) { const l = Math.hypot(dx, dy); p.faceX = dx / l; p.faceY = dy / l; }
  const onIce = game.time < p.iceUntil;
  if (!onIce) {
    p.vx = p.vy = 0;
    if (!dx && !dy) return;
  }

  let speed = SPEED;
  if (holdsBomb(game, p.id)) speed *= CONFIG.BOMB_SPEED;
  if (game.time < p.slowUntil) speed *= CONFIG.GUM_FACTOR;
  if (game.time < p.boostUntil) speed *= CONFIG.BOOST_FACTOR;
  if (game.time < p.sprintUntil) speed *= CONFIG.SPRINT_FACTOR;

  // Velocidad deseada según las teclas. En el hielo la velocidad real se acerca a ella poco a poco (inercia):
  // se sigue deslizando al soltar las teclas y los giros cuestan.
  const len = Math.hypot(dx, dy);
  const wantX = len ? (dx / len) * speed : 0;
  const wantY = len ? (dy / len) * speed : 0;
  let vx = wantX;
  let vy = wantY;
  if (onIce) {
    const k = 1 - Math.exp(-CONFIG.ICE_GRIP * dt);
    p.vx += (wantX - p.vx) * k;
    p.vy += (wantY - p.vy) * k;
    vx = p.vx;
    vy = p.vy;
    if (Math.hypot(vx, vy) < 1) {
      p.vx = p.vy = 0;
      return;
    }
  }

  const startX = p.x;
  const startY = p.y;
  // Movimiento en pasos pequeños y por ejes, para deslizarse a lo largo de los muros.
  const dist = Math.hypot(vx, vy) * dt;
  const steps = Math.ceil(dist / 2);
  const sx = (vx * dt) / steps;
  const sy = (vy * dt) / steps;
  for (let i = 0; i < steps; i++) {
    if (!blockedAt(game, p.x + sx, p.y)) p.x += sx;
    else if (onIce) p.vx = 0;                     // contra un muro se pierde esa parte del impulso
    if (!blockedAt(game, p.x, p.y + sy)) p.y += sy;
    else if (onIce) p.vy = 0;
  }
  p.stats.distance += Math.hypot(p.x - startX, p.y - startY);
}

function pondAt(game, x, y) {
  return game.ponds.find((pond) => {
    const dx = (x - pond.x) / pond.rx;
    const dy = (y - pond.y) / pond.ry;
    return dx * dx + dy * dy <= 1;
  });
}

// Al entrar en cualquier estanque, salta a una zona libre lejana del mapa.
function usePonds(game, p, events) {
  const pond = pondAt(game, p.x, p.y);
  if (!pond) {
    p.inPond = false;
    return;
  }
  if (p.inPond || game.time < p.teleportReadyAt) {
    p.inPond = true;
    return;
  }

  const from = { x: p.x, y: p.y };
  let destinations = game.reachable.map((cell) => {
    const pos = center(cell);
    return { ...pos, distance: Math.hypot(pos.x - from.x, pos.y - from.y) };
  }).filter((pos) => pos.distance >= Math.min(game.cols, game.rows) * TILE * 0.55);
  if (!destinations.length) {
    destinations = game.reachable.map((cell) => {
      const pos = center(cell);
      return { ...pos, distance: Math.hypot(pos.x - from.x, pos.y - from.y) };
    });
  }
  const farthest = Math.max(...destinations.map((pos) => pos.distance));
  let options = destinations.filter((pos) => pos.distance >= farthest * 0.8);
  const unoccupied = options.filter((pos) => alivePlayers(game).every((other) =>
    other.id === p.id || Math.hypot(other.x - pos.x, other.y - pos.y) >= TILE * 2));
  if (unoccupied.length) options = unoccupied;
  const to = options[rand(options.length)];
  if (!to) return;

  p.x = to.x;
  p.y = to.y;
  p.inPond = false;
  p.teleportReadyAt = game.time + CONFIG.POND_TELEPORT_COOLDOWN;
  p.stats.teleports++;
  events.push({ type: 'teleport', by: p.id, from, to: { x: p.x, y: p.y } });
}

// Intercambio: quien lo pisa cambia de sitio con un jugador vivo al azar. Nunca con quien lleva una bomba (ni si el que lo pisa
// la lleva: así no sirve para colocarse junto al portador ni para librarse de él a golpe de suerte), ni con quien está en un
// estanque (al aparecer allí se teletransportaría). Los dos quedan SWAP_IMMUNITY segundos sin poder recibir la bomba, para que
// un cambio al azar nunca sea la causa de que alguien la reciba. Sin candidato, se gasta sin efecto. Devuelve el otro jugador.
function swapPlaces(game, p) {
  const options = alivePlayers(game).filter((o) => o.id !== p.id && !holdsBomb(game, o.id) && !pondAt(game, o.x, o.y));
  if (!options.length) return null;
  const other = options[rand(options.length)];
  const from = { x: other.x, y: other.y };
  [p.x, other.x] = [other.x, p.x];
  [p.y, other.y] = [other.y, p.y];
  for (const q of [p, other]) {
    q.vx = 0;                                     // sin la inercia del hielo del sitio anterior
    q.vy = 0;
    q.immuneUntil = Math.max(q.immuneUntil, game.time + CONFIG.SWAP_IMMUNITY);
  }
  return { other, from };
}

// Salto: lanza al jugador JUMP_TILES casillas hacia donde se movía por última vez, por encima de muros y obstáculos.
// Cae en la casilla alcanzable (dentro de la zona segura) más cercana a ese punto, nunca en un estanque. Devuelve de dónde salió.
function jumpPlayer(game, p) {
  const from = { x: p.x, y: p.y };
  const tx = p.x + p.faceX * CONFIG.JUMP_TILES * TILE;
  const ty = p.y + p.faceY * CONFIG.JUMP_TILES * TILE;
  let best = null;
  let bestDist = Infinity;
  for (const cell of game.reachable) {
    const pos = center(cell);
    if (pondAt(game, pos.x, pos.y)) continue;
    const d = Math.hypot(pos.x - tx, pos.y - ty);
    if (d < bestDist) { best = pos; bestDist = d; }
  }
  if (!best) return from;
  p.x = best.x;
  p.y = best.y;
  p.vx = p.vy = 0;
  return from;
}

// Niebla: quien la pisa no se ve en el mapa ni en el minimapa de los demás mientras dura, salvo si lleva una bomba
// (la mecha se ve en la niebla: así nadie recibe la bomba de alguien invisible).
function hiddenInFog(game, p) {
  return game.time < p.fogUntil && !holdsBomb(game, p.id);
}

function useGadgets(game, p, events) {
  for (const g of game.gadgets.values()) {
    if (Math.hypot(g.x - p.x, g.y - p.y) >= RADIUS + GADGET_RADIUS) continue;
    // El salto se guarda: con el máximo guardado no se recoge, y los bots (que no saben usarlo) lo dejan donde está.
    if (g.type === 'jump' && (p.bot || p.jumps >= CONFIG.JUMP_MAX_STORED)) continue;
    game.gadgets.delete(g.id);
    if (g.type === 'trap') p.frozenUntil = game.time + CONFIG.TRAP_SECONDS;
    if (g.type === 'gum') p.slowUntil = game.time + CONFIG.GUM_SECONDS;
    if (g.type === 'boost') p.boostUntil = game.time + CONFIG.BOOST_SECONDS;
    if (g.type === 'lens') p.lensUntil = game.time + CONFIG.LENS_SECONDS;
    if (g.type === 'magnet') p.magnetUntil = game.time + CONFIG.MAGNET_SECONDS;
    if (g.type === 'ice') p.iceUntil = game.time + CONFIG.ICE_SECONDS;
    if (g.type === 'shield') p.shieldUntil = game.time + CONFIG.SHIELD_SECONDS;
    if (g.type === 'double') p.doubleUntil = game.time + CONFIG.DOUBLE_SECONDS;
    if (g.type === 'fog') p.fogUntil = game.time + CONFIG.FOG_SECONDS;
    if (g.type === 'jump') p.jumps++;
    const swapped = g.type === 'swap' ? swapPlaces(game, p) : null;
    // Reloj: suma tiempo a la bomba de quien la lleva (solo a la suya) y se lo resta a todas las bombas en juego si lo pisa
    // alguien que no lleva ninguna. Sin bomba en juego no hace nada.
    let delta = 0;
    if (g.type === 'clock') {
      const own = game.bombs.find((b) => b.holderId === p.id);
      if (own) {
        delta = CONFIG.CLOCK_BONUS;
        own.left = Math.max(0, own.left + delta);
      } else {
        for (const b of game.bombs) {
          if (b.holderId === null) continue;
          delta = -CONFIG.CLOCK_PENALTY;
          b.left = Math.max(0, b.left + delta);
        }
      }
    }
    if (g.type === 'boost') p.stats.boosts++;
    if (g.type === 'trap') p.stats.traps++;
    const event = { type: 'gadget', kind: g.type, by: p.id, removed: g.id, added: respawnGadget(game, g.type), delta };
    if (g.type === 'swap') Object.assign(event, { with: swapped ? swapped.other.id : null, a: { x: p.x, y: p.y }, b: swapped ? swapped.from : null });
    events.push(event);
  }
}

function randomBombType() {
  return CONFIG.BOMB_TYPES[rand(CONFIG.BOMB_TYPES.length)];
}

function explodeBomb(game, bomb, holder, events) {
  const bombType = bomb.type;
  const effectType = bombType === 'mystery'
    ? ['standard', 'frozen', 'explosive'][rand(3)]
    : bombType;
  const radius = effectType === 'explosive' ? CONFIG.EXPLOSIVE_RADIUS
    : (effectType === 'frozen' ? CONFIG.FROZEN_RADIUS : 0);
  const affected = [];
  const slowed = [];

  for (const p of alivePlayers(game)) {
    const distance = Math.hypot(p.x - holder.x, p.y - holder.y);
    if (effectType === 'explosive' && distance <= radius) {
      p.alive = false;
      p.outOrder = ++game.outCount;
      affected.push(p.id);
      if (p.id !== holder.id) holder.stats.eliminations++;
    } else if (p.id === holder.id) {
      p.alive = false;
      p.outOrder = ++game.outCount;
      affected.push(p.id);
    } else if (effectType === 'frozen' && distance <= radius) {
      p.slowUntil = Math.max(p.slowUntil, game.time + CONFIG.FROZEN_SECONDS);
      slowed.push(p.id);
    }
  }

  bomb.holderId = null;
  bomb.left = 0;
  bomb.type = null;
  bomb.pause = CONFIG.EXPLOSION_PAUSE;
  // Si la explosión ha eliminado al portador de la otra bomba, esa bomba queda sin portador y se repartirá de nuevo.
  for (const other of game.bombs) {
    if (other === bomb || other.holderId === null || game.players.get(other.holderId).alive) continue;
    other.holderId = null;
    other.type = null;
    other.left = 0;
    other.pause = 1;
  }
  events.push({
    type: 'explosion', id: holder.id, x: Math.round(holder.x), y: Math.round(holder.y),
    bombType, effectType, radius, affected, slowed,
  });
}

function updateCoins(game, events) {
  const pending = [];
  for (const item of game.pendingCoins) {
    if (item.at > game.time) {
      pending.push(item);
      continue;
    }
    const occupied = new Set([...game.coins.values()].map((coin) => `${coin.x},${coin.y}`));
    const available = game.reachable.filter(([x, y]) => {
      const pos = center([x, y]);
      return !occupied.has(`${pos.x},${pos.y}`)
        && ![...game.gadgets.values()].some((g) => g.x === pos.x && g.y === pos.y);
    });
    if (!available.length) {
      pending.push({ ...item, at: game.time + 1 });
      continue;
    }
    const coin = { id: game.nextCoinId++, ...center(available[rand(available.length)]) };
    game.coins.set(coin.id, coin);
    events.push({ type: 'coin_spawn', coin });
  }
  game.pendingCoins = pending;

  for (const p of alivePlayers(game)) {
    // Con el imán se recogen todas las monedas a MAGNET_RADIUS casillas; sin él, una al tocarla.
    const magnet = game.time < p.magnetUntil;
    const reach = magnet ? CONFIG.MAGNET_RADIUS * TILE : RADIUS + 10;
    for (const coin of game.coins.values()) {
      if (Math.hypot(coin.x - p.x, coin.y - p.y) > reach) continue;
      game.coins.delete(coin.id);
      const value = game.time < p.doubleUntil ? 2 : 1;   // con la moneda doble, cada moneda vale 2
      p.coins += value;
      p.stats.coins += value;
      game.pendingCoins.push({ id: coin.id, at: game.time + CONFIG.COIN_RESPAWN_SECONDS });
      events.push({ type: 'coin', by: p.id, id: coin.id, x: coin.x, y: coin.y, magnet, value });
      if (!magnet) break;
    }
  }
}

function findCoinWinners(game) {
  if (game.time < CONFIG.COIN_RUSH_SECONDS) return [];
  const players = [...game.players.values()];
  if (!players.length) return [];
  const highest = Math.max(...players.map((p) => p.coins));
  return players.filter((p) => p.coins === highest).map((p) => p.id);
}

// Avanza las bombas en juego, una a una. Cada una lleva su propio temporizador y portador.
function updateBomb(game, dt, events) {
  for (let i = 0; i < game.bombs.length; i++) {
    updateOneBomb(game, game.bombs[i], i, dt, events);
    // Si una explosión deja un solo vivo (o ninguno), la partida acaba y las demás bombas ya no explotan.
    if (alivePlayers(game).length <= 1) {
      for (const b of game.bombs) {
        if (b.holderId === null) continue;
        b.holderId = null;
        b.left = 0;
        b.type = null;
      }
      return;
    }
  }
}

function updateOneBomb(game, bomb, index, dt, events) {
  const alive = alivePlayers(game);

  // Nadie tiene esta bomba: se espera la pausa y se le da a un jugador vivo al azar que no lleve ya otra.
  // La segunda bomba solo se reparte si quedan vivos suficientes (TWO_BOMBS_MIN_PLAYERS).
  if (bomb.holderId === null) {
    bomb.pause -= dt;
    if (bomb.pause > 0) return;
    if (alive.length <= 1 || (index > 0 && alive.length < CONFIG.TWO_BOMBS_MIN_PLAYERS)) return;
    let free = alive.filter((p) => !holdsBomb(game, p.id));
    if (!free.length) return;
    // En el tutorial la bomba va siempre a una persona (para practicar pasarla), es normal y dura más.
    if (game.tutorial && free.some((p) => !p.bot)) free = free.filter((p) => !p.bot);
    bomb.holderId = free[rand(free.length)].id;
    bomb.left = game.tutorial ? CONFIG.TUTORIAL_BOMB_SECONDS : CONFIG.BOMB_SECONDS;
    bomb.type = game.tutorial ? 'standard' : randomBombType();
    game.players.get(bomb.holderId).stats.bombsReceived++;
    events.push({ type: 'bomb', holder: bomb.holderId, bombType: bomb.type });
    return;
  }

  const holder = game.players.get(bomb.holderId);
  if (!holder || !holder.alive) {  // el portador se ha desconectado o lo ha eliminado otra bomba
    bomb.holderId = null;
    bomb.type = null;
    bomb.pause = 1;
    return;
  }

  bomb.left -= dt;
  if (bomb.left <= 0) {
    explodeBomb(game, bomb, holder, events);
    return;
  }

  // Pasar la bomba al tocar a otro jugador que no sea inmune y no lleve otra bomba.
  const target = alive.find((p) => p.id !== holder.id
    && game.time >= p.immuneUntil
    && game.time >= p.shieldUntil      // con escudo nadie puede pasarte la bomba
    && !holdsBomb(game, p.id)          // nadie lleva dos bombas
    && Math.hypot(p.x - holder.x, p.y - holder.y) < RADIUS * 2 + 2);
  if (target) {
    holder.immuneUntil = game.time + CONFIG.PASS_IMMUNITY;
    target.frozenUntil = Math.max(target.frozenUntil, game.time + CONFIG.RECEIVE_STUN);
    bomb.holderId = target.id;
    holder.stats.bombsPassed++;
    target.stats.bombsReceived++;
    const pass = { type: 'pass', from: holder.id, to: target.id, bombType: bomb.type };
    if (game.mode === 'hotBomb') {   // Bomba caliente: cada pase le quita tiempo (sin bajar del mínimo, ni subirla si ya estaba por debajo)
      const before = bomb.left;
      bomb.left = Math.max(Math.min(before, CONFIG.HOT_BOMB_MIN_LEFT), before - CONFIG.HOT_BOMB_PASS_PENALTY);
      pass.delta = Math.round((bomb.left - before) * 10) / 10;   // segundos quitados (negativo o 0)
    }
    events.push(pass);
  }
}

// ---------- Bots ----------
// Un bot es un jugador sin navegador: cada pocas décimas decide adónde ir y rellena su `input` con las mismas
// teclas que pulsaría una persona (y pide el esprint como ella). Por eso cumple exactamente las mismas reglas.

// Las medidas del mapa (cols y rows) son las de esa partida, no una constante.
const cellIndex = (game, x, y) => y * game.cols + x;
const cellAt = (game, px, py) => [
  Math.min(game.cols - 1, Math.max(0, Math.floor(px / TILE))),
  Math.min(game.rows - 1, Math.max(0, Math.floor(py / TILE))),
];
const cellOfPlayer = (game, p) => cellIndex(game, ...cellAt(game, p.x, p.y));

// Distancia en casillas desde (sx, sy) a todas las demás sin atravesar muros ni casillas prohibidas (búsqueda en anchura).
function distancesFrom(game, sx, sy, blocked) {
  const { cols, rows } = game;
  const dist = new Int16Array(cols * rows).fill(-1);
  const prev = new Int16Array(cols * rows).fill(-1);
  const queue = [cellIndex(game, sx, sy)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const x = cur % cols;
    const y = (cur - x) / cols;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || game.walls[ny][nx] || outsideZoneCell(game, nx, ny)) continue;
      const next = cellIndex(game, nx, ny);
      if (dist[next] !== -1 || blocked.has(next)) continue;
      dist[next] = dist[cur] + 1;
      prev[next] = cur;
      queue.push(next);
    }
  }
  return { dist, prev };
}

// Distancia en casillas desde cada casilla hasta el portador más cercano (-1 si no llega ninguno).
function threatFrom(game, holders) {
  let merged = null;
  for (const h of holders) {
    const { dist } = distancesFrom(game, ...cellAt(game, h.x, h.y), new Set());
    if (!merged) { merged = { dist }; continue; }
    for (let i = 0; i < dist.length; i++) if (dist[i] >= 0 && (merged.dist[i] < 0 || dist[i] < merged.dist[i])) merged.dist[i] = dist[i];
  }
  return merged;
}

// Gadgets que un bot esquiva: los que le estorban (trampa, chicle y hielo). Los demás no le importan.
const BOT_AVOIDS = ['trap', 'gum', 'ice'];

// Casillas que un bot esquiva: estanques (teletransportan al azar) y gadgets malos.
function avoidCells(game) {
  if (!game.pondCells) {
    game.pondCells = new Set();
    for (let y = 0; y < game.rows; y++) for (let x = 0; x < game.cols; x++) {
      const cx = x * TILE + TILE / 2;
      const cy = y * TILE + TILE / 2;
      const inside = [[0, 0], [-14, -14], [14, -14], [-14, 14], [14, 14]].some(([ox, oy]) => pondAt(game, cx + ox, cy + oy));
      if (inside) game.pondCells.add(cellIndex(game, x, y));
    }
  }
  const cells = new Set(game.pondCells);
  for (const g of game.gadgets.values()) if (BOT_AVOIDS.includes(g.type)) cells.add(cellIndex(game, ...cellAt(game, g.x, g.y)));
  return cells;
}

// Centros de las casillas del camino hasta `goal` (sin la casilla donde se está).
function routeTo(game, nav, start, goal) {
  const route = [];
  for (let cur = goal; cur !== start && cur !== -1; cur = nav.prev[cur]) {
    route.unshift({ x: (cur % game.cols) * TILE + TILE / 2, y: Math.floor(cur / game.cols) * TILE + TILE / 2 });
  }
  return route;
}

const closest = (items, distOf) => items.reduce((best, item) => (best === null || distOf(item) < distOf(best) ? item : best), null);

function steer(p, tx, ty) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  p.input.left = dx < -4;
  p.input.right = dx > 4;
  p.input.up = dy < -4;
  p.input.down = dy > 4;
}

// Decide el objetivo del bot: guarda en ai.route el camino y en ai.chase / ai.final adónde apunta al llegar.
function botPlan(game, p, ai) {
  const start = cellOfPlayer(game, p);
  const [sx, sy] = [start % game.cols, Math.floor(start / game.cols)];
  const navs = [distancesFrom(game, sx, sy, avoidCells(game)), null];   // con esquivos; el segundo, sin ellos, solo si hace falta
  const nav = (i) => navs[i] || (navs[i] = distancesFrom(game, sx, sy, new Set()));
  const others = alivePlayers(game).filter((o) => o.id !== p.id);
  const holders = game.bombs.filter((b) => b.holderId !== null).map((b) => game.players.get(b.holderId));
  const iHold = holders.includes(p);
  const sprintReady = game.time >= p.sprintReadyAt && game.time >= p.frozenUntil;
  let wantSprint = false;
  ai.route = [];
  ai.chase = null;
  ai.final = null;

  // Prueba con los esquivos y, si el objetivo queda aislado por ellos, sin ellos.
  const go = (pick) => {
    for (let i = 0; i < 2; i++) {
      const goal = pick(nav(i));
      if (goal) {
        ai.route = routeTo(game, nav(i), start, goal.idx);
        ai.chase = goal.chase || null;
        ai.final = goal.final || null;
        wantSprint = !!goal.sprint;
        return true;
      }
    }
    return false;
  };
  const reachable = (n, idx) => n.dist[idx] >= 0;

  const goToBoost = (maxSteps) => go((n) => {
    const boost = closest([...game.gadgets.values()].filter((g) => g.type === 'boost'), (g) => {
      const d = n.dist[cellIndex(game, ...cellAt(game, g.x, g.y))];
      return d < 0 ? Infinity : d;
    });
    if (!boost) return null;
    const idx = cellIndex(game, ...cellAt(game, boost.x, boost.y));
    return reachable(n, idx) && n.dist[idx] <= maxSteps ? { idx, final: { x: boost.x, y: boost.y } } : null;
  });

  if (game.mode === 'coinRush') {
    go((n) => {
      const coin = closest([...game.coins.values()], (c) => {
        const d = n.dist[cellIndex(game, ...cellAt(game, c.x, c.y))];
        return d < 0 ? Infinity : d;
      });
      if (!coin) return null;
      const idx = cellIndex(game, ...cellAt(game, coin.x, coin.y));
      if (!reachable(n, idx)) return null;
      return { idx, final: { x: coin.x, y: coin.y }, sprint: n.dist[idx] >= CONFIG.BOT_SPRINT_TILES };
    });
  } else if (iHold) {
    // Con la bomba: perseguir al jugador más cercano, mejor uno que ya pueda recibirla.
    // Quien ya lleva la otra bomba no puede recibir esta, así que no es objetivo.
    go((n) => {
      const idxOf = (o) => cellOfPlayer(game, o);
      // Quien está en la niebla no se ve: el bot tampoco lo persigue.
      const reach = others.filter((o) => !holders.includes(o) && !hiddenInFog(game, o)).filter((o) => reachable(n, idxOf(o)));
      const ready = reach.filter((o) => game.time + n.dist[idxOf(o)] * (TILE / SPEED) >= o.immuneUntil);
      const target = closest(ready.length ? ready : reach, (o) => n.dist[idxOf(o)]);
      if (!target) return null;
      const steps = n.dist[idxOf(target)];
      return { idx: idxOf(target), chase: target.id, sprint: steps >= 2 && steps <= CONFIG.BOT_SPRINT_TILES };
    });
  } else if (holders.length) {
    // Sin la bomba: alejarse de los portadores por el camino, no en línea recta (los muros cuentan).
    // Con dos bombas, la amenaza de cada casilla es la distancia al portador más cercano.
    const threat = threatFrom(game, holders);
    const danger = threat.dist[start];
    if (danger >= 0 && danger < 12) {
      wantSprint = danger <= 3;
      go((n) => {
        let best = null;
        let bestScore = -Infinity;
        for (let idx = 0; idx < game.cols * game.rows; idx++) {
          const steps = n.dist[idx];
          if (steps <= 0 || steps > 12 || threat.dist[idx] < 0) continue;
          const score = threat.dist[idx] - 0.4 * steps;
          if (score > bestScore) { best = idx; bestScore = score; }
        }
        return best === null ? null : { idx: best };
      });
    } else if (!goToBoost(10)) wantSprint = false;
  } else {
    goToBoost(10);   // sin bomba en juego: pasear hacia un acelerador cercano
  }

  if (wantSprint && sprintReady) p.input.sprint = true;
}

function runBot(game, p) {
  const ai = p.ai || (p.ai = { nextThink: 0, route: [], chase: null, final: null });
  if (game.time >= ai.nextThink) {
    ai.nextThink = game.time + CONFIG.BOT_THINK_SECONDS * (0.7 + Math.random() * 0.6);
    if (Math.random() >= CONFIG.BOT_MISTAKE_CHANCE) botPlan(game, p, ai);
  }
  // Seguir el camino: cada tick apunta a la siguiente casilla, no solo al replanificar.
  while (ai.route.length && Math.hypot(ai.route[0].x - p.x, ai.route[0].y - p.y) < 10) ai.route.shift();
  const chased = ai.chase && game.players.get(ai.chase);
  const goal = ai.route[0] || (chased && chased.alive ? chased : ai.final);
  if (goal) steer(p, goal.x, goal.y);
  else p.input.left = p.input.right = p.input.up = p.input.down = false;
}

function moveRoutePlayer(game, p, dt, events) {
  if (p.routeFinished) return;
  const route = game.route;
  if (p.bot) steerRouteBot(route, p);
  movePlayerOnRoute(game, p, dt, events);
}

// ¿Hay una repisa justo encima de la cabeza? Con una, el salto se frena contra ella.
function ceilingAbove(route, p, ahead = 0) {
  const r = CONFIG.COIN_ROUTE_PLAYER_RADIUS;
  const head = p.y - route.playerHeight;
  return route.platforms.some((platform) => platform.kind !== 'ground'
    && p.x + ahead + r > platform.x && p.x - r < platform.x + platform.w
    && platform.y + platform.h <= head && platform.y + platform.h > head - 60);
}

// Teclas del bot en las rutas: va a la derecha y salta ante un bloque o un hueco por el que cabe.
// Si para saltar un bloque tiene una repisa encima, retrocede hasta salir de debajo (sin caerse por el
// borde de su suelo) y salta desde ahí.
function steerRouteBot(route, p) {
  const r = CONFIG.COIN_ROUTE_PLAYER_RADIUS;
  const ground = route.platforms.find((platform) => platform.kind === 'ground' && platform.x <= p.x && platform.x + platform.w > p.x);
  const nextGround = route.platforms.find((platform) => platform.kind === 'ground' && platform.x > p.x);
  const nearObstacle = route.platforms.some((platform) => platform.kind === 'block'
    && platform.x > p.x + 10 && platform.x < p.x + 116 && platform.y < p.y - 4);   // solo si le corta el paso (desde una repisa, no)
  // Antes solo saltaba los huecos de más de 36 px y se caía en los de 34; ahora, cualquiera por el que quepa.
  const nearGap = ground && nextGround && nextGround.x - ground.x - ground.w > r * 2 - 4
    && ground.x + ground.w - p.x < 105;
  // Deja de retroceder con carrerilla suficiente (la repisa a 30 px o más) o al llegar al borde de su suelo, y salta ya.
  if (p.botBack && p.onGround && (!ceilingAbove(route, p, 30) || !ground || p.x - r - 6 <= ground.x)) {
    p.botBack = false;
    p.botJumpNow = true;
  }
  if (p.botBack) {
    p.input.right = false;
    p.input.left = true;
    p.input.jump = false;
    return;
  }
  p.input.right = true;
  p.input.left = false;
  if (p.botJumpNow && p.onGround) {
    p.botJumpNow = false;
    p.input.jump = true;
    return;
  }
  // Ante un hueco con una repisa encima, espera a salir de debajo; como mucho, hasta el mismo borde.
  const gapNow = nearGap && (!ceilingAbove(route, p) || ground.x + ground.w - p.x <= r + 4);
  p.input.jump = p.onGround && (nearObstacle || gapNow);
  if (p.input.jump && nearObstacle && ceilingAbove(route, p)) {
    p.input.jump = false;
    p.botBack = true;
  }
}

// Mueve a un jugador por la ruta lateral: paso horizontal, salto, gravedad, monedas y meta.
function movePlayerOnRoute(game, p, dt, events) {
  const route = game.route;
  const jumpHeld = !!(p.input.jump || p.input.up);
  if (jumpHeld && !p.jumpWasDown && p.onGround) {
    p.vy = -CONFIG.COIN_ROUTE_JUMP_SPEED;
    p.onGround = false;
  }
  p.jumpWasDown = jumpHeld;

  const direction = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
  const oldX = p.x;
  p.x = Math.max(CONFIG.COIN_ROUTE_PLAYER_RADIUS, Math.min(route.goalX, p.x + direction * CONFIG.COIN_ROUTE_SPEED * dt));
  const radius = CONFIG.COIN_ROUTE_PLAYER_RADIUS;
  const playerTop = p.y - route.playerHeight;
  for (const platform of route.platforms) {
    if (platform.kind === 'ground' || p.x + radius <= platform.x || p.x - radius >= platform.x + platform.w) continue;
    if (playerTop < platform.y + platform.h && p.y > platform.y) {
      p.x = direction > 0 ? platform.x - radius : platform.x + platform.w + radius;
      break;
    }
  }
  p.stats.distance += Math.abs(p.x - oldX);

  const previousY = p.y;
  p.vy = Math.min(1050, p.vy + CONFIG.COIN_ROUTE_GRAVITY * dt);
  let nextY = p.y + p.vy * dt;
  p.onGround = false;
  if (p.vy >= 0) {
    let landing = null;
    for (const platform of route.platforms) {
      if (p.x + radius <= platform.x || p.x - radius >= platform.x + platform.w) continue;
      if (previousY <= platform.y + 2 && nextY >= platform.y && (!landing || platform.y < landing.y)) landing = platform;
    }
    if (landing) { nextY = landing.y; p.vy = 0; p.onGround = true; }
  } else {
    const previousTop = previousY - route.playerHeight;
    const nextTop = nextY - route.playerHeight;
    for (const platform of route.platforms) {
      if (p.x + radius <= platform.x || p.x - radius >= platform.x + platform.w) continue;
      const underside = platform.y + platform.h;
      if (previousTop >= underside && nextTop <= underside) { nextY = underside + route.playerHeight; p.vy = 0; break; }
    }
  }
  p.y = nextY;

  if (p.onGround && p.x >= p.checkpointX + 820 && p.checkpointX < route.goalX - 600) {
    p.checkpointX = Math.min(route.goalX - 260, p.checkpointX + 900);
    events.push({ type: 'route_checkpoint', by: p.id });
  }
  if (p.y > route.height + 80) {
    p.x = p.checkpointX;
    p.y = route.floorY;
    p.vx = p.vy = 0;
    p.onGround = true;
    p.input.right = p.bot;
    events.push({ type: 'route_respawn', by: p.id });
  }

  const centerY = p.y - route.playerHeight * 0.55;
  for (const coin of game.coins.values()) {
    if (p.coinsTaken.has(coin.id) || Math.hypot(coin.x - p.x, coin.y - centerY) > 27) continue;
    p.coinsTaken.add(coin.id);
    p.coins += coin.value;
    p.stats.coins += coin.value;
    events.push({ type: 'coin', by: p.id, id: coin.id, x: coin.x, y: coin.y, value: coin.value });
  }

  if (p.x >= route.goalX) {
    p.routeFinished = true;
    p.input.right = p.input.left = false;
    events.push({ type: 'route_finish', by: p.id, coins: p.coins });
  }
}

function stepCoinRoute(game, dt) {
  game.time += dt;
  const events = [];
  for (const p of alivePlayers(game)) {
    p.stats.survivalTime += dt;
    moveRoutePlayer(game, p, dt, events);
  }
  const players = alivePlayers(game);
  const ended = players.length > 0 && (players.every((p) => p.routeFinished) || game.time >= CONFIG.COIN_RUSH_SECONDS);
  const highest = players.length ? Math.max(...players.map((p) => p.coins)) : 0;
  const winnerIds = ended ? players.filter((p) => p.coins === highest).map((p) => p.id) : [];
  return { events, winnerId: winnerIds[0] || null, winnerIds };
}

// Avanza la partida dt segundos. Devuelve lo que ha pasado y, si la hay, el id del ganador.
function step(game, dt) {
  if (game.route) return stepCoinRoute(game, dt);
  game.time += dt;
  const events = [];
  for (const p of alivePlayers(game)) {
    p.stats.survivalTime += dt;
    if (p.bot) runBot(game, p);
    trySprint(game, p, events);
    tryJump(game, p, events);
    movePlayer(game, p, dt);
    usePonds(game, p, events);
    useGadgets(game, p, events);
  }
  if (game.mode === 'coinRush') updateCoins(game, events);
  else updateBomb(game, dt, events);
  updateZone(game, events);
  const winnerIds = game.mode === 'coinRush'
    ? findCoinWinners(game)
    : (findWinner(game) === null ? [] : [findWinner(game)]);
  return { events, winnerId: winnerIds[0] || null, winnerIds };
}

// Gana el último jugador vivo. (Si los vivos se desconectan todos, el último eliminado.)
function findWinner(game) {
  const all = [...game.players.values()];
  const alive = all.filter((p) => p.alive);
  if (alive.length > 1 || all.length === 0) return null;
  if (alive.length === 1) return alive[0].id;
  return all.sort((a, b) => b.outOrder - a.outOrder)[0].id;
}

// Efectos activos de un jugador, para que el cliente los dibuje: t = trampa, g = chicle, b = acelerador, s = esprint,
// l = lupa, m = imán, i = hielo, h = escudo, d = moneda doble, f = niebla, j = lleva un salto guardado.
function effectsOf(game, p) {
  return (game.time < p.frozenUntil ? 't' : '') + (game.time < p.slowUntil ? 'g' : '') + (game.time < p.boostUntil ? 'b' : '')
    + (game.time < p.sprintUntil ? 's' : '') + (game.time < p.lensUntil ? 'l' : '') + (game.time < p.magnetUntil ? 'm' : '')
    + (game.time < p.iceUntil ? 'i' : '') + (game.time < p.shieldUntil ? 'h' : '') + (game.time < p.doubleUntil ? 'd' : '')
    + (hiddenInFog(game, p) ? 'f' : '') + (p.jumps > 0 ? 'j' : '');
}

// Segundos que faltan para poder volver a esprintar (0 = listo).
function sprintWait(game, p) {
  return Math.max(0, Math.ceil((p.sprintReadyAt - game.time) * 10) / 10);
}

module.exports = {
  createGame, step, effectsOf, zoneInfo, zoneBounds, sprintWait, itemCount, TILE, RADIUS, GADGET_RADIUS, SPEED, TICK_MS,
  MAP_THEMES, MAP_SIZES, GAME_MODES, isCoinMode, SHAPES, SKIN_COLORS,
};
