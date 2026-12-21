'use strict';
// Parte visual de la partida: dibuja el mapa en el canvas y lee el teclado.
// No decide nada: solo muestra lo que manda el servidor y le envía las teclas pulsadas.

const Game = (() => {
  // Cada jugador conserva una silueta y un color propios.
  const COLORS = ['#ff6b6b', '#4dabf7', '#69db7c', '#f783ac', '#da77f2', '#ff922b', '#38d9a9', '#f1f3f5'];
  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'pentagon'];
  const SYMBOLS = ['●', '■', '▲', '◆', '★', '⬢', '✚', '⬟'];
  // Efectos activos que envía el servidor para cada jugador: t = trampa, g = chicle, b = acelerador, l = lupa, m = imán,
  // i = hielo, h = escudo, d = moneda doble (el esprint, s, no tiene icono).
  const EFFECTS = { t: 'trap', g: 'gum', b: 'boost', l: 'lens', m: 'magnet', i: 'ice', h: 'shield', d: 'double', f: 'fog', j: 'jump' };   // j: lleva un salto guardado
  const THEMES = {
    // Bosque, desierto y ruinas: el pixel art de antes de la sesión 47 (vuelto en la sesión 51).
    forest: { floor: '#75cf7a', detail: '#a4e584', shade: '#55ad6c', obstacle: '#207353' },
    desert: { floor: '#75cf7a', detail: '#a4e584', shade: '#55ad6c', obstacle: '#8c573a' },
    ruins: { floor: '#75cf7a', detail: '#a4e584', shade: '#55ad6c', obstacle: '#373552' },
    beach: { floor: '#f0ce84', detail: '#ffe5a7', shade: '#d1a96a', obstacle: '#986443' },
    jungle: { floor: '#315b43', detail: '#91b75c', shade: '#214735', obstacle: '#23543e' },
  };
  // Los tres mapas pixelados de antes se dibujan con las funciones «Classic»; playa y jungla, con las nuevas.
  const CLASSIC_THEMES = { forest: true, desert: true, ruins: true };
  const isClassic = (theme) => CLASSIC_THEMES[theme] === true || !(theme in THEMES);
  // En la playa, el mar ocupa las últimas columnas: desde el 65 % del ancho (igual que en server/game.js).
  const beachShoreCol = () => Math.round(map.cols * 26 / 40);
  const DARK = '#0d101a';
  // Color de peligro (bomba, flechas, mecha urgente) según la paleta elegida en los ajustes; ver setPalette.
  const PALETTE_DANGER = { normal: '#ff6b6b', contrast: '#d10025', colorblind: '#e6007e' };
  let DANGER = PALETTE_DANGER.normal;
  let palette = 'normal';           // paleta elegida: con «contrast» y «colorblind» el rótulo lleva fondo y los jugadores un dorsal
  const YOU = '#ffd43b';            // color de la marca «tú» (aro y flecha): amarillo, el mismo de la lupa
  const FUSE_URGENT_SECONDS = 5;   // aviso visual de la mecha (no es un valor de equilibrio: la bomba dura lo que diga el servidor)
  // Teclas por defecto; el jugador puede cambiarlas en los ajustes (Settings → setKeys). Las flechas siempre mueven.
  const DEFAULT_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'Space', jump: 'KeyE' };
  const buildKeyMap = (k) => ({
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    [k.up]: 'up', [k.down]: 'down', [k.left]: 'left', [k.right]: 'right',
  });
  let KEYS = buildKeyMap(DEFAULT_KEYS);
  let sprintCode = DEFAULT_KEYS.sprint;
  let jumpCode = DEFAULT_KEYS.jump;
  let rafId = 0;                    // bucle de dibujo pendiente (para no tener nunca dos a la vez)

  let canvas, ctx, map, gadgets, players, myId, sendInput, minimapWalls;
  // Bombas en juego (una o, con 6 o más jugadores, dos), cada una con su portador, tipo y segundos de mecha
  // según el último estado (se afinan al dibujar). Cada elemento: { holder, type, left }.
  let bombs = [];
  let bombStamp = 0;                // instante en que llegó ese estado
  let coins = new Map();
  let running = false;
  let lastTime = 0;
  let blasts = [];                  // explosiones que se están dibujando
  // Partículas de las explosiones: un grupo fijo de arrays reutilizados (nada se crea al dibujar).
  const PART_MAX = 96;
  const PART_LIFE = 700;            // ms que dura cada chispa
  const part = { n: 0, x: new Float32Array(PART_MAX), y: new Float32Array(PART_MAX), vx: new Float32Array(PART_MAX), vy: new Float32Array(PART_MAX), age: new Float32Array(PART_MAX), size: new Float32Array(PART_MAX), col: new Uint8Array(PART_MAX) };
  // Tres colores por tipo de bomba (el primero es el del anillo): congelante, explosiva y normal.
  const BLAST_COLORS = {
    frozen: ['#64e7ff', '#e9fbff', '#2ea8d4'],
    explosive: ['#ff713c', '#ffd43b', '#a63c22'],
    normal: ['#ffd43b', '#fff3bf', '#ff9f1c'],
    swap: ['#b197fc', '#ece5ff', '#7048e8'],
    jump: ['#69db7c', '#ebfbee', '#2b8a3e'],
  };
  const BLAST_FLAT = [].concat(BLAST_COLORS.normal, BLAST_COLORS.frozen, BLAST_COLORS.explosive, BLAST_COLORS.swap, BLAST_COLORS.jump);   // color de chispa = tipo * 3 + tono
  const BLAST_KIND = { normal: 0, frozen: 1, explosive: 2, swap: 3, jump: 4 };
  const SHAKE_MS = 260;             // temblor corto y suave de la pantalla al explotar
  const SHAKE_PX = 5;
  const shake = { start: -1e9, amp: 0, x: 0, y: 0 };
  const lastCam = { x: 0, y: 0, w: 0, h: 0 };   // cámara del último cuadro, para saber si la explosión se ve
  let partStamp = 0;                // instante del último paso de las partículas
  let reduceFx = false;             // «Reducir efectos» de los ajustes (además de prefers-reduced-motion)
  let pulled = [];                  // monedas que el imán está atrayendo (solo animación)
  let overlays = [];                // paneles de la interfaz que flotan sobre el mapa
  const spectator = { x: 0, y: 0 }; // cámara libre cuando estás eliminado
  const AUTO_CAM_IDLE_MS = 4000;    // sin tocar las teclas, la cámara del espectador vuelve sola a seguir la acción
  let manualCamAt = -1e9;           // última vez que el espectador movió la cámara a mano
  let focusOverride = null;         // repetición final: la cámara mira a este punto ({ x, y }) en vez de a ti
  const onScreen = [];              // dónde cae cada jugador vivo en la pantalla (se reutiliza en cada cuadro)
  const view = { tx: 0, ty: 0, dpr: 1 };   // desplazamiento de la cámara y píxeles por unidad del cuadro que se dibuja
  const gadgetSprites = {};         // imagen precreada de cada tipo de gadget (con su sombra)
  let coinSprite = null;            // y la de la moneda
  const playerSprites = new Map();  // cuerpo de cada jugador (figura, color, dorsal y aro «tú»), precreado una vez
  const labelSprites = new Map();   // rótulo con el apodo de cada jugador, precreado una vez
  // Emotes rápidos (teclas 1 a 4): burbuja sobre el jugador durante EMOTE_MS. Las caras son un menú fijo.
  const EMOTES = ['😀', '😱', '😡', '👍'];
  const EMOTE_MS = 2000;
  const emoteSprites = [];          // burbuja de cada emote, precreada una vez
  const emotes = new Map();         // id del jugador → { emote, until }
  let zone = null;                  // zona segura que se encoge: { b, n, t, step, steps } (límites en casillas) o null
  const input = { up: false, down: false, left: false, right: false, jump: false };

  function start(data, id, onInput) {
    canvas = document.getElementById('canvas');
    ctx = canvas.getContext('2d');
    map = data;
    myId = id;
    sendInput = onInput;
    emotes.clear();
    bombs = [];
    blasts = [];
    part.n = 0;
    shake.amp = 0;
    pulled = [];
    zone = data.zone || null;
    gadgets = new Map(data.gadgets.map((g) => [g.id, g]));
    coins = new Map((data.coins || []).map((coin) => [coin.id, coin]));
    players = new Map(data.players.map((p) => [p.id, { ...p, drawX: p.x, drawY: p.y }]));
    // Un espectador (que no está en la partida) empieza mirando el centro del mapa.
    if (!players.has(id)) Object.assign(spectator, { x: map.cols * map.tile / 2, y: map.rows * map.tile / 2 });
    manualCamAt = -1e9;
    minimapWalls = data.route ? null : buildMinimap();
    releaseBackground();   // el mapa es nuevo: la caché del anterior ya no vale
    resetSprites();
    overlays = [...document.querySelectorAll(OVERLAYS)];
    overlayFaded.length = 0;
    for (const el of overlays) el.classList.remove('see-through');
    watchOverlays();
    Object.keys(input).forEach((k) => { input[k] = false; });
    if (!running) {
      running = true;
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      window.addEventListener('blur', releaseKeys);
      lastTime = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    }
  }

  // Repetición final: fija la cámara en un punto (o null para volver a lo normal).
  function setFocus(point) { focusOverride = point; }

  // Coloca a todos los jugadores donde dice el último estado, sin deslizarse (al saltar atrás en el tiempo).
  function snapPlayers() {
    for (const p of players.values()) { p.drawX = p.x; p.drawY = p.y; }
  }

  function stop() {
    focusOverride = null;
    running = false;
    cancelAnimationFrame(rafId);   // con la pestaña oculta el cuadro pendiente no llega a ver running=false y el siguiente start() crearía un segundo bucle
    releaseBackground();
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    window.removeEventListener('blur', releaseKeys);
  }

  // Nuevas posiciones y estado de la bomba enviados por el servidor.
  function onState(state) {
    bombs = state.bombs || [];
    bombStamp = performance.now();
    zone = state.zone || null;
    const present = new Set();
    for (const s of state.players) {
      present.add(s.id);
      const p = players.get(s.id);
      if (p) Object.assign(p, s);
    }
    for (const id of players.keys()) if (!present.has(id)) players.delete(id);
  }

  // Cosas que pasan en la partida: gadgets usados y explosiones.
  function onEvent(event) {
    if (event.type === 'gadget') {
      gadgets.delete(event.removed);
      gadgets.set(event.added.id, event.added);
      if (event.kind === 'swap' && event.with) {      // intercambio: los dos saltan al sitio del otro sin deslizarse, con un anillo violeta en cada punto
        for (const [id, at] of [[event.by, event.a], [event.with, event.b]]) {
          const q = players.get(id);
          if (q) Object.assign(q, { x: at.x, y: at.y, drawX: at.x, drawY: at.y });
          blasts.push({ x: at.x, y: at.y, radius: 60, effectType: 'swap', start: performance.now() });
        }
      }
    } else if (event.type === 'emote' && EMOTES[event.emote]) {
      emotes.set(event.by, { emote: event.emote, until: performance.now() + EMOTE_MS });
    } else if (event.type === 'jump' && event.to) {   // salto guardado: cae de golpe en el sitio nuevo, con un anillo verde al salir y al caer
      const q = players.get(event.by);
      if (q) Object.assign(q, { x: event.to.x, y: event.to.y, drawX: event.to.x, drawY: event.to.y });
      for (const at of [event.from, event.to]) blasts.push({ x: at.x, y: at.y, radius: 50, effectType: 'jump', start: performance.now() });
    } else if (event.type === 'teleport') {
      const p = players.get(event.by);
      if (p) Object.assign(p, { x: event.to.x, y: event.to.y, drawX: event.to.x, drawY: event.to.y });
    } else if (event.type === 'explosion') {
      const now = performance.now();
      blasts.push({ x: event.x, y: event.y, radius: event.radius || 90, effectType: event.effectType, start: now });
      if (!effectsOff()) spawnBurst(event.x, event.y, event.radius || 90, event.effectType, now);
      if (event.id === myId) Object.assign(spectator, { x: event.x, y: event.y });
    } else if (event.type === 'coin') {
      if (!map.route || event.by === myId) coins.delete(event.id);
      if (event.magnet) pulled.push({ x: event.x, y: event.y, by: event.by, start: performance.now() });
    } else if (event.type === 'coin_spawn') {
      coins.set(event.coin.id, event.coin);
    }
  }

  const effectsOff = () => reduceFx || reducedMotion.matches;

  // Chispas de una explosión en el grupo (si está lleno, se descartan las que sobran) y arranque del temblor
  // (solo si la explosión cae dentro de la pantalla, con un margen).
  function spawnBurst(x, y, radius, effectType, now) {
    const n = Math.min(40, PART_MAX - part.n);
    const speed = Math.max(120, radius * 2.2);
    for (let i = 0; i < n; i++) {
      const k = part.n++;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      part.x[k] = x; part.y[k] = y;
      part.vx[k] = Math.cos(a) * v; part.vy[k] = Math.sin(a) * v;
      part.age[k] = 0;
      part.size[k] = 3 + Math.random() * 3;
      part.col[k] = (BLAST_KIND[effectType] || 0) * 3 + Math.floor(Math.random() * 3);
    }
    const m = 80;
    if (x > lastCam.x - m && x < lastCam.x + lastCam.w + m && y > lastCam.y - m && y < lastCam.y + lastCam.h + m) {
      shake.start = now;
      shake.amp = SHAKE_PX;
    }
  }

  // Avanza las chispas (rozamiento y una pizca de caída) y quita las que han terminado, sin crear arrays.
  function stepParticles(now) {
    const dt = Math.min(0.05, Math.max(0, (now - partStamp) / 1000));
    partStamp = now;
    const drag = Math.exp(-3.5 * dt);
    let live = 0;
    for (let i = 0; i < part.n; i++) {
      const age = part.age[i] + dt * 1000;
      if (age >= PART_LIFE) continue;
      part.x[live] = part.x[i] + part.vx[i] * dt;
      part.y[live] = part.y[i] + part.vy[i] * dt;
      part.vx[live] = part.vx[i] * drag;
      part.vy[live] = part.vy[i] * drag + 60 * dt;
      part.age[live] = age; part.size[live] = part.size[i]; part.col[live] = part.col[i];
      live++;
    }
    part.n = live;
  }

  // Desplazamiento de la pantalla en píxeles enteros: oscila y se apaga en SHAKE_MS (0 si no hay temblor).
  function updateShake(now) {
    const t = now - shake.start;
    if (effectsOff() || t < 0 || t >= SHAKE_MS) { shake.x = 0; shake.y = 0; return; }
    const fade = 1 - t / SHAKE_MS;
    shake.x = Math.round(Math.sin(t * 0.09) * shake.amp * fade * fade);
    shake.y = Math.round(Math.cos(t * 0.073) * shake.amp * fade * fade);
  }

  // A quién sigue la cámara automática del espectador: el portador de la primera bomba; en Coin Rush (o en la pausa
  // entre bombas), quien lleva más monedas o, si no, el primer jugador vivo. Sin crear nada: se recorre el mapa.
  function actionFocus() {
    for (let i = 0; i < bombs.length; i++) {
      const p = bombs[i].holder !== null ? players.get(bombs[i].holder) : null;
      if (p && p.alive) return p;
    }
    let best = null;
    for (const p of players.values()) {
      if (!p.alive) continue;
      if (!best || (p.coins || 0) > (best.coins || 0)) best = p;
    }
    return best;
  }

  const isSpectator = () => {
    const me = players.get(myId);
    return !me || !me.alive;
  };

  // ---------- Teclado ----------

  function onKey(e) {
    // Esprint (Espacio por defecto): se envía una sola petición por pulsación (mantenerla no la repite).
    if (e.code === sprintCode) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (map && map.route) {
        if (e.type === 'keyup') sendInput({ ...input, jump: false });
        else if (!e.repeat && !isSpectator()) sendInput({ ...input, jump: true });
        return;
      }
      if (e.type === 'keydown' && !e.repeat && !isSpectator()) sendInput({ ...input, sprint: true });
      return;
    }
    // Salto guardado (E por defecto): una petición por pulsación, como el esprint.
    if (e.code === jumpCode) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat && !isSpectator()) sendInput({ ...input, jump: true });
      return;
    }
    const dir = KEYS[e.code];
    if (!dir || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    const pressed = e.type === 'keydown';
    if (input[dir] === pressed) return;
    input[dir] = pressed;
    sendInput({ ...input });
  }

  function releaseKeys() {
    Object.keys(input).forEach((k) => { input[k] = false; });
    sendInput({ ...input });
  }

  // ---------- Dibujo ----------

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    // Suavizado: la posición dibujada se acerca poco a poco a la última que envió el servidor.
    const k = Math.min(1, dt * 18);
    for (const p of players.values()) {
      p.drawX += (p.x - p.drawX) * k;
      p.drawY += (p.y - p.drawY) * k;
    }
    if (isSpectator()) {
      const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (dx || dy || input.up || input.down || input.left || input.right) manualCamAt = now;
      const target = now - manualCamAt > AUTO_CAM_IDLE_MS ? actionFocus() : null;
      if (target) {
        // Cámara automática (modo proyector): se acerca con suavidad a quien protagoniza la partida.
        const f = Math.min(1, dt * 3);
        spectator.x += (target.drawX - spectator.x) * f;
        spectator.y += (target.drawY - spectator.y) * f;
      }
      spectator.x += dx * 500 * dt;
      spectator.y += dy * 500 * dt;
      spectator.x = clamp(spectator.x, 0, map.cols * map.tile);
      spectator.y = clamp(spectator.y, 0, map.rows * map.tile);
    }
    draw(now);
    rafId = requestAnimationFrame(frame);
  }

  const ROUTE_PALETTES = {
    ruins: { sky: '#10151d', far: '#1b2931', mid: '#263b42', rock: '#405255', edge: '#a9c1b6', top: '#c4d2bc', shine: '#a9f3dd', trim: '#647a76' },
    forest: { sky: '#102329', far: '#1a3b39', mid: '#285342', rock: '#345f43', edge: '#90c66c', top: '#b8dc76', shine: '#daf18c', trim: '#5d9155' },
    crystal: { sky: '#171329', far: '#292347', mid: '#403365', rock: '#514576', edge: '#9fa9ff', top: '#c3c4ff', shine: '#a7f2ff', trim: '#7772ad' },
    desert: { sky: '#382333', far: '#68424b', mid: '#98604a', rock: '#a66c49', edge: '#edb76b', top: '#f5d28a', shine: '#fff0aa', trim: '#c28a57' },
    jungle: { sky: '#101e22', far: '#1c3530', mid: '#234b36', rock: '#32603b', edge: '#85ba55', top: '#b0d96b', shine: '#d8ef93', trim: '#4e8148' },
    volcano: { sky: '#180f1a', far: '#351a24', mid: '#582522', rock: '#74332b', edge: '#cf5e35', top: '#f09942', shine: '#ffd36e', trim: '#a84a31' },
    swamp: { sky: '#121b22', far: '#21352c', mid: '#314b32', rock: '#3e5b3a', edge: '#86a457', top: '#afc26e', shine: '#d8e896', trim: '#607a45' },
    sky: { sky: '#192a47', far: '#365785', mid: '#5479a3', rock: '#597f9d', edge: '#a5dcdf', top: '#d1f4df', shine: '#fff2a1', trim: '#7faab6' },
    temple: { sky: '#102124', far: '#193b3c', mid: '#245252', rock: '#38686a', edge: '#88c9bc', top: '#b5e3c9', shine: '#e9ffd4', trim: '#518a80' },
    night: { sky: '#101421', far: '#202843', mid: '#303858', rock: '#3b465c', edge: '#7b9da7', top: '#afc3b9', shine: '#b7e8ff', trim: '#596b78' },
  };

  function drawCoinRoute(now, w, h) {
    const route = map.route;
    const me = players.get(myId);
    const focus = (me && me.alive ? me : actionFocus()) || { drawX: route.startX, drawY: route.floorY };
    const camX = clamp(focus.drawX - w * 0.34, 0, Math.max(0, route.width - w));
    const camY = clamp(focus.drawY - h * 0.69, 0, Math.max(0, route.height - h));
    const colors = ROUTE_PALETTES[route.theme] || ROUTE_PALETTES.ruins;
    drawRouteBackdrop(route, colors, camX, w, h, now);
    view.tx = -camX;
    view.ty = -camY;
    ctx.save();
    ctx.translate(-camX, -camY);

    for (const item of route.decor) {
      if (item.x < camX - 80 || item.x > camX + w + 80) continue;
      drawRouteDecoration(item, colors, route.theme, now);
    }
    for (const platform of route.platforms) {
      if (platform.x + platform.w < camX - 12 || platform.x > camX + w + 12) continue;
      drawRoutePlatform(platform, colors, platform.kind === 'ground' ? route.theme : 'block');
    }

    for (const coin of coins.values()) {
      if (coin.x < camX - 30 || coin.x > camX + w + 30) continue;
      drawPixelCoin(coin.x, coin.y, now);
    }
    drawRouteGoal(route, colors, now);
    for (const p of players.values()) {
      if (!p.alive || p.drawX < camX - 80 || p.drawX > camX + w + 80) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.fillRect(Math.round(p.drawX - 15), Math.round(p.drawY - 3), 30, 5);
      const bodyY = p.drawY - route.playerHeight / 2;
      blit(playerSprite(p), p.drawX, bodyY);
      const tag = labelSprite(p);
      blit(tag, p.drawX, bodyY - map.radius - tag.hh / view.dpr - 5);
    }
    ctx.restore();

    const progress = me ? clamp(me.drawX / route.goalX, 0, 1) : 0;
    ctx.fillStyle = 'rgba(7, 13, 18, 0.82)';
    ctx.fillRect(Math.max(18, w * 0.28), 16, Math.min(350, w * 0.42), 16);
    ctx.fillStyle = colors.trim;
    ctx.fillRect(Math.max(22, w * 0.28 + 4), 20, Math.min(342, w * 0.42 - 8), 8);
    ctx.fillStyle = colors.shine;
    ctx.fillRect(Math.max(22, w * 0.28 + 4), 20, Math.max(0, (Math.min(342, w * 0.42 - 8)) * progress), 8);
    ctx.fillStyle = '#f4f1d8';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${t(`coin_level_${route.level}`)}  ·  ${me ? me.coins || 0 : 0} ◈`, w / 2, 52);
    view.tx = 0;
    view.ty = 0;
  }

  function drawRouteBackdrop(route, colors, camX, w, h, now) {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, colors.sky);
    gradient.addColorStop(0.58, colors.far);
    gradient.addColorStop(1, colors.mid);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const start = Math.floor(camX / 150) - 2;
    const end = Math.ceil((camX + w) / 150) + 2;
    for (let i = start; i < end; i++) {
      const x = i * 150 - camX * 0.26;
      const seed = Math.abs((i * 73 + route.level * 131) % 97);
      ctx.fillStyle = i % 2 ? colors.far : colors.mid;
      ctx.beginPath();
      ctx.moveTo(x - 70, h * 0.57);
      ctx.lineTo(x + 3, h * (0.23 + seed / 520));
      ctx.lineTo(x + 75, h * 0.57);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(5, 10, 16, 0.3)';
      ctx.fillRect(x - 10, h * 0.28, 20, h * 0.34);
      if (route.theme === 'ruins') {
        ctx.fillStyle = i % 3 ? '#1b252c' : '#23383b';
        ctx.fillRect(Math.round(x + 22), Math.round(h * 0.37), 9, Math.round(h * 0.2));
        ctx.fillRect(Math.round(x + 13), Math.round(h * 0.35), 26, 7);
        ctx.fillStyle = 'rgba(177, 235, 213, 0.44)';
        ctx.fillRect(Math.round(x - 27), Math.round(h * (0.32 + (seed % 4) * 0.025)), 3, 24 + seed % 36);
      }
      if (seed % 3 === 0) {
        ctx.fillStyle = colors.shine;
        ctx.globalAlpha = 0.36 + Math.sin(now / 600 + seed) * 0.14;
        ctx.fillRect(Math.round(x - 39), Math.round(h * 0.42), 3, 3);
        ctx.globalAlpha = 1;
      }
    }
    if (route.theme === 'ruins') {
      // Techo de caverna a bloques, siluetas de estalactitas y una neblina fría como en la referencia.
      ctx.fillStyle = '#090d13';
      ctx.fillRect(0, 0, w, 34);
      for (let i = Math.floor(camX / 64) - 1; i < Math.ceil((camX + w) / 64) + 1; i++) {
        const x = i * 64 - camX;
        const drop = 34 + Math.abs((i * 37 + 89) % 74);
        ctx.fillStyle = i % 2 ? '#10171e' : '#141c23';
        ctx.fillRect(Math.round(x), 27, 24, drop);
        ctx.fillRect(Math.round(x + 9), 27, 24, Math.max(14, drop - 18));
        ctx.fillStyle = '#26363a';
        ctx.fillRect(Math.round(x + 10), 30 + drop, 8, 12);
      }
      const mist = ctx.createLinearGradient(0, h * 0.36, 0, h * 0.73);
      mist.addColorStop(0, 'rgba(151, 196, 184, 0)');
      mist.addColorStop(1, 'rgba(151, 196, 184, 0.17)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, h * 0.35, w, h * 0.38);
    }
  }

  function drawRoutePlatform(p, colors, kind) {
    ctx.fillStyle = '#11171d';
    ctx.fillRect(Math.floor(p.x), Math.floor(p.y), Math.ceil(p.w), Math.ceil(p.h));
    ctx.fillStyle = colors.rock;
    ctx.fillRect(Math.floor(p.x + 3), Math.floor(p.y + 3), Math.max(0, Math.ceil(p.w - 6)), Math.max(0, Math.ceil(p.h - 3)));
    ctx.fillStyle = colors.edge;
    ctx.fillRect(Math.floor(p.x), Math.floor(p.y), Math.ceil(p.w), 8);
    ctx.fillStyle = colors.top;
    ctx.fillRect(Math.floor(p.x + 3), Math.floor(p.y + 2), Math.max(0, Math.ceil(p.w - 6)), 3);
    if (kind === 'block') {
      for (let y = p.y + 9, row = 0; y < p.y + p.h; y += 14, row++) {
        ctx.fillStyle = row % 2 ? colors.trim : colors.rock;
        for (let x = p.x + (row % 2 ? 0 : 12); x < p.x + p.w; x += 24) ctx.fillRect(Math.floor(x), Math.floor(y), 19, 3);
      }
      ctx.fillStyle = colors.shine;
      ctx.fillRect(Math.floor(p.x + 8), Math.floor(p.y + 12), 3, 3);
      ctx.fillRect(Math.floor(p.x + p.w - 12), Math.floor(p.y + p.h - 9), 3, 3);
    } else {
      for (let x = p.x + 14; x < p.x + p.w - 8; x += 43) {
        ctx.fillStyle = colors.trim;
        ctx.fillRect(Math.floor(x), Math.floor(p.y + 17), 3, Math.min(15, p.h - 18));
        ctx.fillStyle = colors.edge;
        ctx.fillRect(Math.floor(x + 8), Math.floor(p.y + 26), 5, 3);
      }
    }
    if (p.kind === 'ground' || kind === 'ruins') {
      ctx.fillStyle = 'rgba(10, 14, 18, 0.5)';
      for (let x = p.x + 22; x < p.x + p.w - 12; x += 67) ctx.fillRect(Math.floor(x), Math.floor(p.y + p.h - 10), 13, 4);
    }
  }

  function drawRouteDecoration(item, colors, theme, now) {
    const x = Math.floor(item.x);
    const y = Math.floor(item.y);
    if (item.type === 'stalactite') {
      const length = 84 + item.seed % 90;
      ctx.fillStyle = '#152026'; ctx.fillRect(x - 14, y, 28, 12);
      ctx.fillRect(x - 10, y + 10, 20, Math.floor(length * 0.56));
      ctx.fillRect(x - 6, y + Math.floor(length * 0.45), 12, Math.floor(length * 0.34));
      ctx.fillRect(x - 3, y + Math.floor(length * 0.72), 6, Math.floor(length * 0.22));
      ctx.fillStyle = '#405355'; ctx.fillRect(x - 8, y + 10, 4, Math.floor(length * 0.45));
      ctx.fillStyle = '#99b5a9'; ctx.fillRect(x - 6, y + 18, 2, Math.floor(length * 0.24));
      return;
    }
    if (item.type === 'crystal') {
      ctx.fillStyle = 'rgba(104, 243, 224, 0.14)'; ctx.fillRect(x - 29, y - 54, 58, 70);
      ctx.fillStyle = '#273a4a'; ctx.fillRect(x - 15, y - 47, 31, 56);
      ctx.fillStyle = colors.shine;
      ctx.fillRect(x - 8, y - 43, 16, 48); ctx.fillRect(x - 14, y - 24, 28, 25);
      ctx.fillStyle = '#d8fff1'; ctx.fillRect(x - 5, y - 39, 4, 27); ctx.fillRect(x + 7, y - 18, 3, 14);
      return;
    }
    if (item.type === 'pillar') {
      ctx.fillStyle = '#11191d'; ctx.fillRect(x - 22, y - 108, 44, 112);
      ctx.fillStyle = colors.rock; ctx.fillRect(x - 17, y - 104, 34, 104);
      ctx.fillStyle = colors.edge; ctx.fillRect(x - 23, y - 112, 46, 11);
      ctx.fillStyle = colors.trim; ctx.fillRect(x - 11, y - 83, 6, 79); ctx.fillRect(x + 4, y - 51, 5, 46);
      ctx.fillStyle = colors.shine; ctx.fillRect(x - 2, y - 93, 3, 18);
      return;
    }
    if (item.type === 'torch') {
      ctx.fillStyle = '#181a20'; ctx.fillRect(x - 4, y - 48, 9, 48);
      ctx.fillStyle = '#c17143'; ctx.fillRect(x - 6, y - 49, 13, 7);
      ctx.fillStyle = '#f2b34e'; ctx.fillRect(x - 4, y - 67, 9, 17);
      ctx.fillStyle = '#fff0a0'; ctx.fillRect(x - 2, y - 62, 4, 9);
      ctx.fillStyle = 'rgba(255, 187, 83, 0.16)'; ctx.fillRect(x - 22, y - 78, 42, 18);
      return;
    }
    if (theme === 'ruins') {
      ctx.fillStyle = '#172328'; ctx.fillRect(x - 14, y - 10, 28, 14);
      ctx.fillStyle = colors.trim; ctx.fillRect(x - 9, y - 20, 17, 12);
      ctx.fillStyle = colors.edge; ctx.fillRect(x - 5, y - 23, 8, 3);
      ctx.fillStyle = '#9bdbc3'; ctx.fillRect(x + 12, y - 3, 3, 3);
    } else {
      ctx.fillStyle = colors.trim; ctx.fillRect(x - 18, y - 25, 36, 19);
      ctx.fillStyle = colors.edge; ctx.fillRect(x - 13, y - 34, 26, 15);
      ctx.fillStyle = colors.shine; ctx.fillRect(x - 4, y - 38, 9, 7);
      ctx.fillStyle = 'rgba(220, 244, 154, 0.4)'; ctx.fillRect(x + 19, y - 4, 4, 4);
    }
    if (item.seed % 4 === 0) { ctx.fillStyle = colors.shine; ctx.globalAlpha = 0.45 + Math.sin(now / 300 + item.seed) * 0.25; ctx.fillRect(x + 20, y - 42, 4, 4); ctx.globalAlpha = 1; }
  }

  function drawPixelCoin(x, y, now) {
    const bob = Math.sin(now / 220 + x) * 2;
    const cy = Math.round(y + bob);
    ctx.fillStyle = 'rgba(255, 212, 59, 0.16)'; ctx.fillRect(x - 15, cy - 18, 30, 36);
    ctx.fillStyle = '#58391f'; ctx.fillRect(x - 7, cy - 13, 16, 26);
    ctx.fillStyle = '#df9d2c'; ctx.fillRect(x - 9, cy - 11, 18, 22);
    ctx.fillStyle = '#ffe478'; ctx.fillRect(x - 6, cy - 11, 12, 18);
    ctx.fillStyle = '#fff4bd'; ctx.fillRect(x - 4, cy - 8, 3, 12); ctx.fillRect(x + 2, cy - 5, 3, 9);
    ctx.fillStyle = '#c78625'; ctx.fillRect(x - 1, cy - 8, 2, 14);
  }

  function drawRouteGoal(route, colors, now) {
    const x = route.goalX;
    const base = route.floorY;
    ctx.fillStyle = 'rgba(126, 255, 213, 0.12)'; ctx.fillRect(x - 45, base - 190, 90, 205);
    ctx.fillStyle = '#142024'; ctx.fillRect(x - 31, base - 153, 62, 166);
    ctx.fillStyle = colors.trim; ctx.fillRect(x - 25, base - 151, 50, 162);
    ctx.fillStyle = colors.shine; ctx.fillRect(x - 16, base - 132, 32, 130);
    ctx.fillStyle = '#e9fff4'; ctx.fillRect(x - 5, base - 121, 10, 107);
    ctx.fillStyle = colors.edge; ctx.fillRect(x - 39, base - 163, 78, 13);
    ctx.fillStyle = '#24323a'; ctx.fillRect(x - 45, base + 3, 90, 18);
    ctx.fillStyle = colors.top; ctx.fillRect(x - 41, base + 4, 82, 4);
    const shine = Math.floor(now / 180) % 2 ? '#fff1a8' : colors.shine;
    ctx.fillStyle = shine;
    ctx.fillRect(x - 57, base - 70, 5, 5); ctx.fillRect(x + 51, base - 106, 4, 4);
    ctx.fillRect(x - 40, base - 185, 4, 4); ctx.fillRect(x + 36, base - 31, 5, 5);
  }

  function draw(now) {
    const dpr = window.devicePixelRatio || 1;
    if (dpr !== view.dpr) { view.dpr = dpr; resetSprites(); }   // las imágenes precreadas están hechas para una densidad
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (map.route) { drawCoinRoute(now, w, h); return; }

    const mapW = map.cols * map.tile;
    const mapH = map.rows * map.tile;
    const me = players.get(myId);
    const focus = focusOverride || (isSpectator() ? spectator : { x: me.drawX, y: me.drawY });
    // La cámara sigue al jugador (o al espectador) sin salirse del mapa.
    const camX = mapW <= w ? (mapW - w) / 2 : clamp(focus.x - w / 2, 0, mapW - w);
    const camY = mapH <= h ? (mapH - h) / 2 : clamp(focus.y - h / 2, 0, mapH - h);

    ctx.fillStyle = DARK;
    ctx.fillRect(0, 0, w, h);
    lastCam.x = camX; lastCam.y = camY; lastCam.w = w; lastCam.h = h;
    updateShake(now);
    // El temblor solo mueve el origen de la cámara: la caché del fondo no se toca (se copia desde otro punto).
    const originX = Math.round(camX) + shake.x;
    const originY = Math.round(camY) + shake.y;
    drawBackground(originX, originY, w, h, dpr);
    ctx.save();
    view.tx = -originX;
    view.ty = -originY;
    ctx.translate(view.tx, view.ty);
    if (zone) drawZone(camX, camY, w, h, now);

    // Solo se dibujan las monedas y los gadgets que caen dentro de la pantalla (con margen para su sombra y su trazo).
    const coinR = map.tile * 0.22;
    const coinM = coinR * 1.25 + 6;
    if (!coinSprite) coinSprite = makeSprite(coinM, (c, cx, cy) => drawCoin(c, cx, cy, coinR));
    for (const coin of coins.values()) {
      if (coin.x + coinM < camX || coin.x - coinM > camX + w || coin.y + coinM < camY || coin.y - coinM > camY + h) continue;
      blit(coinSprite, coin.x, coin.y);
    }
    // Monedas atraídas por un imán: vuelan hacia el jugador y se encogen en un cuarto de segundo.
    let alive = 0;
    for (const c of pulled) if (now - c.start < 250 && players.has(c.by)) pulled[alive++] = c;
    pulled.length = alive;
    for (const c of pulled) {
      const k = (now - c.start) / 250;
      const p = players.get(c.by);
      drawCoin(ctx, c.x + (p.drawX - c.x) * k, c.y + (p.drawY - c.y) * k, map.tile * 0.22 * (1 - k * 0.6));
    }

    // Gadgets: cada uno dibujado como lo que es, sobre una sombra para que destaque del suelo.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const gadgetM = map.gadgetRadius * 2.2;
    for (const g of gadgets.values()) {
      if (g.x + gadgetM < camX || g.x - gadgetM > camX + w || g.y + gadgetM < camY || g.y - gadgetM > camY + h) continue;
      const type = g.type;
      if (!gadgetSprites[type]) gadgetSprites[type] = makeSprite(gadgetM, (c, cx, cy) => paintGadget(c, type, cx, cy));
      blit(gadgetSprites[type], g.x, g.y);
    }

    // Primero los demás y al final tú: tu figura y tu rótulo quedan siempre encima si se amontonan.
    for (let pass = 0; pass < 2; pass++) for (const p of players.values()) {
      if (!p.alive || (p.id === myId) !== (pass === 1)) continue;
      // Niebla: a los demás no los ves; tú te ves medio transparente (y quien ya no juega, a todos así).
      const fogged = p.fx.includes('f');
      if (fogged && p.id !== myId && !isSpectator()) continue;
      ctx.globalAlpha = fogged ? 0.45 : 1;
      const bomb = bombOf(p.id);
      const hasBomb = bomb !== null;
      if (p.fx.includes('s')) {   // esprint: anillo discontinuo blanco (distinto del anillo rojo de la bomba)
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = -now / 40;
        ctx.strokeStyle = '#f1f3f5';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.drawX, p.drawY, map.radius + (hasBomb ? 14 : 8), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (p.fx.includes('m') && map.magnetRadius) {   // imán: círculo discontinuo con su alcance
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = now / 60;
        ctx.fillStyle = 'rgba(255, 135, 135, 0.12)';
        ctx.strokeStyle = '#ff8787';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.drawX, p.drawY, map.magnetRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (p.fx.includes('d')) {                       // moneda doble: aro dorado alrededor del jugador
        ctx.save();
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.drawX, p.drawY, map.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (p.fx.includes('h')) {                       // escudo: burbuja azul alrededor del jugador
        ctx.save();
        ctx.fillStyle = 'rgba(116, 192, 252, 0.28)';
        ctx.strokeStyle = '#74c0fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.drawX, p.drawY, map.radius + 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (hasBomb) {
        ctx.strokeStyle = DANGER;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.drawX, p.drawY, map.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      blit(playerSprite(p), p.drawX, p.drawY);       // figura, color, dorsal y aro «tú» (imagen precreada)
      if (hasBomb) drawIcon(ctx, 'bomb', p.drawX + map.radius + 16, p.drawY + 2, 12, bomb.type || 'standard', bombFuse(now, bomb));

      // Rótulo con el apodo encima (y fondo según la paleta) y efectos activos debajo, con el mismo dibujo que el gadget.
      const tag = labelSprite(p);
      const tagY = p.drawY - Math.max(shapeReach(p.shape) * map.radius, map.radius + 9) - tag.hh / view.dpr;
      blit(tag, p.drawX, tagY);
      const emote = emotes.get(p.id);
      if (emote && now < emote.until) blit(emoteSprite(emote.emote), p.drawX, tagY - tag.hh / view.dpr - 24);
      let fxCount = 0;
      for (let i = 0; i < p.fx.length; i++) if (EFFECTS[p.fx[i]]) fxCount++;
      for (let i = 0, n = 0; i < p.fx.length; i++) {
        const type = EFFECTS[p.fx[i]];
        if (type) drawIcon(ctx, type, p.drawX + (n++ - (fxCount - 1) / 2) * 20, p.drawY + map.radius + 13, 8);
      }
    }
    ctx.globalAlpha = 1;

    // Explosiones: un anillo que crece durante medio segundo.
    let live = 0;
    for (const b of blasts) if (now - b.start < 600) blasts[live++] = b;
    blasts.length = live;
    for (const b of blasts) {
      const progress = Math.max(0, (now - b.start) / 600);   // nunca negativo: el primer cuadro puede traer un «now» anterior al del evento
      ctx.strokeStyle = (BLAST_COLORS[b.effectType] || BLAST_COLORS.normal)[0];
      ctx.lineWidth = 8 * (1 - progress) + 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, Math.max(20, b.radius) * progress, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (part.n > 0) drawParticles(now, camX, camY, w, h);
    ctx.restore();

    if (lensActive()) drawLensArrows(w, h, camX, camY);
    drawHolderArrows(w, h, camX, camY, now);

    // Dónde cae cada jugador vivo en la pantalla, para aclarar los paneles que lo tapan.
    let count = 0;
    for (const p of players.values()) {
      if (!p.alive) continue;
      const point = onScreen[count] || (onScreen[count] = { x: 0, y: 0 });
      point.x = p.drawX - camX;
      point.y = p.drawY - camY;
      count++;
    }
    onScreen.length = count;
    drawMinimap(w, h, onScreen);
    fadeOverlays(onScreen);
  }

  // ---------- Zona segura ----------
  // Lo de fuera de la zona se tiñe de oscuro con rayas diagonales y la frontera lleva una línea; el siguiente paso
  // (solo durante el aviso) es otra línea discontinua con rayas en sentido contrario. No depende solo del color.
  // Se dibuja cada cuadro encima del fondo, sin tocar la caché del fondo (los muros no cambian).
  const ZONE_COLOR = '#ffa94d';
  const ZONE_SHADE = 'rgba(13, 16, 26, 0.55)';
  const ZONE_DASH = [12, 8];
  const NO_DASH = [];
  const hatch = { dpr: 0, down: null, up: null };   // tramas de rayas, hechas para la densidad de píxeles actual

  function makeHatch(dpr, flip) {
    const size = 12;
    const cv = document.createElement('canvas');
    cv.width = cv.height = Math.round(size * dpr);
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    c.strokeStyle = 'rgba(255, 169, 77, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    for (let k = -1; k <= 1; k++) {
      c.moveTo(flip ? size : 0, k * size);
      c.lineTo(flip ? 0 : size, k * size + size);
      c.moveTo(flip ? size : 0, k * size + size);
      c.lineTo(flip ? 0 : size, k * size + 2 * size);
    }
    c.stroke();
    const pattern = ctx.createPattern(cv, 'repeat');
    if (pattern.setTransform) pattern.setTransform(new DOMMatrix().scale(1 / dpr));
    return pattern;
  }

  // Rellena el hueco entre dos rectángulos (x, y, ancho, alto) con la trama dada.
  function fillBand(outer, inner, shade, pattern) {
    ctx.beginPath();
    ctx.rect(outer[0], outer[1], outer[2], outer[3]);
    ctx.rect(inner[0], inner[1], inner[2], inner[3]);
    if (shade) { ctx.fillStyle = shade; ctx.fill('evenodd'); }
    ctx.fillStyle = pattern;
    ctx.fill('evenodd');
  }

  // Rectángulos reutilizados (en px del mundo) para no crear listas en cada cuadro.
  const zoneBox = { all: [0, 0, 0, 0], now: [0, 0, 0, 0], next: [0, 0, 0, 0] };
  function setBox(box, b, unit) {
    box[0] = b[0] * unit;
    box[1] = b[1] * unit;
    box[2] = (b[2] - b[0]) * unit;
    box[3] = (b[3] - b[1]) * unit;
  }

  function strokeBox(box, color, width, dash, offset) {
    ctx.setLineDash(dash);
    ctx.lineDashOffset = offset;
    ctx.strokeStyle = DARK;
    ctx.lineWidth = width + 3;
    ctx.strokeRect(box[0], box[1], box[2], box[3]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(box[0], box[1], box[2], box[3]);
    ctx.setLineDash(NO_DASH);
  }

  function ensureHatch() {
    if (hatch.dpr === view.dpr && hatch.down) return;
    hatch.dpr = view.dpr;
    hatch.down = makeHatch(view.dpr, false);
    hatch.up = makeHatch(view.dpr, true);
  }

  // `unit` es el tamaño de una casilla en el sistema de coordenadas actual (la casilla del mundo o los píxeles del minimapa).
  function paintZone(area, unit) {
    ensureHatch();
    setBox(zoneBox.now, zone.b, unit);
    if (zone.step > 0) {
      fillBand(area, zoneBox.now, ZONE_SHADE, hatch.down);
    }
    if (zone.n) {
      setBox(zoneBox.next, zone.n, unit);
      fillBand(zoneBox.now, zoneBox.next, null, hatch.up);
    }
  }

  function drawZone(camX, camY, w, h, now) {
    const box = zoneBox.all;
    box[0] = camX - 4; box[1] = camY - 4; box[2] = w + 8; box[3] = h + 8;
    paintZone(box, map.tile);
    ctx.save();
    if (zone.step > 0) strokeBox(zoneBox.now, ZONE_COLOR, 3, NO_DASH, 0);
    if (zone.n) strokeBox(zoneBox.next, ZONE_COLOR, 3, ZONE_DASH, reducedMotion.matches ? 0 : -now / 40);
    ctx.restore();
  }

  // En el minimapa: mismo dibujo, a su escala. Se llama con el origen en la esquina del minimapa.
  function drawMinimapZone(mw, mh) {
    const box = zoneBox.all;
    box[0] = 0; box[1] = 0; box[2] = mw; box[3] = mh;
    paintZone(box, MINI);
    if (zone.step > 0) strokeBox(zoneBox.now, ZONE_COLOR, 2, NO_DASH, 0);
    if (zone.n) strokeBox(zoneBox.next, ZONE_COLOR, 2, ZONE_DASH, 0);
  }

  // ---------- Interfaz transparente ----------
  // Si un jugador pasa por debajo de un panel (marcador, cartel, esprint, leyenda, avisos o
  // minimapa), el panel se vuelve casi transparente para que se vea quién hay debajo.

  const OVERLAYS = '#screen-game .banner, #screen-game .hud, #screen-game .toast, #screen-game .sprint, #screen-game .hint';

  // ¿Algún jugador toca el rectángulo (en coordenadas del canvas)? El margen cubre el apodo y los efectos.
  function playerUnder(points, left, top, right, bottom) {
    const m = map.radius + 18;
    for (const pt of points) {
      if (pt.x + m > left && pt.x - m < right && pt.y + m > top && pt.y - m < bottom) return true;
    }
    return false;
  }

  // Los rectángulos de los paneles (en coordenadas del canvas) solo se miden cuando pueden haber cambiado:
  // al cambiar el tamaño de la ventana, el del canvas o el de un panel (texto nuevo, marcador, panel que se muestra
  // o se oculta; un ResizeObserver lo avisa) y al empezar la partida. Medirlos en cada cuadro obligaba al
  // navegador a recalcular la maquetación seis veces por cuadro.
  const overlayRects = [];     // { left, top, right, bottom } de cada panel visible, en el mismo orden que `overlays`
  const overlayShown = [];     // si cada panel estaba visible cuando se midió
  const overlayFaded = [];     // si cada panel lleva ahora la clase see-through (así solo se toca el DOM cuando cambia)
  let overlaysStale = true;
  let overlayObserver = null;

  const staleOverlays = () => { overlaysStale = true; };
  window.addEventListener('resize', staleOverlays);

  function watchOverlays() {
    overlaysStale = true;
    if (typeof ResizeObserver !== 'function') return;   // sin él, se mide en cada cuadro (como antes)
    if (!overlayObserver) overlayObserver = new ResizeObserver(staleOverlays);
    overlayObserver.disconnect();
    overlayObserver.observe(canvas);
    for (const el of overlays) overlayObserver.observe(el);
  }

  function measureOverlays() {
    const base = canvas.getBoundingClientRect();
    for (let i = 0; i < overlays.length; i++) {
      const el = overlays[i];
      overlayShown[i] = !el.hidden;
      const rect = overlayRects[i] || (overlayRects[i] = { left: 0, top: 0, right: 0, bottom: 0 });
      if (el.hidden) continue;
      const r = el.getBoundingClientRect();
      rect.left = r.left - base.left;
      rect.top = r.top - base.top;
      rect.right = r.right - base.left;
      rect.bottom = r.bottom - base.top;
    }
    overlaysStale = typeof ResizeObserver !== 'function';
  }

  function fadeOverlays(points) {
    for (let i = 0; i < overlays.length; i++) {
      if (overlays[i].hidden !== !overlayShown[i]) overlaysStale = true;   // un panel se ha mostrado o se ha ocultado
    }
    if (overlaysStale) measureOverlays();
    for (let i = 0; i < overlays.length; i++) {
      const el = overlays[i];
      const r = overlayRects[i];
      const faded = !el.hidden && playerUnder(points, r.left, r.top, r.right, r.bottom);
      if (faded !== Boolean(overlayFaded[i])) {
        overlayFaded[i] = faded;
        el.classList.toggle('see-through', faded);
      }
    }
  }

  function noise(x, y, salt = 0) {
    const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // ---------- Imágenes precreadas ----------
  // Los gadgets y las monedas no cambian de aspecto mientras dure la partida, así que se dibujan una sola vez en
  // un canvas pequeño, a la resolución real de la pantalla (devicePixelRatio), y cada cuadro solo se copian.
  // Se rehacen al empezar una partida y si cambia la densidad de píxeles (otra pantalla o zoom del navegador).

  function resetSprites() {
    for (const type of Object.keys(gadgetSprites)) delete gadgetSprites[type];
    coinSprite = null;
    playerSprites.clear();
    labelSprites.clear();
    emoteSprites.length = 0;
  }

  // Burbuja blanca con borde oscuro, la cara dentro y un piquito hacia abajo (precreada; no se escribe texto cada cuadro).
  function emoteSprite(i) {
    if (!emoteSprites[i]) {
      emoteSprites[i] = makeSprite(26, (c, cx, cy) => {
        c.fillStyle = '#ffffff';
        c.strokeStyle = '#1b1f2a';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(cx, cy - 4, 20, 0, Math.PI * 2);
        c.moveTo(cx - 6, cy + 14);
        c.lineTo(cx, cy + 24);
        c.lineTo(cx + 6, cy + 14);
        c.fill();
        c.stroke();
        c.font = '26px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(EMOTES[i], cx, cy - 3);
      });
    }
    return emoteSprites[i];
  }

  // Crea la imagen de un dibujo centrado y de radio máximo `half` (en unidades del mapa).
  // El centro cae justo en un píxel entero para que al copiarla no se emborrone.
  // Con `halfH` la imagen es rectangular (los rótulos de los apodos); sin él, cuadrada.
  function makeSprite(half, paint, halfH = half) {
    const dpr = view.dpr;
    const hd = Math.ceil(half * dpr);
    const hh = Math.ceil(halfH * dpr);
    const off = document.createElement('canvas');
    off.width = hd * 2;
    off.height = hh * 2;
    const c = off.getContext('2d');
    c.scale(dpr, dpr);
    c.lineCap = 'round';   // extremo redondo en todos los iconos (el aspecto de la franja del escudo depende de ello)
    paint(c, hd / dpr, hh / dpr);
    return { canvas: off, hd, hh, size: (hd * 2) / dpr, sizeH: (hh * 2) / dpr };
  }

  // Copia la imagen con su centro en (x, y) del mapa, ajustado al píxel de pantalla más cercano (nítida con cualquier dpr).
  function blit(sprite, x, y) {
    const dx = Math.round((x + view.tx) * view.dpr) - sprite.hd;
    const dy = Math.round((y + view.ty) * view.dpr) - sprite.hh;
    ctx.drawImage(sprite.canvas, dx / view.dpr - view.tx, dy / view.dpr - view.ty, sprite.size, sprite.sizeH);
  }

  // ---------- Jugadores: figura, dorsal, aro «tú» y rótulo ----------
  // El cuerpo de cada jugador y el rótulo con su apodo no cambian durante la partida (solo se mueven), así que se
  // dibujan una vez en una imagen precreada (clave: lo que los distingue) y cada cuadro solo se copian.
  // Lo que cambia (anillos de bomba, escudo, esprint, iconos de efectos) se sigue dibujando encima.

  // Cuánto sobresale cada figura de su radio (la estrella llega a 1,4 veces): para el aro «tú» y para situar el rótulo.
  const SHAPE_REACH = [1, 1.3, 1.35, 1.3, 1.4, 1.15, 1.28, 1.25];   // en el orden de SHAPES
  const shapeReach = (shape) => SHAPE_REACH[Math.max(0, SHAPES.indexOf(shape))];
  const LABEL_H = 20;        // alto del rótulo (con o sin fondo, para que todos queden a la misma altura)
  const ARROW_H = 8;         // flecha «tú» bajo el rótulo del jugador propio
  let measureCtx = null;

  // Qué marcas lleva un jugador, aparte de su figura y su color (función pura, se prueba en test/jugadores.js):
  // `me` (eres tú: aro y flecha), `bot` (jugador del servidor: el id empieza por «bot-», no hace falta nada del servidor),
  // y `dorsal` (número de 1 a 8 en un disco sobre la figura, solo en las paletas de alto contraste y daltónicos: así dos
  // jugadores con la misma figura y colores parecidos se distinguen sin depender del color).
  function playerMarks(p, id, paletteName) {
    const dorsal = (paletteName === 'contrast' || paletteName === 'colorblind') && Number.isInteger(p.index) ? p.index + 1 : 0;
    return {
      me: p.id === id,
      bot: typeof p.id === 'string' && p.id.startsWith('bot-'),
      dorsal,
    };
  }

  // Imagen del cuerpo del jugador: aro «tú» (si eres tú), figura rellena, contorno y dorsal.
  function playerSprite(p) {
    const marks = playerMarks(p, myId, palette);
    const color = p.color || COLORS[p.index % COLORS.length];
    const key = `${p.shape}|${color}|${marks.me}|${marks.dorsal}`;
    let sprite = playerSprites.get(key);
    if (sprite) return sprite;
    const r = map.radius;
    const strong = palette === 'contrast';
    sprite = makeSprite(1.4 * r + 9, (c, cx, cy) => {
      if (marks.me) {   // aro amarillo con borde oscuro, por fuera de la figura
        c.beginPath();
        c.arc(cx, cy, shapeReach(p.shape) * r + 5, 0, Math.PI * 2);
        c.lineWidth = 6;
        c.strokeStyle = DARK;
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = YOU;
        c.stroke();
      }
      shapePath(c, p.shape, cx, cy, r);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = strong ? 5 : 4;
      c.strokeStyle = DARK;
      c.stroke();
      shapePath(c, p.shape, cx, cy, r);
      c.lineWidth = strong ? 2.5 : (marks.me ? 2.5 : 1.5);
      c.strokeStyle = '#f1f3f5';
      c.stroke();
      if (marks.dorsal) {   // disco blanco con el número: se lee igual sobre cualquier color y figura (también la estrella o la cruz)
        c.beginPath();
        c.arc(cx, cy, 8, 0, Math.PI * 2);
        c.fillStyle = '#ffffff';
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = DARK;
        c.stroke();
        c.font = 'bold 12px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = DARK;
        c.fillText(String(marks.dorsal), cx, cy + 0.5);
      }
    });
    playerSprites.set(key, sprite);
    return sprite;
  }

  // Imagen del rótulo con el apodo. Normal: texto con contorno oscuro. Alto contraste: fondo negro con borde blanco.
  // Daltónicos: fondo oscuro con borde del color del jugador. Un robotito delante del nombre marca a los bots y,
  // en el jugador propio, una flecha amarilla bajo el rótulo señala hacia su figura.
  function labelSprite(p) {
    const marks = playerMarks(p, myId, palette);
    const color = p.color || COLORS[p.index % COLORS.length];
    const key = `${p.name}|${palette === 'colorblind' ? color : ''}|${marks.me}|${marks.bot}`;
    let sprite = labelSprites.get(key);
    if (sprite) return sprite;
    const font = `bold ${palette === 'contrast' ? 15 : 14}px system-ui, sans-serif`;
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = font;
    const boxed = palette !== 'normal';
    const iconW = marks.bot ? 15 : 0;
    const pillW = Math.ceil(measureCtx.measureText(p.name).width) + iconW + (boxed ? 14 : 6);
    const arrowH = marks.me ? ARROW_H : 0;
    const H = LABEL_H + arrowH + 6;
    const text = marks.me && !boxed ? YOU : '#ffffff';
    sprite = makeSprite(pillW / 2 + 5, (c, cx, cy) => {
      const left = cx - pillW / 2;
      const top = cy - H / 2 + 3;
      if (boxed) {
        roundRect(c, left, top, pillW, LABEL_H, 7);
        c.fillStyle = palette === 'contrast' ? '#000000' : 'rgba(13, 16, 26, 0.9)';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = marks.me ? YOU : (palette === 'contrast' ? '#ffffff' : color);
        c.stroke();
      }
      const textX = left + (boxed ? 7 : 3) + iconW;
      c.font = font;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      if (!boxed) {
        c.lineJoin = 'round';
        c.lineWidth = 4;
        c.strokeStyle = DARK;
        c.strokeText(p.name, textX, top + LABEL_H / 2 + 1);
      }
      c.fillStyle = text;
      c.fillText(p.name, textX, top + LABEL_H / 2 + 1);
      if (marks.bot) drawBotMark(c, textX - iconW + 1, top + LABEL_H / 2, boxed, text);
      if (marks.me) {   // flecha hacia abajo, hacia tu figura
        const ay = top + LABEL_H + (boxed ? 0 : -3);
        c.beginPath();
        c.moveTo(cx - 7, ay);
        c.lineTo(cx + 7, ay);
        c.lineTo(cx, ay + ARROW_H);
        c.closePath();
        c.lineWidth = 3;
        c.lineJoin = 'round';
        c.strokeStyle = DARK;
        c.stroke();
        c.fillStyle = YOU;
        c.fill();
      }
    }, H / 2);
    labelSprites.set(key, sprite);
    return sprite;
  }

  // Cabeza de robot (antena, cara y dos ojos) de 11 × 10 unidades, con su borde oscuro si no hay fondo.
  function drawBotMark(c, x, y, boxed, ink) {
    c.save();
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x + 5.5, y - 5);
    c.lineTo(x + 5.5, y - 3);
    c.rect(x, y - 3, 11, 8);
    if (!boxed) {
      c.lineWidth = 3;
      c.strokeStyle = DARK;
      c.stroke();
    }
    c.lineWidth = 1.5;
    c.strokeStyle = ink;
    c.stroke();
    c.fillStyle = ink;
    c.fillRect(x, y - 3, 11, 8);
    c.fillStyle = boxed ? '#000000' : DARK;
    c.fillRect(x + 2, y - 0.5, 2.5, 2.5);
    c.fillRect(x + 6.5, y - 0.5, 2.5, 2.5);
    c.restore();
  }

  // Rectángulo de esquinas redondas (sin depender de CanvasRenderingContext2D.roundRect, que no está en todos los navegadores).
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Un gadget del suelo: sombra para que destaque y su icono.
  function paintGadget(c, type, x, y) {
    const trap = type === 'trap';
    c.fillStyle = 'rgba(0, 0, 0, 0.35)';
    c.beginPath();
    c.ellipse(x + 2, y + 4, map.gadgetRadius * (trap ? 1.6 : 1.15), map.gadgetRadius * 0.9, 0, 0, Math.PI * 2);
    c.fill();
    drawIcon(c, type, x, y, map.gadgetRadius * (trap ? 1.3 : 1.2));
  }

  // Luz, profundidad y bordes escalonados de cada mapa (Adriana, rama view-mapas-realistas).
  function drawAtmosphere(c, theme, mapW, mapH, tile) {
    if (isClassic(theme)) return;   // los mapas pixelados de antes no llevan esta capa

    const palettes = {

      forest: ['#142c36', '#2b5841', '#a8eb79'],

      desert: ['#985a42', '#d2a35e', '#ffe4a0'],

      ruins: ['#171b3c', '#453b72', '#75ddf3'],

      beach: ['#cf9e61', '#f4d68e', '#faffdc'],

      jungle: ['#102d2c', '#315b43', '#b6df72'],

    };

    const [deep, mid, light] = palettes[theme] || palettes.forest;

    const wash = c.createLinearGradient(0, 0, mapW * 0.85, mapH);

    wash.addColorStop(0, `${deep}55`);

    wash.addColorStop(0.52, `${mid}12`);

    wash.addColorStop(1, `${deep}66`);

    c.fillStyle = wash;

    c.fillRect(0, 0, mapW, mapH);



    // Grandes manchas de luz facetadas dan profundidad de escenario sin tapar las rutas.

    for (let i = 0; i < 7; i++) {

      const x = mapW * (0.08 + i * 0.145);

      const y = mapH * (0.12 + noise(i, 2, 31) * 0.74);

      const glow = c.createRadialGradient(x, y, tile, x, y, tile * (5.5 + noise(i, 4, 33) * 2));

      glow.addColorStop(0, `${light}22`);

      glow.addColorStop(1, `${light}00`);

      c.fillStyle = glow;

      c.fillRect(x - tile * 8, y - tile * 8, tile * 16, tile * 16);

    }



    // Bordes escalonados inspirados en las siluetas de los fondos pixel art enviados.

    const bands = theme === 'ruins' ? ['#11152f', '#252448', '#514779']

      : (theme === 'forest' || theme === 'jungle') ? ['#102b31', '#1d4437', '#315b43']

        : theme === 'desert' ? ['#9e6045', '#bd8350', '#d7ad6e']

          : ['#bd8e5e', '#d6ad71', '#edcc88'];

    for (const [edge, direction] of [['top', 1], ['bottom', -1]]) {

      for (let layer = 0; layer < bands.length; layer++) {

        const depth = tile * (1.1 + layer * 0.8);

        c.fillStyle = bands[layer];

        c.beginPath();

        c.moveTo(0, edge === 'top' ? 0 : mapH);

        for (let x = 0; x <= mapW + tile; x += tile) {

          const height = depth * (0.42 + noise(Math.floor(x / tile), layer, edge === 'top' ? 51 : 61) * 0.8);

          c.lineTo(x, edge === 'top' ? height : mapH - height);

        }

        c.lineTo(mapW, edge === 'top' ? 0 : mapH);

        c.closePath();

        c.globalAlpha = 0.2 + layer * 0.08;

        c.fill();

      }

    }

    c.globalAlpha = 1;



    // Motas de luz en la cueva y la espesura, como los destellos de las referencias.

    if (theme === 'forest' || theme === 'ruins' || theme === 'jungle') {

      c.fillStyle = theme === 'ruins' ? '#86eaff' : '#f7e99a';

      for (let i = 0; i < 56; i++) {

        const x = noise(i, 5, 71) * mapW;

        const y = noise(i, 8, 73) * mapH;

        const size = noise(i, 9, 79) > 0.82 ? 3 : 1.5;

        c.globalAlpha = 0.25 + noise(i, 10, 83) * 0.55;

        c.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, size, size);

      }

      c.globalAlpha = 1;

    }

  }

  function drawCoin(c, x, y, r) {
    c.save();
    c.fillStyle = 'rgba(18, 25, 24, 0.42)';
    c.beginPath(); c.ellipse(x + 2, y + 4, r * 1.05, r * 0.58, 0, 0, Math.PI * 2); c.fill();
    const gold = c.createRadialGradient(x - r * 0.35, y - r * 0.45, 1, x, y, r * 1.25);
    gold.addColorStop(0, '#fff6b0');
    gold.addColorStop(0.45, '#f9d34f');
    gold.addColorStop(1, '#b87927');
    c.fillStyle = gold;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff0a0'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(128, 82, 24, 0.8)'; c.lineWidth = Math.max(1, r * 0.14);
    c.beginPath(); c.ellipse(x, y, r * 0.43, r * 0.68, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  // ---------- Fondo en caché ----------
  // Suelo, obstáculos, laguna y estanques no cambian durante la partida (el servidor envía las paredes
  // y los estanques una sola vez, en game_start) ni se animan, así que se dibujan una vez en lienzos
  // fuera de pantalla y cada cuadro solo se copian los trozos visibles. Para no crear un lienzo de
  // decenas de MB (el mapa Grande, 2400 × 1800 px, serían unos 69 MB en uno solo con devicePixelRatio 2, y
  // los navegadores limitan el tamaño de un lienzo), el mapa se trocea en bloques de 512 × 512 px del mapa y cada
  // bloque se dibuja la primera vez que se ve. La caché se rehace si cambia el mapa (start) o la
  // escala de pantalla, y se libera en stop().
  const BG_BLOCK = 512;      // lado de cada bloque en px del mapa (no hace falta que sea múltiplo de la casilla)
  const BG_MAX_SCALE = 2;    // más resolución que 2× no se nota y solo gasta memoria: con más, se amplía
  let bg = null;             // { map, scale, nx, ny, blocks } con blocks[by * nx + bx] = lienzo o undefined

  function releaseBackground() {
    if (bg) for (const cv of bg.blocks) if (cv) { cv.width = 0; cv.height = 0; }   // libera el búfer ya, sin esperar al GC
    bg = null;
  }

  function buildBackgroundBlock(bx, by) {
    const T = map.tile;
    const mapW = map.cols * T;
    const mapH = map.rows * T;
    const left = bx * BG_BLOCK;
    const top = by * BG_BLOCK;
    const bw = Math.min(BG_BLOCK, mapW - left);
    const bh = Math.min(BG_BLOCK, mapH - top);
    const cv = document.createElement('canvas');
    cv.width = Math.round(bw * bg.scale);
    cv.height = Math.round(bh * bg.scale);
    const c = cv.getContext('2d', { alpha: false });
    c.scale(cv.width / bw, cv.height / bh);
    c.translate(-left, -top);
    c.fillStyle = (THEMES[map.theme] || THEMES.forest).floor;
    c.fillRect(left, top, bw, bh);
    drawAtmosphere(c, map.theme, mapW, mapH, T);   // luz y bordes del mapa entero: lo que cae fuera del bloque se recorta solo
    // Se dibujan también las casillas vecinas cuyo dibujo se asoma al bloque (los detalles del suelo
    // sobresalen hasta 14 px de su casilla y los obstáculos unos 8); lo que cae fuera, se recorta solo.
    const tx0 = Math.floor(left / T);
    const tx1 = Math.ceil((left + bw) / T) - 1;
    const ty0 = Math.floor(top / T);
    const ty1 = Math.ceil((top + bh) / T) - 1;
    drawFloor(c, map.theme, Math.max(0, tx0 - 1), Math.min(map.cols - 1, tx1), Math.max(0, ty0 - 1), Math.min(map.rows - 1, ty1), T);
    c.lineCap = 'round';   // los obstáculos y el resto del fondo se dibujaban con el extremo redondo que dejaba drawFloor: se pide aquí, a las claras, para que se vean igual
    for (let y = Math.max(0, ty0 - 1); y <= Math.min(map.rows - 1, ty1 + 1); y++) {
      for (let x = Math.max(0, tx0 - 1); x <= Math.min(map.cols - 1, tx1 + 1); x++) {
        if (map.walls[y][x] === '1' && !(map.theme === 'beach' && x >= beachShoreCol())) drawObstacle(c, map.theme, x * T, y * T, T, x, y);
      }
    }
    const touches = (x, y, rx, ry) => x + rx > left && x - rx < left + bw && y + ry > top && y - ry < top + bh;
    const lm = map.landmark;
    if (lm && touches(lm.x, lm.y, 150, 110)) drawLandmark(c, map.theme, lm);
    const ponds = (map.ponds || []).filter((p) => touches(p.x, p.y, p.rx * 1.2 + 8, p.ry * 1.2 + 8));
    if (ponds.length) drawPonds(c, ponds, map.theme);
    return cv;
  }

  // Copia al lienzo principal lo visible del fondo. (originX, originY) es la esquina de la vista en el
  // mapa, ya redondeada (la misma que el translate del resto del dibujo). Se copia en píxeles de
  // pantalla enteros, sin reescalar cuando la escala de la caché coincide con devicePixelRatio, para
  // que no haya borrones ni costuras entre bloques.
  function drawBackground(originX, originY, w, h, dpr) {
    const T = map.tile;
    const mapW = map.cols * T;
    const mapH = map.rows * T;
    const scale = Math.min(dpr, BG_MAX_SCALE);
    if (!bg || bg.map !== map || bg.scale !== scale) {
      releaseBackground();
      const nx = Math.ceil(mapW / BG_BLOCK);
      const ny = Math.ceil(mapH / BG_BLOCK);
      bg = { map, scale, nx, ny, blocks: new Array(nx * ny) };
    }
    const offX = Math.round(originX * dpr);
    const offY = Math.round(originY * dpr);
    const bx0 = Math.max(0, Math.floor(originX / BG_BLOCK));
    const bx1 = Math.min(bg.nx - 1, Math.floor((originX + w - 1) / BG_BLOCK));
    const by0 = Math.max(0, Math.floor(originY / BG_BLOCK));
    const by1 = Math.min(bg.ny - 1, Math.floor((originY + h - 1) / BG_BLOCK));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let by = by0; by <= by1; by++) {
      const dy0 = Math.round(by * BG_BLOCK * dpr) - offY;
      const dy1 = Math.round(Math.min((by + 1) * BG_BLOCK, mapH) * dpr) - offY;
      for (let bx = bx0; bx <= bx1; bx++) {
        const i = by * bg.nx + bx;
        const cv = bg.blocks[i] || (bg.blocks[i] = buildBackgroundBlock(bx, by));
        const dx0 = Math.round(bx * BG_BLOCK * dpr) - offX;
        const dx1 = Math.round(Math.min((bx + 1) * BG_BLOCK, mapW) * dpr) - offX;
        ctx.drawImage(cv, dx0, dy0, dx1 - dx0, dy1 - dy0);
      }
    }
    ctx.restore();
  }

  // Chispas: cuadraditos que se desvanecen. Un pase por color (fillStyle cambia 3 veces como mucho) y solo las visibles.
  function drawParticles(now, camX, camY, w, h) {
    stepParticles(now);
    for (let c = 0; c < BLAST_FLAT.length; c++) {
      ctx.fillStyle = BLAST_FLAT[c];
      for (let i = 0; i < part.n; i++) {
        if (part.col[i] !== c) continue;
        const x = part.x[i], y = part.y[i];
        if (x < camX - 8 || x > camX + w + 8 || y < camY - 8 || y > camY + h + 8) continue;
        const life = 1 - part.age[i] / PART_LIFE;
        ctx.globalAlpha = life;
        const s = part.size[i] * (0.5 + life * 0.5);
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Césped, baldosas o dunas de las casillas [x0..x1] × [y0..y1] (índices de casilla).
  function drawFloor(c, theme, x0, x1, y0, y1, tile) {
    if (isClassic(theme)) { drawFloorClassic(c, theme, x0, x1, y0, y1, tile); return; }
    const savedCap = c.lineCap;
    const shoreCol = theme === 'beach' ? beachShoreCol() : Infinity;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const n = noise(x, y, 3);
      const px = x * tile + 5 + noise(x, y, 4) * (tile - 14);
      const py = y * tile + 5 + noise(x, y, 5) * (tile - 14);
      if (theme === 'beach' && x >= shoreCol) {
        const ocean = c.createLinearGradient(x * tile, y * tile, (x + 1) * tile, (y + 1) * tile);
        ocean.addColorStop(0, '#2584b2'); ocean.addColorStop(1, '#17658f');
        c.fillStyle = ocean; c.fillRect(x * tile, y * tile, tile, tile);
        c.strokeStyle = n > 0.5 ? 'rgba(155, 229, 233, 0.62)' : 'rgba(81, 174, 202, 0.72)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(x * tile + 5, y * tile + 11 + n * 12); c.quadraticCurveTo(x * tile + 18, y * tile + 6 + n * 12, x * tile + 34, y * tile + 11 + n * 12); c.stroke();
        if (x === shoreCol) { c.strokeStyle = 'rgba(237, 250, 229, 0.92)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x * tile + 3, y * tile); c.quadraticCurveTo(x * tile - 3, y * tile + 16, x * tile + 4, y * tile + 30); c.stroke(); }
        continue;
      }
      if (theme === 'forest') {
        // Fondo de césped pixelado común a los tres mapas, con lluvia, flores y setas.
        c.strokeStyle = n > 0.55 ? '#4e9256' : '#b5d97b'; c.lineWidth = 1.8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 7); c.quadraticCurveTo(px + 2, py + 2, px + 4, py + 4); c.moveTo(px + 5, py + 8); c.quadraticCurveTo(px + 8, py + 1, px + 10, py + 5); c.stroke();
        if (n > 0.82) {
          c.fillStyle = n > 0.94 ? '#f4a9c2' : '#f6df87';
          c.beginPath(); c.arc(px + 13, py + 10, 2.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fff4c0'; c.beginPath(); c.arc(px + 13, py + 10, 0.9, 0, Math.PI * 2); c.fill();
        }
        if (n < 0.035) {
          c.fillStyle = '#c88662'; c.beginPath(); c.ellipse(px + 17, py + 17, 3.5, 2.3, 0, Math.PI, Math.PI * 2); c.fill();
          c.fillStyle = '#fff0d3'; c.fillRect(px + 15, py + 17, 4, 3);
        }
        if (noise(x, y, 23) > 0.68) {
          c.strokeStyle = 'rgba(217, 250, 255, 0.55)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(px + 8, py - 1); c.lineTo(px + 6, py + 5); c.moveTo(px + 19, py + 4); c.lineTo(px + 17, py + 10); c.stroke();
        }
      } else if (theme === 'desert') {
        // Dunas finas, huellas, huesitos y flores del desierto sobre arena cálida.
        c.strokeStyle = n > 0.5 ? '#d4b875' : '#f6dfa2'; c.lineWidth = 1.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 3); c.quadraticCurveTo(px + 7, py - 1, px + 15, py + 3); c.moveTo(px + 4, py + 8); c.quadraticCurveTo(px + 10, py + 5, px + 18, py + 8); c.stroke();
        if (n > 0.88) {
          c.fillStyle = n > 0.96 ? '#db7085' : '#a77b52';
          if (n > 0.96) { c.beginPath(); c.arc(px + 16, py + 16, 2.2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f4d782'; c.beginPath(); c.arc(px + 16, py + 16, 0.8, 0, Math.PI * 2); c.fill(); }
          else { c.lineWidth = 2; c.beginPath(); c.moveTo(px + 11, py + 16); c.lineTo(px + 18, py + 16); c.moveTo(px + 11, py + 14); c.lineTo(px + 11, py + 18); c.moveTo(px + 18, py + 14); c.lineTo(px + 18, py + 18); c.stroke(); }
        }
      } else if (theme === 'ruins') {
        // Baldosas rotas, pequeñas runas y brotes entre las ruinas antiguas.
        c.strokeStyle = n > 0.5 ? '#727f7c' : '#c0b8a4'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(px, py + 1); c.lineTo(px + 5, py + 4); c.lineTo(px + 3, py + 8); c.moveTo(px + 10, py + 2); c.lineTo(px + 14, py + 5); c.stroke();
        if (n > 0.85) { c.fillStyle = '#6f9b69'; c.beginPath(); c.ellipse(px + 17, py + 15, 3.5, 1.8, -0.6, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(px + 19, py + 12, 2.8, 1.6, 0.5, 0, Math.PI * 2); c.fill(); }
        if (n < 0.08) { c.fillStyle = '#d9bf79'; c.beginPath(); c.arc(px + 16, py + 16, 1.6, 0, Math.PI * 2); c.fill(); }
      } else if (theme === 'beach') {
        // Arena pixelada con huellas, conchas y pequeños granos más oscuros.
        c.fillStyle = n > 0.54 ? '#d9b66f' : '#ffe3a0'; c.fillRect(px + 2, py + 6, 8, 2); c.fillRect(px + 8, py + 10, 8, 2);
        if (n > 0.78) { c.fillStyle = n > 0.92 ? '#ef987d' : '#fff3ce'; c.fillRect(px + 14, py + 4, 4, 3); c.fillRect(px + 15, py + 3, 2, 5); }
        if (n < 0.12) { c.fillStyle = '#c99f61'; c.fillRect(px + 5, py + 15, 2, 2); c.fillRect(px + 11, py + 17, 3, 2); }
      } else if (theme === 'jungle') {
        // Suelo selvático con hojas húmedas, claros de luz y barro entre las raíces.
        c.fillStyle = n > 0.5 ? '#668b4c' : '#42764b'; c.beginPath(); c.ellipse(px + 9, py + 8, 9 + n * 3, 3, -0.3, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(205, 217, 132, 0.58)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 4, py + 8); c.quadraticCurveTo(px + 10, py + 3, px + 17, py + 8); c.stroke();
        if (n > 0.8) { c.fillStyle = n > 0.94 ? '#e9b5a0' : '#e7d57a'; c.beginPath(); c.arc(px + 16, py + 15, 2.2, 0, Math.PI * 2); c.fill(); }
        if (n < 0.09) { c.fillStyle = '#765842'; c.beginPath(); c.ellipse(px + 6, py + 16, 5, 2.5, -0.4, 0, Math.PI * 2); c.fill(); }
      } else {
        // Fragmentos violetas y reflejos cian: suelo de una cueva de cristales.
        c.fillStyle = n > 0.5 ? '#504a78' : '#343656';
        c.fillRect(px + 2, py + 7, 9, 3); c.fillRect(px + 9, py + 10, 7, 3);
        if (n > 0.72) {
          c.fillStyle = n > 0.91 ? '#8bdff1' : '#8d82c4';
          c.fillRect(px + 14, py + 4, 3, 8); c.fillRect(px + 12, py + 8, 3, 4);
          c.fillStyle = '#d2f8ff'; c.fillRect(px + 15, py + 5, 1.5, 4);
        }
        if (n < 0.1) { c.fillStyle = '#d47cdd'; c.fillRect(px + 5, py + 15, 3, 2); }
      }
    }
    c.lineCap = savedCap;   // no dejar el contexto cambiado a quien lo use después
  }

  function drawObstacle(c, theme, x, y, size, gx, gy) {
    if (isClassic(theme)) { drawObstacleClassic(c, theme, x, y, size, gx, gy); return; }
    const n = noise(gx, gy, 8);
    c.save();
    if (theme === 'forest') {
      // Copa redonda y frondosa con hojas en varios tonos: los grupos contiguos se funden visualmente.
      const cx = x + size / 2 + (n - 0.5) * 4;
      const cy = y + size / 2 + 1;
      c.fillStyle = 'rgba(29, 69, 47, 0.3)'; c.beginPath(); c.ellipse(cx + 3, cy + 8, 19, 12, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#775238'; c.beginPath(); c.ellipse(cx + 1, cy + 8, 5, 7, 0, 0, Math.PI * 2); c.fill();
      const dark = n > 0.5 ? '#176344' : '#15563f';
      c.fillStyle = dark; c.beginPath(); c.ellipse(cx, cy, 19, 17, 0, 0, Math.PI * 2); c.fill();
      const gradient = c.createRadialGradient(cx - 7, cy - 9, 2, cx, cy, 22);
      gradient.addColorStop(0, n > 0.5 ? '#a7ee62' : '#72dc61');
      gradient.addColorStop(0.48, n > 0.5 ? '#36ae58' : '#25954c');
      gradient.addColorStop(1, dark);
      c.fillStyle = gradient; c.beginPath(); c.ellipse(cx, cy - 2, 16.5, 15, 0, 0, Math.PI * 2); c.fill();
      for (const [dx, dy, r] of [[-9, -4, 5], [0, -9, 5.8], [9, -4, 4.8], [-5, 5, 5.3], [5, 5, 5]]) {
        c.fillStyle = noise(gx + dx, gy + dy, 14) > 0.5 ? '#4e9850' : '#6eae58';
        c.beginPath(); c.ellipse(cx + dx, cy + dy, r, r * 0.75, dx * 0.04, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(208, 236, 133, 0.62)'; c.beginPath(); c.ellipse(cx + dx - 1.4, cy + dy - 1.8, 1.8, 1, -0.4, 0, Math.PI * 2); c.fill();
      }
    } else if (theme === 'desert' && n > 0.18) {
      // Cactus de varias ramas con maceta de arena, espinas suaves y flor coral.
      const cx = x + 20 + (n - 0.5) * 4;
      c.fillStyle = 'rgba(96, 65, 39, 0.26)'; c.beginPath(); c.ellipse(cx + 3, y + 34, 15, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#247051'; c.beginPath(); c.ellipse(cx, y + 20, 11, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = n > 0.58 ? '#63a964' : '#4e9b62'; c.beginPath(); c.ellipse(cx - 2, y + 18, 7, 11, -0.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#39815a'; roundedRect(c, cx - 14, y + 17, 8, 4, 2); c.fill(); roundedRect(c, cx - 14, y + 9, 4, 12, 2); c.fill();
      roundedRect(c, cx + 7, y + 22, 8, 4, 2); c.fill(); roundedRect(c, cx + 11, y + 14, 4, 12, 2); c.fill();
      c.strokeStyle = '#c7e09a'; c.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const py = y + 13 + i * 5; c.beginPath(); c.moveTo(cx - 7, py); c.lineTo(cx - 9, py - 1); c.moveTo(cx + 6, py + 1); c.lineTo(cx + 8, py); c.stroke(); }
      if (n > 0.7) { c.fillStyle = '#f28a9c'; c.beginPath(); c.arc(cx, y + 6, 3.2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(cx, y + 6, 1.1, 0, Math.PI * 2); c.fill(); }
    } else if (theme === 'desert') {
      // Afloramiento de roca erosionado, cálido y redondeado.
      c.fillStyle = 'rgba(105, 73, 48, 0.24)'; c.beginPath(); c.ellipse(x + 22, y + 33, 18, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = n > 0.5 ? '#8d573f' : '#a66749';
      c.beginPath(); c.moveTo(x + 4, y + 25); c.quadraticCurveTo(x + 7, y + 15, x + 13, y + 14); c.quadraticCurveTo(x + 18, y + 4, x + 26, y + 11); c.quadraticCurveTo(x + 36, y + 13, x + 37, y + 25); c.quadraticCurveTo(x + 30, y + 34, x + 19, y + 31); c.quadraticCurveTo(x + 8, y + 35, x + 4, y + 25); c.fill();
      c.fillStyle = '#d9a46c'; c.beginPath(); c.ellipse(x + 19, y + 17, 8, 4, -0.35, Math.PI, Math.PI * 2); c.fill();
      c.fillStyle = '#f0cb83'; c.beginPath(); c.ellipse(x + 29, y + 24, 3, 1.7, 0.2, 0, Math.PI * 2); c.fill();
    } else if (theme === 'beach') {
      // Castillos de arena en píxeles: almenas, torres, ventanas y banderines.
      const castle = n > 0.48;
      c.fillStyle = 'rgba(116, 77, 42, 0.28)'; c.fillRect(x + 5, y + 32, 31, 5);
      c.fillStyle = castle ? '#b97943' : '#c38a50'; c.fillRect(x + 7, y + 21, 27, 12); c.fillRect(x + 13, y + 14, 14, 9);
      c.fillStyle = '#e6b96f'; c.fillRect(x + 9, y + 22, 23, 8); c.fillRect(x + 15, y + 15, 10, 7);
      if (castle) {
        c.fillStyle = '#dca65e'; c.fillRect(x + 4, y + 14, 8, 18); c.fillRect(x + 29, y + 14, 8, 18);
        c.fillRect(x + 4, y + 11, 3, 3); c.fillRect(x + 9, y + 11, 3, 3); c.fillRect(x + 29, y + 11, 3, 3); c.fillRect(x + 34, y + 11, 3, 3);
        c.fillStyle = '#f2cc84'; c.fillRect(x + 15, y + 10, 3, 4); c.fillRect(x + 21, y + 10, 3, 4);
        c.fillStyle = '#7b5036'; c.fillRect(x + 18, y + 25, 5, 8); c.fillRect(x + 7, y + 18, 2, 4); c.fillRect(x + 32, y + 18, 2, 4);
        c.fillStyle = '#d65d53'; c.fillRect(x + 20, y + 4, 2, 7); c.fillRect(x + 22, y + 4, 5, 3);
      } else {
        c.fillStyle = '#dca65e'; c.fillRect(x + 16, y + 9, 8, 7); c.fillRect(x + 18, y + 5, 4, 5);
        c.fillStyle = '#855537'; c.fillRect(x + 19, y + 23, 4, 9); c.fillStyle = '#fff0bd'; c.fillRect(x + 10, y + 25, 3, 3); c.fillRect(x + 28, y + 25, 3, 3);
      }
      c.fillStyle = 'rgba(255, 242, 197, 0.55)'; c.fillRect(x + 10, y + 23, 6, 2); c.fillRect(x + 17, y + 17, 5, 2);
    } else if (theme === 'jungle') {
      // Vegetación tropical en capas: árboles de copa amplia, palmeras y lianas.
      const cx = x + size * (0.46 + (n - 0.5) * 0.12);
      const cy = y + size * 0.5;
      c.fillStyle = 'rgba(20, 45, 34, 0.35)'; c.beginPath(); c.ellipse(cx + 4, y + size * 0.86, 18, 5, 0, 0, Math.PI * 2); c.fill();
      if (n > 0.78) {
        c.strokeStyle = '#79563b'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, y + size * 0.83); c.quadraticCurveTo(cx + 3, cy, cx - 1, y + size * 0.14); c.stroke();
        c.strokeStyle = '#397447'; c.lineWidth = 3;
        for (const angle of [-2.9, -2.35, -1.9, -1.35, -0.9, -0.35]) { c.beginPath(); c.moveTo(cx - 1, y + size * 0.14); c.quadraticCurveTo(cx + Math.cos(angle) * 10, y + size * 0.08 + Math.sin(angle) * 5, cx + Math.cos(angle) * 20, y + size * 0.1 + Math.sin(angle) * 8); c.stroke(); }
        c.strokeStyle = '#548c4d'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 12, y + 2); c.bezierCurveTo(cx - 8, y + 14, cx + 9, y + 20, cx + 5, y + 37); c.stroke();
      } else {
        c.fillStyle = '#73503a'; c.beginPath(); c.ellipse(cx + 2, cy + 10, 6, 12, -0.1, 0, Math.PI * 2); c.fill();
        const leaf = c.createRadialGradient(cx - 6, cy - 9, 2, cx, cy, 25); leaf.addColorStop(0, n > 0.45 ? '#9cbd5d' : '#78ad54'); leaf.addColorStop(0.56, n > 0.45 ? '#4f8d4e' : '#39764a'); leaf.addColorStop(1, '#285940');
        c.fillStyle = leaf; c.beginPath(); c.ellipse(cx, cy - 4, 20, 17, (n - 0.5) * 0.3, 0, Math.PI * 2); c.fill();
        for (const [dx, dy, rx, ry] of [[-12, -4, 8, 5], [0, -11, 9, 6], [12, -4, 8, 5], [-5, 5, 8, 5], [8, 6, 8, 5]]) {
          c.fillStyle = noise(gx + dx, gy + dy, 42) > 0.5 ? '#5d9d4f' : '#77aa56'; c.beginPath(); c.ellipse(cx + dx, cy + dy, rx, ry, dx * 0.035, 0, Math.PI * 2); c.fill();
          c.strokeStyle = 'rgba(205, 221, 139, 0.48)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + dx - rx * 0.65, cy + dy); c.quadraticCurveTo(cx + dx, cy + dy - 1, cx + dx + rx * 0.65, cy + dy + 1); c.stroke();
        }
        if (n > 0.5) { c.strokeStyle = '#578547'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 8, cy - 14); c.bezierCurveTo(cx + 16, cy - 3, cx + 8, cy + 9, cx + 15, y + 39); c.stroke(); }
      }
    } else {
      // Agujas de cristal facetadas y luminiscentes, como una cueva de fantasía.
      c.fillStyle = 'rgba(12, 16, 39, 0.42)'; c.fillRect(x + 5, y + 31, 31, 6);
      const shards = n > 0.54
        ? [[12, 34, 10, 24, '#4d79bd', '#a8e8ff'], [23, 35, 13, 34, '#766ec1', '#e1d5ff'], [32, 34, 8, 19, '#326cb3', '#91e5ff']]
        : [[11, 35, 11, 18, '#7365ad', '#d2baff'], [23, 35, 14, 25, '#7b77c8', '#cff1ff'], [33, 35, 8, 15, '#4a67aa', '#9de6ff']];
      for (const [dx, base, width, height, color, shine] of shards) {
        const cx = x + dx;
        const top = y + base - height;
        c.fillStyle = '#25294e';
        c.beginPath(); c.moveTo(cx - width / 2, y + base); c.lineTo(cx - width * 0.32, top + height * 0.32);
        c.lineTo(cx, top); c.lineTo(cx + width * 0.42, top + height * 0.35); c.lineTo(cx + width / 2, y + base); c.closePath(); c.fill();
        c.fillStyle = color;
        c.beginPath(); c.moveTo(cx - width * 0.4, y + base - 2); c.lineTo(cx - width * 0.27, top + height * 0.32);
        c.lineTo(cx, top + 2); c.lineTo(cx + width * 0.36, top + height * 0.36); c.lineTo(cx + width * 0.34, y + base - 2); c.closePath(); c.fill();
        c.fillStyle = shine;
        c.beginPath(); c.moveTo(cx - width * 0.23, y + base - 4); c.lineTo(cx - width * 0.15, top + height * 0.34);
        c.lineTo(cx, top + 3); c.lineTo(cx + width * 0.08, top + height * 0.52); c.closePath(); c.fill();
      }
      c.fillStyle = '#8eeaff'; c.fillRect(x + (n > 0.5 ? 19 : 9), y + 10, 3, 3);
      c.fillStyle = '#e5aaff'; c.fillRect(x + (n > 0.5 ? 30 : 27), y + 6, 2, 2);
    }
    c.restore();
  }

  function drawLandmark(c, theme, landmark) {
    if (isClassic(theme)) { drawLandmarkClassic(c, theme, landmark); return; }
    if (!landmark) return;
    const { x, y } = landmark;
    c.save();
    if (theme === 'forest') {
      // Laguna rodeada de hierba, nenúfares y flores pequeñas.
      c.fillStyle = '#6c9c58'; c.beginPath(); c.ellipse(x, y + 5, 78, 56, -0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c6b77c'; c.beginPath(); c.ellipse(x, y, 72, 49, -0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4ba7a0'; c.beginPath(); c.ellipse(x, y - 2, 65, 42, -0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#79c9b0';
      c.fillRect(x - 32, y - 20, 24, 3); c.fillRect(x + 12, y + 11, 28, 3); c.fillRect(x + 30, y - 25, 12, 3);
      for (const [dx, dy] of [[-35, 8], [24, -13], [4, 24]]) {
        c.fillStyle = '#397b50'; c.beginPath(); c.ellipse(x + dx, y + dy, 9, 5, -0.3, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f783ac'; c.fillRect(x + dx - 2, y + dy - 5, 4, 4);
        c.fillStyle = '#ffd43b'; c.fillRect(x + dx - 1, y + dy - 4, 2, 2);
      }
      for (const [dx, dy, r] of [[-84, -16, 7], [-72, 52, 5], [78, 28, 8], [56, -58, 5]]) {
        c.fillStyle = 'rgba(41, 68, 46, 0.22)'; c.beginPath(); c.ellipse(x + dx + 2, y + dy + 3, r + 2, r * 0.7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#b5b6a1'; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * 0.65, -0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e0d8b4'; c.beginPath(); c.ellipse(x + dx - 2, y + dy - 1, r * 0.38, r * 0.2, -0.2, 0, Math.PI * 2); c.fill();
      }
      for (const [dx, dy] of [[-100, 28], [94, -22], [-47, 65]]) {
        c.fillStyle = '#416e48'; c.beginPath(); c.ellipse(x + dx, y + dy, 8, 4, -0.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e4ab67'; c.beginPath(); c.arc(x + dx + 2, y + dy - 3, 3, Math.PI, Math.PI * 2); c.fill();
        c.fillStyle = '#f7ead0'; c.fillRect(x + dx + 1, y + dy - 3, 2, 4);
      }
    } else if (theme === 'desert') {
      // Oasis azul verdosa, con una orilla dorada y dos palmeras.
      c.fillStyle = 'rgba(93, 68, 39, 0.2)'; c.beginPath(); c.ellipse(x, y + 14, 82, 49, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c39a59'; c.beginPath(); c.ellipse(x, y + 5, 78, 47, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#43a99d'; c.beginPath(); c.ellipse(x, y + 2, 67, 38, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8ed6ba'; c.fillRect(x - 26, y - 7, 22, 3); c.fillRect(x + 8, y + 9, 28, 3);
      for (const side of [-1, 1]) {
        const px = x + side * 52; const py = y - 27;
        c.strokeStyle = '#79543b'; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 28); c.quadraticCurveTo(px + side * 3, py + 12, px - side * 2, py); c.stroke();
        c.strokeStyle = '#39835b'; c.lineWidth = 5;
        for (const angle of [-2.75, -2.15, -1.57, -0.95, -0.35]) {
          c.beginPath(); c.moveTo(px - side * 2, py);
          c.quadraticCurveTo(px + Math.cos(angle) * 10, py + Math.sin(angle) * 8, px + Math.cos(angle) * 22, py + Math.sin(angle) * 15);
          c.stroke();
        }
      }
      // Una pequeña tienda de campaña y cestas de dátiles hacen que el oasis parezca habitado.
      c.fillStyle = 'rgba(91, 63, 39, 0.24)'; c.beginPath(); c.ellipse(x - 102, y + 48, 19, 6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a95449'; c.beginPath(); c.moveTo(x - 120, y + 47); c.lineTo(x - 102, y + 23); c.lineTo(x - 84, y + 47); c.closePath(); c.fill();
      c.fillStyle = '#e5bd78'; c.beginPath(); c.moveTo(x - 102, y + 47); c.lineTo(x - 102, y + 25); c.lineTo(x - 88, y + 47); c.closePath(); c.fill();
      c.strokeStyle = '#69482f'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 122, y + 48); c.lineTo(x - 102, y + 23); c.lineTo(x - 82, y + 48); c.stroke();
      c.fillStyle = '#704832'; c.beginPath(); c.ellipse(x + 99, y + 42, 8, 6, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#e3a743' : '#c77e35'; c.beginPath(); c.arc(x + 94 + i * 4, y + 37 - (i % 2) * 3, 3, 0, Math.PI * 2); c.fill(); }
    } else if (theme === 'beach') {
      // Castillo principal pixelado: torres, almenas, puente y fosos de agua poco profundos.
      c.fillStyle = 'rgba(133, 87, 43, 0.25)'; c.fillRect(x - 67, y + 42, 136, 12);
      c.fillStyle = '#d4a65c'; c.fillRect(x - 59, y - 15, 118, 57); c.fillRect(x - 42, y - 42, 84, 34);
      c.fillStyle = '#f3d48f'; c.fillRect(x - 53, y - 12, 106, 49); c.fillRect(x - 36, y - 39, 72, 27);
      c.fillStyle = '#d6a660'; c.fillRect(x - 72, y - 35, 25, 77); c.fillRect(x + 47, y - 35, 25, 77);
      c.fillRect(x - 72, y - 43, 8, 9); c.fillRect(x - 57, y - 43, 10, 9); c.fillRect(x + 47, y - 43, 10, 9); c.fillRect(x + 64, y - 43, 8, 9);
      c.fillStyle = '#f4d38b'; c.fillRect(x - 27, y - 54, 18, 18); c.fillRect(x + 9, y - 54, 18, 18);
      c.fillStyle = '#bd8048'; c.fillRect(x - 27, y + 14, 54, 29); c.fillStyle = '#704832'; c.fillRect(x - 9, y + 15, 18, 28);
      c.fillStyle = '#fff0bd'; c.fillRect(x - 52, y - 22, 8, 11); c.fillRect(x + 44, y - 22, 8, 11); c.fillRect(x - 18, y - 30, 8, 10); c.fillRect(x + 10, y - 30, 8, 10);
      c.fillStyle = '#c94f50'; c.fillRect(x - 2, y - 69, 3, 18); c.fillRect(x + 1, y - 68, 15, 9);
      c.fillStyle = '#4baac1'; c.fillRect(x - 82, y + 47, 28, 4); c.fillRect(x + 54, y + 47, 34, 4);
      for (const [dx, dy] of [[-95, -14], [93, 10], [-81, 59], [82, 58]]) { c.fillStyle = '#c49b5c'; c.fillRect(x + dx, y + dy, 4, 3); c.fillRect(x + dx + 6, y + dy + 3, 3, 2); }
    } else if (theme === 'jungle') {
      // Claro central oculto en la selva: cabaña de madera, sendero, palmeras y lianas.
      c.fillStyle = 'rgba(24, 55, 39, 0.32)'; c.beginPath(); c.ellipse(x, y + 30, 116, 72, -0.05, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#80633e'; c.beginPath(); c.ellipse(x, y + 47, 42, 11, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#9c8053'; c.beginPath(); c.moveTo(x - 24, y + 58); c.quadraticCurveTo(x - 7, y + 32, x + 4, y + 17); c.quadraticCurveTo(x + 22, y + 43, x + 43, y + 59); c.closePath(); c.fill();
      // Grandes copas de árboles que enmarcan la casa.
      for (const [dx, dy, r, color] of [[-86, -49, 39, '#285d42'], [91, -39, 43, '#326a46'], [-112, 22, 31, '#46794a'], [116, 31, 35, '#3e7548']]) {
        c.fillStyle = 'rgba(19, 47, 34, 0.22)'; c.beginPath(); c.ellipse(x + dx + 5, y + dy + 12, r, r * 0.58, 0, 0, Math.PI * 2); c.fill();
        const canopy = c.createRadialGradient(x + dx - r * 0.3, y + dy - r * 0.35, 2, x + dx, y + dy, r); canopy.addColorStop(0, '#91b75b'); canopy.addColorStop(0.52, color); canopy.addColorStop(1, '#204d3b');
        c.fillStyle = canopy; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * 0.76, 0, 0, Math.PI * 2); c.fill();
        for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? 'rgba(168, 194, 94, 0.48)' : 'rgba(19, 73, 52, 0.34)'; c.beginPath(); c.ellipse(x + dx - r * 0.55 + i * r * 0.26, y + dy - 5 + (i % 2) * 10, r * 0.24, r * 0.17, -0.2, 0, Math.PI * 2); c.fill(); }
      }
      // Troncos y lianas colgantes a ambos lados del claro.
      c.strokeStyle = '#735039'; c.lineWidth = 12; c.beginPath(); c.moveTo(x - 94, y - 44); c.quadraticCurveTo(x - 106, y + 3, x - 88, y + 39); c.moveTo(x + 98, y - 48); c.quadraticCurveTo(x + 105, y + 2, x + 93, y + 38); c.stroke();
      for (const [sx, bend, ex] of [[-98, -68, -76], [-61, -91, -54], [72, 104, 61], [104, 82, 113]]) { c.strokeStyle = '#4b8050'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + sx, y - 78); c.bezierCurveTo(x + bend, y - 31, x + ex, y - 8, x + ex - 4, y + 32); c.stroke(); c.fillStyle = '#77a951'; c.beginPath(); c.ellipse(x + ex - 4, y + 34, 4, 8, -0.2, 0, Math.PI * 2); c.fill(); }
      // Cabaña elevada con tejado de hojas, ventana cálida y escalones.
      c.fillStyle = 'rgba(20, 43, 32, 0.35)'; c.beginPath(); c.ellipse(x, y + 24, 50, 15, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#704c33'; c.fillRect(x - 37, y - 22, 74, 47); c.fillStyle = '#b08450'; c.fillRect(x - 31, y - 17, 62, 40);
      c.fillStyle = '#68482f'; c.beginPath(); c.moveTo(x - 48, y - 19); c.lineTo(x - 8, y - 58); c.quadraticCurveTo(x, y - 64, x + 9, y - 57); c.lineTo(x + 48, y - 18); c.quadraticCurveTo(x, y - 30, x - 48, y - 19); c.fill();
      c.strokeStyle = '#76984c'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 41, y - 20); c.quadraticCurveTo(x - 9, y - 45, x + 2, y - 57); c.quadraticCurveTo(x + 30, y - 35, x + 43, y - 20); c.stroke();
      c.fillStyle = '#563c2b'; c.beginPath(); c.moveTo(x - 9, y + 23); c.lineTo(x - 9, y - 2); c.quadraticCurveTo(x, y - 15, x + 9, y - 2); c.lineTo(x + 9, y + 23); c.fill();
      c.fillStyle = '#f1ca72'; c.fillRect(x - 28, y - 5, 10, 11); c.fillStyle = '#6cb4a0'; c.fillRect(x - 26, y - 3, 6, 7);
      c.fillStyle = '#93653f'; c.fillRect(x - 14, y + 25, 28, 7); c.fillRect(x - 8, y + 32, 16, 6);
      // Helechos y hojas grandes en primer plano.
      for (const [dx, dy, turn] of [[-57, 27, -1], [57, 30, 1], [-70, -5, -1], [72, -6, 1]]) {
        c.strokeStyle = '#397449'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + dx, y + dy + 22); c.quadraticCurveTo(x + dx + turn * 6, y + dy + 4, x + dx + turn * 18, y + dy - 7); c.stroke();
        for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#78a94e' : '#4c8548'; c.beginPath(); c.ellipse(x + dx + turn * (7 + i * 3), y + dy + 14 - i * 5, 8, 3, turn * -0.5, 0, Math.PI * 2); c.fill(); }
      }
    } else {
      // Geoda central rodeada de fragmentos brillantes en una caverna violeta.
      const aura = c.createRadialGradient(x, y, 8, x, y, 105);
      aura.addColorStop(0, 'rgba(75, 181, 255, 0.38)'); aura.addColorStop(1, 'rgba(75, 181, 255, 0)');
      c.fillStyle = aura; c.fillRect(x - 110, y - 100, 220, 200);
      c.fillStyle = 'rgba(12, 16, 39, 0.55)'; c.beginPath(); c.ellipse(x, y + 31, 83, 30, 0, 0, Math.PI * 2); c.fill();
      const shards = [
        [-51, 26, 34, 77, '#43549c', '#9cbbff'], [-22, 30, 34, 103, '#7468bb', '#d2c8ff'],
        [11, 31, 38, 127, '#4d79bd', '#b9f1ff'], [48, 28, 35, 91, '#655cb4', '#d6baff'],
        [72, 32, 25, 62, '#336ca6', '#84e6ff'], [-76, 33, 22, 52, '#4d4e91', '#9eb6ff'],
      ];
      for (const [dx, base, width, height, color, shine] of shards) {
        const cx = x + dx;
        const top = y + base - height;
        c.fillStyle = '#202448';
        c.beginPath(); c.moveTo(cx - width / 2, y + base); c.lineTo(cx - width * 0.35, top + height * 0.3);
        c.lineTo(cx, top); c.lineTo(cx + width * 0.45, top + height * 0.34); c.lineTo(cx + width / 2, y + base); c.closePath(); c.fill();
        c.fillStyle = color;
        c.beginPath(); c.moveTo(cx - width * 0.4, y + base - 2); c.lineTo(cx - width * 0.27, top + height * 0.32);
        c.lineTo(cx, top + 2); c.lineTo(cx + width * 0.34, top + height * 0.4); c.lineTo(cx + width * 0.36, y + base - 2); c.closePath(); c.fill();
        c.fillStyle = shine;
        c.beginPath(); c.moveTo(cx - width * 0.2, y + base - 5); c.lineTo(cx - width * 0.13, top + height * 0.34);
        c.lineTo(cx, top + 4); c.lineTo(cx + width * 0.08, top + height * 0.55); c.closePath(); c.fill();
      }
      for (const [dx, dy, color] of [[-86, -27, '#9deaff'], [-58, 52, '#fb9fea'], [77, -50, '#a7ecff'], [94, 20, '#f4a8f4'], [3, -77, '#e5faff']]) {
        c.fillStyle = color; c.fillRect(x + dx, y + dy, 4, 4); c.fillRect(x + dx + 5, y + dy - 4, 2, 2);
      }
    }
    c.restore();
  }

  function pondPath(c, pond, scale = 1) {
    const { x, y, shape } = pond;
    const rx = pond.rx * scale;
    const ry = pond.ry * scale;
    if (shape === 'bean') {
      c.beginPath();
      c.moveTo(x - rx * 0.95, y - ry * 0.05);
      c.bezierCurveTo(x - rx * 0.9, y - ry * 1.05, x - rx * 0.05, y - ry * 0.8, x + rx * 0.05, y - ry * 0.32);
      c.bezierCurveTo(x + rx * 0.2, y - ry * 0.95, x + rx * 1.05, y - ry * 0.48, x + rx * 0.9, y + ry * 0.22);
      c.bezierCurveTo(x + rx * 0.75, y + ry * 0.95, x - rx * 0.1, y + ry * 0.82, x - rx * 0.28, y + ry * 0.38);
      c.bezierCurveTo(x - rx * 0.58, y + ry * 0.8, x - rx * 1.05, y + ry * 0.58, x - rx * 0.95, y - ry * 0.05);
      c.closePath();
    } else if (shape === 'lobed') {
      c.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 20;
        const bump = 0.82 + 0.14 * Math.cos(a * 5 + 0.3);
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * bump, y + Math.sin(a) * ry * bump);
      }
      c.closePath();
    } else if (shape === 'stepped') {
      const pts = [[-0.55, -1], [0.35, -1], [0.35, -0.72], [0.83, -0.72], [0.83, -0.2], [1, -0.2], [1, 0.45], [0.5, 0.45], [0.5, 0.9], [-0.25, 0.9], [-0.25, 0.65], [-0.85, 0.65], [-0.85, 0.1], [-1, 0.1], [-1, -0.55], [-0.55, -0.55]];
      c.beginPath();
      pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + px * rx, y + py * ry));
      c.closePath();
    } else {
      c.beginPath();
      c.ellipse(x, y, rx, ry, shape === 'oval' ? -0.15 : 0, 0, Math.PI * 2);
    }
  }

  // ---------- Bosque, desierto y ruinas: dibujo de antes de la sesión 47, sin cambios ----------
  function drawFloorClassic(c, theme, x0, x1, y0, y1, tile) {
    const savedCap = c.lineCap;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const n = noise(x, y, 3);
      const px = x * tile + 5 + noise(x, y, 4) * (tile - 14);
      const py = y * tile + 5 + noise(x, y, 5) * (tile - 14);
      if (theme === 'forest' || theme === 'desert' || theme === 'ruins') {
        // Fondo de césped pixelado común a los tres mapas, con lluvia, flores y setas.
        c.strokeStyle = n > 0.55 ? '#4e9256' : '#b5d97b'; c.lineWidth = 1.8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 7); c.quadraticCurveTo(px + 2, py + 2, px + 4, py + 4); c.moveTo(px + 5, py + 8); c.quadraticCurveTo(px + 8, py + 1, px + 10, py + 5); c.stroke();
        if (n > 0.82) {
          c.fillStyle = n > 0.94 ? '#f4a9c2' : '#f6df87';
          c.beginPath(); c.arc(px + 13, py + 10, 2.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fff4c0'; c.beginPath(); c.arc(px + 13, py + 10, 0.9, 0, Math.PI * 2); c.fill();
        }
        if (n < 0.035) {
          c.fillStyle = '#c88662'; c.beginPath(); c.ellipse(px + 17, py + 17, 3.5, 2.3, 0, Math.PI, Math.PI * 2); c.fill();
          c.fillStyle = '#fff0d3'; c.fillRect(px + 15, py + 17, 4, 3);
        }
        if (noise(x, y, 23) > 0.68) {
          c.strokeStyle = 'rgba(217, 250, 255, 0.55)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(px + 8, py - 1); c.lineTo(px + 6, py + 5); c.moveTo(px + 19, py + 4); c.lineTo(px + 17, py + 10); c.stroke();
        }
      } else if (theme === 'desert') {
        // Dunas finas, huellas, huesitos y flores del desierto sobre arena cálida.
        c.strokeStyle = n > 0.5 ? '#d4b875' : '#f6dfa2'; c.lineWidth = 1.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 3); c.quadraticCurveTo(px + 7, py - 1, px + 15, py + 3); c.moveTo(px + 4, py + 8); c.quadraticCurveTo(px + 10, py + 5, px + 18, py + 8); c.stroke();
        if (n > 0.88) {
          c.fillStyle = n > 0.96 ? '#db7085' : '#a77b52';
          if (n > 0.96) { c.beginPath(); c.arc(px + 16, py + 16, 2.2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f4d782'; c.beginPath(); c.arc(px + 16, py + 16, 0.8, 0, Math.PI * 2); c.fill(); }
          else { c.lineWidth = 2; c.beginPath(); c.moveTo(px + 11, py + 16); c.lineTo(px + 18, py + 16); c.moveTo(px + 11, py + 14); c.lineTo(px + 11, py + 18); c.moveTo(px + 18, py + 14); c.lineTo(px + 18, py + 18); c.stroke(); }
        }
      } else {
        // Baldosas rotas, pequeñas runas y brotes entre las ruinas antiguas.
        c.strokeStyle = n > 0.5 ? '#727f7c' : '#c0b8a4'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(px, py + 1); c.lineTo(px + 5, py + 4); c.lineTo(px + 3, py + 8); c.moveTo(px + 10, py + 2); c.lineTo(px + 14, py + 5); c.stroke();
        if (n > 0.85) { c.fillStyle = '#6f9b69'; c.beginPath(); c.ellipse(px + 17, py + 15, 3.5, 1.8, -0.6, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(px + 19, py + 12, 2.8, 1.6, 0.5, 0, Math.PI * 2); c.fill(); }
        if (n < 0.08) { c.fillStyle = '#d9bf79'; c.beginPath(); c.arc(px + 16, py + 16, 1.6, 0, Math.PI * 2); c.fill(); }
      }
    }
    c.lineCap = savedCap;   // no dejar el contexto cambiado a quien lo use después
  }

  function drawObstacleClassic(c, theme, x, y, size, gx, gy) {
    const n = noise(gx, gy, 8);
    c.save();
    if (theme === 'forest') {
      // Copa redonda y frondosa con hojas en varios tonos: los grupos contiguos se funden visualmente.
      const cx = x + size / 2 + (n - 0.5) * 4;
      const cy = y + size / 2 + 1;
      c.fillStyle = 'rgba(29, 69, 47, 0.3)'; c.beginPath(); c.ellipse(cx + 3, cy + 8, 19, 12, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#775238'; c.beginPath(); c.ellipse(cx + 1, cy + 8, 5, 7, 0, 0, Math.PI * 2); c.fill();
      const dark = n > 0.5 ? '#176344' : '#15563f';
      c.fillStyle = dark; c.beginPath(); c.ellipse(cx, cy, 19, 17, 0, 0, Math.PI * 2); c.fill();
      const gradient = c.createRadialGradient(cx - 7, cy - 9, 2, cx, cy, 22);
      gradient.addColorStop(0, n > 0.5 ? '#a7ee62' : '#72dc61');
      gradient.addColorStop(0.48, n > 0.5 ? '#36ae58' : '#25954c');
      gradient.addColorStop(1, dark);
      c.fillStyle = gradient; c.beginPath(); c.ellipse(cx, cy - 2, 16.5, 15, 0, 0, Math.PI * 2); c.fill();
      for (const [dx, dy, r] of [[-9, -4, 5], [0, -9, 5.8], [9, -4, 4.8], [-5, 5, 5.3], [5, 5, 5]]) {
        c.fillStyle = noise(gx + dx, gy + dy, 14) > 0.5 ? '#4e9850' : '#6eae58';
        c.beginPath(); c.ellipse(cx + dx, cy + dy, r, r * 0.75, dx * 0.04, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(208, 236, 133, 0.62)'; c.beginPath(); c.ellipse(cx + dx - 1.4, cy + dy - 1.8, 1.8, 1, -0.4, 0, Math.PI * 2); c.fill();
      }
    } else if (theme === 'desert' && n > 0.18) {
      // Cactus de varias ramas con maceta de arena, espinas suaves y flor coral.
      const cx = x + 20 + (n - 0.5) * 4;
      c.fillStyle = 'rgba(96, 65, 39, 0.26)'; c.beginPath(); c.ellipse(cx + 3, y + 34, 15, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#247051'; c.beginPath(); c.ellipse(cx, y + 20, 11, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = n > 0.58 ? '#63a964' : '#4e9b62'; c.beginPath(); c.ellipse(cx - 2, y + 18, 7, 11, -0.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#39815a'; roundedRect(c, cx - 14, y + 17, 8, 4, 2); c.fill(); roundedRect(c, cx - 14, y + 9, 4, 12, 2); c.fill();
      roundedRect(c, cx + 7, y + 22, 8, 4, 2); c.fill(); roundedRect(c, cx + 11, y + 14, 4, 12, 2); c.fill();
      c.strokeStyle = '#c7e09a'; c.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const py = y + 13 + i * 5; c.beginPath(); c.moveTo(cx - 7, py); c.lineTo(cx - 9, py - 1); c.moveTo(cx + 6, py + 1); c.lineTo(cx + 8, py); c.stroke(); }
      if (n > 0.7) { c.fillStyle = '#f28a9c'; c.beginPath(); c.arc(cx, y + 6, 3.2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(cx, y + 6, 1.1, 0, Math.PI * 2); c.fill(); }
    } else if (theme === 'desert') {
      // Afloramiento de roca erosionado, cálido y redondeado.
      c.fillStyle = 'rgba(105, 73, 48, 0.24)'; c.beginPath(); c.ellipse(x + 22, y + 33, 18, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = n > 0.5 ? '#8d573f' : '#a66749';
      c.beginPath(); c.moveTo(x + 4, y + 25); c.quadraticCurveTo(x + 7, y + 15, x + 13, y + 14); c.quadraticCurveTo(x + 18, y + 4, x + 26, y + 11); c.quadraticCurveTo(x + 36, y + 13, x + 37, y + 25); c.quadraticCurveTo(x + 30, y + 34, x + 19, y + 31); c.quadraticCurveTo(x + 8, y + 35, x + 4, y + 25); c.fill();
      c.fillStyle = '#d9a46c'; c.beginPath(); c.ellipse(x + 19, y + 17, 8, 4, -0.35, Math.PI, Math.PI * 2); c.fill();
      c.fillStyle = '#f0cb83'; c.beginPath(); c.ellipse(x + 29, y + 24, 3, 1.7, 0.2, 0, Math.PI * 2); c.fill();
    } else {
      // Columna antigua o montículo de sillares con cantos redondos, musgo y un mosaico.
      c.fillStyle = 'rgba(31, 24, 58, 0.34)'; c.beginPath(); c.ellipse(x + 23, y + 34, 18, 5, 0, 0, Math.PI * 2); c.fill();
      if (n > 0.52) {
        c.fillStyle = '#393654'; c.beginPath(); c.ellipse(x + 20, y + 21, 12, 15, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#66618f'; c.beginPath(); c.ellipse(x + 19, y + 17, 11, 11, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#aaa0ca'; c.beginPath(); c.ellipse(x + 20, y + 10, 14, 5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e0d6fa'; c.beginPath(); c.ellipse(x + 15, y + 8, 4, 2, -0.4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#48456e'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 23, y + 13); c.lineTo(x + 18, y + 20); c.lineTo(x + 22, y + 24); c.stroke();
      } else {
        for (const [dx, dy, rx, ry, color] of [[8, 19, 9, 7, '#736d9f'], [21, 15, 11, 8, '#9990bb'], [28, 24, 8, 7, '#555477'], [15, 28, 10, 5, '#64628c']]) {
          c.fillStyle = color; c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, (dx - dy) * 0.03, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#d4c8ed'; c.beginPath(); c.ellipse(x + 13, y + 16, 4, 2, -0.3, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#55c5b5'; c.beginPath(); c.ellipse(x + (n > 0.5 ? 10 : 30), y + 28, 5, 2.5, -0.5, 0, Math.PI * 2); c.fill();
      if (n > 0.82) { c.fillStyle = '#e778df'; c.beginPath(); c.arc(x + 31, y + 13, 3.5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f8c6ff'; c.beginPath(); c.arc(x + 31, y + 13, 1.2, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  }

  function drawLandmarkClassic(c, theme, landmark) {
    if (!landmark) return;
    const { x, y } = landmark;
    c.save();
    if (theme === 'forest') {
      // Laguna rodeada de hierba, nenúfares y flores pequeñas.
      c.fillStyle = '#6c9c58'; c.beginPath(); c.ellipse(x, y + 5, 78, 56, -0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c6b77c'; c.beginPath(); c.ellipse(x, y, 72, 49, -0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4ba7a0'; c.beginPath(); c.ellipse(x, y - 2, 65, 42, -0.08, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#79c9b0';
      c.fillRect(x - 32, y - 20, 24, 3); c.fillRect(x + 12, y + 11, 28, 3); c.fillRect(x + 30, y - 25, 12, 3);
      for (const [dx, dy] of [[-35, 8], [24, -13], [4, 24]]) {
        c.fillStyle = '#397b50'; c.beginPath(); c.ellipse(x + dx, y + dy, 9, 5, -0.3, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f783ac'; c.fillRect(x + dx - 2, y + dy - 5, 4, 4);
        c.fillStyle = '#ffd43b'; c.fillRect(x + dx - 1, y + dy - 4, 2, 2);
      }
      for (const [dx, dy, r] of [[-84, -16, 7], [-72, 52, 5], [78, 28, 8], [56, -58, 5]]) {
        c.fillStyle = 'rgba(41, 68, 46, 0.22)'; c.beginPath(); c.ellipse(x + dx + 2, y + dy + 3, r + 2, r * 0.7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#b5b6a1'; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * 0.65, -0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e0d8b4'; c.beginPath(); c.ellipse(x + dx - 2, y + dy - 1, r * 0.38, r * 0.2, -0.2, 0, Math.PI * 2); c.fill();
      }
      for (const [dx, dy] of [[-100, 28], [94, -22], [-47, 65]]) {
        c.fillStyle = '#416e48'; c.beginPath(); c.ellipse(x + dx, y + dy, 8, 4, -0.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e4ab67'; c.beginPath(); c.arc(x + dx + 2, y + dy - 3, 3, Math.PI, Math.PI * 2); c.fill();
        c.fillStyle = '#f7ead0'; c.fillRect(x + dx + 1, y + dy - 3, 2, 4);
      }
    } else if (theme === 'desert') {
      // Oasis azul verdosa, con una orilla dorada y dos palmeras.
      c.fillStyle = 'rgba(93, 68, 39, 0.2)'; c.beginPath(); c.ellipse(x, y + 14, 82, 49, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c39a59'; c.beginPath(); c.ellipse(x, y + 5, 78, 47, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#43a99d'; c.beginPath(); c.ellipse(x, y + 2, 67, 38, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8ed6ba'; c.fillRect(x - 26, y - 7, 22, 3); c.fillRect(x + 8, y + 9, 28, 3);
      for (const side of [-1, 1]) {
        const px = x + side * 52; const py = y - 27;
        c.strokeStyle = '#79543b'; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 28); c.quadraticCurveTo(px + side * 3, py + 12, px - side * 2, py); c.stroke();
        c.strokeStyle = '#39835b'; c.lineWidth = 5;
        for (const angle of [-2.75, -2.15, -1.57, -0.95, -0.35]) {
          c.beginPath(); c.moveTo(px - side * 2, py);
          c.quadraticCurveTo(px + Math.cos(angle) * 10, py + Math.sin(angle) * 8, px + Math.cos(angle) * 22, py + Math.sin(angle) * 15);
          c.stroke();
        }
      }
      // Una pequeña tienda de campaña y cestas de dátiles hacen que el oasis parezca habitado.
      c.fillStyle = 'rgba(91, 63, 39, 0.24)'; c.beginPath(); c.ellipse(x - 102, y + 48, 19, 6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a95449'; c.beginPath(); c.moveTo(x - 120, y + 47); c.lineTo(x - 102, y + 23); c.lineTo(x - 84, y + 47); c.closePath(); c.fill();
      c.fillStyle = '#e5bd78'; c.beginPath(); c.moveTo(x - 102, y + 47); c.lineTo(x - 102, y + 25); c.lineTo(x - 88, y + 47); c.closePath(); c.fill();
      c.strokeStyle = '#69482f'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 122, y + 48); c.lineTo(x - 102, y + 23); c.lineTo(x - 82, y + 48); c.stroke();
      c.fillStyle = '#704832'; c.beginPath(); c.ellipse(x + 99, y + 42, 8, 6, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#e3a743' : '#c77e35'; c.beginPath(); c.arc(x + 94 + i * 4, y + 37 - (i % 2) * 3, 3, 0, Math.PI * 2); c.fill(); }
    } else {
      // Fuente antigua con borde de piedra, agua y un pedestal central agrietado.
      c.fillStyle = 'rgba(48, 51, 61, 0.25)'; c.beginPath(); c.ellipse(x, y + 9, 79, 57, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#494568'; c.beginPath(); c.ellipse(x, y, 76, 54, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8982ad'; c.beginPath(); c.ellipse(x, y - 4, 68, 47, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#49a9c2'; c.beginPath(); c.ellipse(x, y - 5, 57, 37, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#d3b8f1'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 5, 60, 40, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#696d7a'; c.fillRect(x - 11, y - 18, 22, 30);
      c.fillStyle = '#aaa797'; c.fillRect(x - 16, y - 22, 32, 7);
      c.fillStyle = '#d3c8b2'; c.fillRect(x - 7, y - 19, 5, 18);
      c.fillStyle = '#a0f2ee'; c.fillRect(x - 38, y + 2, 18, 3); c.fillRect(x + 21, y - 13, 22, 3);
      // Columnas caídas, mosaicos rotos y un par de antorchas distinguen el patio antiguo.
      for (const [dx, dy, rot] of [[-94, -38, -0.35], [91, 43, 0.6], [73, -64, -0.2]]) {
        c.save(); c.translate(x + dx, y + dy); c.rotate(rot);
        c.fillStyle = 'rgba(38, 41, 50, 0.24)'; c.beginPath(); c.ellipse(3, 5, 20, 8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#56517e'; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#a79aca'; c.beginPath(); c.ellipse(-2, -1, 11, 4, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#d9cafa'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, -2); c.lineTo(2, 1); c.stroke();
        c.restore();
      }
      for (const [dx, dy] of [[-83, 55], [88, -24], [-67, -68], [62, 67]]) {
        c.fillStyle = '#ad9d78'; c.beginPath(); c.arc(x + dx, y + dy, 3, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#6e9a69'; c.beginPath(); c.ellipse(x + dx + 5, y + dy + 2, 5, 2, -0.4, 0, Math.PI * 2); c.fill();
      }
      for (const dx of [-112, 112]) {
        c.fillStyle = 'rgba(41, 34, 30, 0.25)'; c.beginPath(); c.ellipse(x + dx, y + 16, 8, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#66636b'; c.fillRect(x + dx - 5, y + 5, 10, 13);
        c.fillStyle = '#b2a58d'; c.beginPath(); c.ellipse(x + dx, y + 5, 8, 3, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e6ad55'; c.beginPath(); c.arc(x + dx, y + 1, 3, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }

  function drawPonds(c, ponds, theme) {
    const bank = ({ desert: '#bd9759', ruins: '#655d8b', beach: '#d8b56f', jungle: '#496e46' })[theme] || '#55ad6c';
    const water = ({ desert: '#43a99d', ruins: '#55c7dd', beach: '#4daec2', jungle: '#397f79' })[theme] || '#4bbfc2';
    for (const pond of ponds) {
      if (pond.landmark) continue;
      c.save();
      c.fillStyle = 'rgba(13, 16, 26, 0.2)';
      pondPath(c, { ...pond, y: pond.y + 7 }, 1.12);
      c.fill();
      c.fillStyle = bank;
      pondPath(c, pond, 1.13);
      c.fill();
      c.fillStyle = water;
      pondPath(c, pond, 0.98);
      c.fill();
      c.strokeStyle = 'rgba(195, 245, 224, 0.65)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(pond.x - pond.rx * 0.18, pond.y - pond.ry * 0.22, pond.rx * 0.34, Math.max(2, pond.ry * 0.06), -0.18, 0, Math.PI * 0.8);
      c.stroke();
      if (theme === 'forest' && pond.rx > 48) {
        c.fillStyle = '#397b50';
        c.beginPath(); c.ellipse(pond.x + pond.rx * 0.32, pond.y + pond.ry * 0.12, 9, 5, -0.3, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f783ac'; c.fillRect(pond.x + pond.rx * 0.32 - 2, pond.y + pond.ry * 0.12 - 5, 4, 4);
      }
      c.restore();
    }
  }

  function label(text, x, y, color) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = DARK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // ---------- Iconos: trampa de oso, chicle, acelerador y bomba ----------
  // Se dibujan con formas, no con emojis, para que se vean igual en todos los ordenadores.
  // (x, y) es el centro y s el radio aproximado del dibujo.

  function circle(c, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
  }

  // Listas fijas de los iconos: se crean una vez aquí en vez de en cada llamada (cada cuadro).
  const SIDES = [-1, 1];
  const TRAP_JAWS = [[Math.PI + 0.45, Math.PI * 2 - 0.45], [0.45, Math.PI - 0.45]];   // arco de cada mandíbula
  const GUM_BLOBS = [[-0.3, 0.15, 0.55], [0.28, 0.25, 0.5], [0, -0.15, 0.58], [-0.05, 0.42, 0.42]];
  const BOOST_BOLT = [[0.18, -1], [-0.55, 0.12], [-0.05, 0.12], [-0.2, 1], [0.55, -0.16], [0.05, -0.16]];
  const ICE_TURNS = [-0.7, 0.7];

  // Trampa de oso abierta vista desde arriba: dos mandíbulas con dientes, placa en el centro
  // y los muelles a los lados, que es lo que la distingue a simple vista.
  function drawTrap(c, x, y, s) {
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const side of SIDES) {                   // muelles en zigzag
      c.beginPath();
      for (let i = 0; i <= 6; i++) {
        const px = x + side * (s * 0.62 + i * s * 0.1);
        const py = y + (i % 2 ? -1 : 1) * s * 0.2;
        c[i ? 'lineTo' : 'moveTo'](px, i === 0 || i === 6 ? y : py);
      }
      c.strokeStyle = DARK;
      c.lineWidth = s * 0.26;
      c.stroke();
      c.strokeStyle = '#adb5bd';
      c.lineWidth = s * 0.12;
      c.stroke();
    }
    circle(c, x, y, s * 0.24);                    // placa que dispara la trampa
    c.fillStyle = '#868e96';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.08;
    c.stroke();
    // Mandíbulas: arriba y abajo, con un hueco a cada lado donde van los muelles.
    for (const [a0, a1] of TRAP_JAWS) {
      c.beginPath();
      c.arc(x, y, s * 0.62, a0, a1);
      c.strokeStyle = DARK;
      c.lineWidth = s * 0.3;
      c.stroke();
      c.strokeStyle = '#ced4da';
      c.lineWidth = s * 0.16;
      c.stroke();
      // Dientes hacia el centro.
      const teeth = 5;
      for (let i = 0; i < teeth; i++) {
        const a = a0 + ((i + 0.5) * (a1 - a0)) / teeth;
        const w = (a1 - a0) / teeth / 2;
        c.beginPath();
        c.moveTo(x + Math.cos(a - w) * s * 0.55, y + Math.sin(a - w) * s * 0.55);
        c.lineTo(x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3);
        c.lineTo(x + Math.cos(a + w) * s * 0.55, y + Math.sin(a + w) * s * 0.55);
        c.closePath();
        c.fillStyle = '#f1f3f5';
        c.fill();
        c.strokeStyle = DARK;
        c.lineWidth = s * 0.05;
        c.stroke();
      }
    }
    for (const side of SIDES) {                   // bisagras
      circle(c, x + side * s * 0.62, y, s * 0.12);
      c.fillStyle = '#495057';
      c.fill();
      c.strokeStyle = DARK;
      c.lineWidth = s * 0.06;
      c.stroke();
    }
  }

  // Chicle masticado: mancha rosa con una pompa.
  function drawGum(c, x, y, s) {
    c.fillStyle = '#a61e4d';                      // contorno: los mismos círculos un poco más grandes
    for (const [dx, dy, r] of GUM_BLOBS) { circle(c, x + dx * s, y + dy * s, r * s + s * 0.12); c.fill(); }
    c.fillStyle = '#f783ac';
    for (const [dx, dy, r] of GUM_BLOBS) { circle(c, x + dx * s, y + dy * s, r * s); c.fill(); }
    c.fillStyle = 'rgba(255, 255, 255, 0.55)';    // brillo
    c.beginPath();
    c.ellipse(x - s * 0.2, y - s * 0.32, s * 0.22, s * 0.12, -0.5, 0, Math.PI * 2);
    c.fill();
    circle(c, x + s * 0.55, y - s * 0.55, s * 0.32);  // pompa
    c.fillStyle = '#fcc2d7';
    c.fill();
    c.strokeStyle = '#a61e4d';
    c.lineWidth = s * 0.1;
    c.stroke();
  }

  // Acelerador: plataforma verde con un rayo.
  function drawBoost(c, x, y, s) {
    circle(c, x, y, s * 0.95);
    c.fillStyle = '#2b8a3e';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.12;
    c.stroke();
    circle(c, x, y, s * 0.78);
    c.strokeStyle = '#8ce99a';
    c.lineWidth = s * 0.1;
    c.stroke();
    const k = s * 0.72;
    c.beginPath();
    BOOST_BOLT.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + px * k, y + py * k));
    c.closePath();
    c.fillStyle = '#ffd43b';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.08;
    c.lineJoin = 'round';
    c.stroke();
  }

  // Lupa: aro metálico con cristal azulado, brillo y mango de madera.
  function drawLens(c, x, y, s) {
    const gx = x - s * 0.18;
    const gy = y - s * 0.18;
    c.lineCap = 'round';
    c.strokeStyle = DARK;                         // mango con contorno
    c.lineWidth = s * 0.42;
    c.beginPath();
    c.moveTo(gx + s * 0.45, gy + s * 0.45);
    c.lineTo(x + s * 0.9, y + s * 0.9);
    c.stroke();
    c.strokeStyle = '#a5682a';
    c.lineWidth = s * 0.26;
    c.stroke();
    c.lineCap = 'butt';
    circle(c, gx, gy, s * 0.62);                  // cristal
    c.fillStyle = '#a5d8ff';
    c.fill();
    c.strokeStyle = DARK;                         // aro
    c.lineWidth = s * 0.3;
    c.stroke();
    c.strokeStyle = '#ced4da';
    c.lineWidth = s * 0.17;
    c.stroke();
    c.fillStyle = 'rgba(255, 255, 255, 0.7)';     // brillo
    c.beginPath();
    c.ellipse(gx - s * 0.2, gy - s * 0.22, s * 0.2, s * 0.11, -0.7, 0, Math.PI * 2);
    c.fill();
  }

  // Hielo: bloque azul claro con un copo de nieve.
  function drawIce(c, x, y, s) {
    circle(c, x, y, s * 0.95);
    c.fillStyle = '#d0ebff';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.12;
    c.stroke();
    c.strokeStyle = '#1864ab';
    c.lineWidth = s * 0.12;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {                 // tres ejes que forman el copo
      const a = (i * Math.PI) / 3;
      const dx = Math.cos(a) * s * 0.68;
      const dy = Math.sin(a) * s * 0.68;
      c.beginPath();
      c.moveTo(x - dx, y - dy);
      c.lineTo(x + dx, y + dy);
      c.stroke();
      for (const sign of SIDES) {                 // puntas en V al final de cada eje
        const ex = x + sign * dx;
        const ey = y + sign * dy;
        for (const turn of ICE_TURNS) {
          c.beginPath();
          c.moveTo(ex, ey);
          c.lineTo(ex - sign * Math.cos(a + turn) * s * 0.22, ey - sign * Math.sin(a + turn) * s * 0.22);
          c.stroke();
        }
      }
    }
    c.lineCap = 'butt';
  }

  // Escudo: blasón azul con borde claro y una franja central.
  function drawShield(c, x, y, s) {
    const path = (k) => {
      c.beginPath();
      c.moveTo(x - s * 0.82 * k, y - s * 0.85 * k);
      c.lineTo(x + s * 0.82 * k, y - s * 0.85 * k);
      c.lineTo(x + s * 0.82 * k, y + s * 0.05 * k);
      c.quadraticCurveTo(x + s * 0.82 * k, y + s * 0.65 * k, x, y + s * 1.0 * k);
      c.quadraticCurveTo(x - s * 0.82 * k, y + s * 0.65 * k, x - s * 0.82 * k, y + s * 0.05 * k);
      c.closePath();
    };
    path(1);
    c.fillStyle = '#1c7ed6';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.14;
    c.lineJoin = 'round';
    c.stroke();
    path(0.72);
    c.strokeStyle = '#a5d8ff';
    c.lineWidth = s * 0.1;
    c.stroke();
    c.beginPath();                                // franja vertical
    c.moveTo(x, y - s * 0.55);
    c.lineTo(x, y + s * 0.6);
    c.strokeStyle = '#e7f5ff';
    c.lineWidth = s * 0.16;
    c.stroke();
    c.lineJoin = 'miter';
  }

  // Reloj: esfera blanca con aro naranja y las agujas.
  function drawClock(c, x, y, s) {
    circle(c, x, y, s * 0.95);
    c.fillStyle = '#f8f9fa';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.34;
    c.stroke();
    c.strokeStyle = '#e8590c';
    c.lineWidth = s * 0.2;
    c.stroke();
    c.strokeStyle = DARK;
    c.lineCap = 'round';
    c.lineWidth = s * 0.1;
    for (let i = 0; i < 4; i++) {                 // marcas de las 12, 3, 6 y 9
      const a = (i * Math.PI) / 2;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * s * 0.58, y + Math.sin(a) * s * 0.58);
      c.lineTo(x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7);
      c.stroke();
    }
    c.lineWidth = s * 0.14;
    c.beginPath();                                // agujas: minutero hacia arriba y horario hacia la derecha
    c.moveTo(x + s * 0.4, y);
    c.lineTo(x, y);
    c.lineTo(x, y - s * 0.52);
    c.stroke();
    c.lineCap = 'butt';
  }

  // Intercambio: disco violeta con dos flechas que se cruzan, una hacia cada lado.
  function drawSwap(c, x, y, s) {
    circle(c, x, y, s * 0.95);
    c.fillStyle = '#7048e8';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.2;
    c.stroke();
    c.strokeStyle = '#f3f0ff';
    c.fillStyle = '#f3f0ff';
    c.lineWidth = s * 0.15;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const side of SIDES) {                   // arriba hacia la derecha (side = 1) y abajo hacia la izquierda (side = -1)
      const yy = y - side * s * 0.3;
      c.beginPath();
      c.moveTo(x - side * s * 0.5, yy);
      c.lineTo(x + side * s * 0.3, yy);
      c.stroke();
      c.beginPath();                              // punta de la flecha
      c.moveTo(x + side * s * 0.58, yy);
      c.lineTo(x + side * s * 0.22, yy - s * 0.26);
      c.lineTo(x + side * s * 0.22, yy + s * 0.26);
      c.closePath();
      c.fill();
    }
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
  }

  // Niebla: nube gris con tres bultos y dos líneas de bruma debajo.
  function drawFog(c, x, y, s) {
    c.beginPath();
    c.arc(x - s * 0.42, y + s * 0.05, s * 0.38, 0, Math.PI * 2);
    c.arc(x + s * 0.05, y - s * 0.2, s * 0.48, 0, Math.PI * 2);
    c.arc(x + s * 0.48, y + s * 0.08, s * 0.34, 0, Math.PI * 2);
    c.fillStyle = '#ced4da';
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.18;
    c.stroke();
    c.fill();
    c.strokeStyle = '#495057';
    c.lineWidth = s * 0.13;
    c.lineCap = 'round';
    for (const [dy, half] of [[0.55, 0.7], [0.82, 0.45]]) {
      c.beginPath();
      c.moveTo(x - s * half, y + s * dy);
      c.lineTo(x + s * half, y + s * dy);
      c.stroke();
    }
    c.lineCap = 'butt';
  }

  // Salto: disco verde con un muelle en zigzag y una flecha hacia arriba.
  function drawJump(c, x, y, s) {
    circle(c, x, y, s * 0.95);
    c.fillStyle = '#2b8a3e';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.2;
    c.stroke();
    c.strokeStyle = '#ebfbee';
    c.fillStyle = '#ebfbee';
    c.lineWidth = s * 0.13;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();                                // muelle
    c.moveTo(x - s * 0.4, y + s * 0.6);
    c.lineTo(x + s * 0.4, y + s * 0.45);
    c.lineTo(x - s * 0.4, y + s * 0.3);
    c.lineTo(x + s * 0.4, y + s * 0.15);
    c.stroke();
    c.beginPath();                                // flecha hacia arriba
    c.moveTo(x, y + s * 0.05);
    c.lineTo(x, y - s * 0.45);
    c.stroke();
    c.beginPath();
    c.moveTo(x, y - s * 0.72);
    c.lineTo(x - s * 0.3, y - s * 0.35);
    c.lineTo(x + s * 0.3, y - s * 0.35);
    c.closePath();
    c.fill();
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
  }

  // Moneda doble: moneda dorada con un 2 grande en el centro.
  function drawDouble(c, x, y, s) {
    circle(c, x, y, s * 0.95);
    c.fillStyle = '#fcc419';
    c.fill();
    c.strokeStyle = DARK;
    c.lineWidth = s * 0.2;
    c.stroke();
    circle(c, x, y, s * 0.68);
    c.strokeStyle = '#e67700';
    c.lineWidth = s * 0.1;
    c.stroke();
    c.fillStyle = DARK;                           // el número 2 con el mismo trazo en todas las paletas
    c.font = `bold ${Math.round(s * 1.15)}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('2', x, y + s * 0.06);
  }

  // Imán de herradura: rojo con las puntas plateadas, abierto hacia arriba.
  function drawMagnet(c, x, y, s) {
    const r = s * 0.5;
    const top = y - s * 0.62;
    const cy = y + s * 0.08;
    const path = () => {
      c.beginPath();
      c.moveTo(x - r, top);
      c.lineTo(x - r, cy);
      c.arc(x, cy, r, Math.PI, 0, true);
      c.lineTo(x + r, top);
    };
    c.lineCap = 'butt';
    path();
    c.strokeStyle = DARK;                         // contorno
    c.lineWidth = s * 0.58;
    c.stroke();
    path();
    c.strokeStyle = '#e03131';
    c.lineWidth = s * 0.4;
    c.stroke();
    c.strokeStyle = '#dee2e6';                    // puntas plateadas
    for (const side of SIDES) {
      c.beginPath();
      c.moveTo(x + side * r, top);
      c.lineTo(x + side * r, top + s * 0.3);
      c.stroke();
    }
  }

  // Bomba clásica: esfera negra con borde claro, boquilla, mecha y chispa.
  function drawBombIcon(c, x, y, s, variant = 'standard', fuse = null) {
    const f = fuse ? fuse.frac : 1;
    const urgent = Boolean(fuse && fuse.urgent);
    const lit = !fuse || !urgent || fuse.on;      // en los últimos segundos la chispa y el borde parpadean
    const bx = x - s * 0.1;
    const by = y + s * 0.15;
    c.save();                                     // boquilla, inclinada hacia arriba a la derecha
    c.translate(bx + s * 0.5, by - s * 0.5);
    c.rotate(Math.PI / 4);
    c.fillStyle = '#868e96';
    c.strokeStyle = '#f1f3f5';
    c.lineWidth = s * 0.08;
    c.beginPath();
    c.rect(-s * 0.22, -s * 0.18, s * 0.44, s * 0.36);
    c.fill();
    c.stroke();
    c.restore();
    circle(c, bx, by, s * 0.75);                  // cuerpo
    c.fillStyle = variant === 'frozen' ? '#1c8cae'
      : (variant === 'explosive' ? '#a63c22' : (variant === 'mystery' ? '#624091' : '#212529'));
    c.fill();
    c.strokeStyle = urgent && lit ? DANGER : '#f1f3f5';   // borde rojo en los últimos segundos
    c.lineWidth = s * 0.12;
    c.stroke();
    c.fillStyle = 'rgba(255, 255, 255, 0.35)';    // brillo
    c.beginPath();
    c.ellipse(bx - s * 0.28, by - s * 0.3, s * 0.2, s * 0.12, -0.7, 0, Math.PI * 2);
    c.fill();
    // Mecha: un tramo de la curva entera. Cuanto menos tiempo queda, más corta (nunca desaparece).
    const p0 = { x: bx + s * 0.68, y: by - s * 0.68 };
    const p1 = { x: bx + s * 0.75, y: by - s * 1.1 };
    const p2 = { x: bx + s * 1.0, y: by - s * 1.05 };
    const k = 0.18 + 0.82 * f;
    const mix = (a, b) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    const q1 = mix(p0, p1);
    const end = mix(q1, mix(p1, p2));
    c.strokeStyle = urgent ? DANGER : '#e9d8a6';
    c.lineWidth = s * (urgent ? 0.16 : 0.12);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p0.x, p0.y);
    c.quadraticCurveTo(q1.x, q1.y, end.x, end.y);
    c.stroke();
    c.lineCap = 'butt';
    if (lit) {
      const sx = end.x + s * 0.05;                // chispa en forma de estrella, al final de la mecha
      const sy = end.y - s * 0.03;
      const big = urgent ? 1.25 : 1;
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const r = (i % 2 ? s * 0.14 : s * 0.38) * big;
        c[i ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      }
      c.closePath();
      c.fillStyle = '#ff922b';
      c.fill();
      circle(c, sx, sy, s * 0.13 * big);
      c.fillStyle = '#fff3bf';
      c.fill();
    }
  }

  const ICONS = { trap: drawTrap, gum: drawGum, boost: drawBoost, lens: drawLens, magnet: drawMagnet, ice: drawIce, shield: drawShield, clock: drawClock, swap: drawSwap, double: drawDouble, fog: drawFog, jump: drawJump, bomb: drawBombIcon };

  function drawIcon(c, type, x, y, s, variant, fuse) {
    c.save();
    ICONS[type](c, x, y, s, variant, fuse);
    c.restore();
  }

  // El mismo dibujo como imagen, para usarlo en la leyenda y en las instrucciones.
  const iconCache = {};
  function iconURL(type, variant = 'standard') {
    const key = `${type}:${variant}`;
    if (!iconCache[key]) {
      const off = document.createElement('canvas');
      off.width = 64;
      off.height = 64;
      drawIcon(off.getContext('2d'), type, 32, type === 'bomb' ? 36 : 32, type === 'trap' ? 22 : 24, variant);
      iconCache[key] = off.toDataURL();
    }
    return iconCache[key];
  }

  function roundedRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Forma elegida por cada jugador: círculo, cuadrado, triángulo, rombo, estrella y más.
  function shapePath(c, shape, x, y, r) {
    const poly = (n, rot, rr) => {
      for (let i = 0; i < n; i++) {
        const a = rot + (i * 2 * Math.PI) / n;
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.closePath();
    };
    c.beginPath();
    const index = SHAPES.indexOf(shape);
    switch (index < 0 ? 0 : index) {
      case 0: c.arc(x, y, r, 0, Math.PI * 2); break;
      case 1: poly(4, Math.PI / 4, r * 1.3); break;
      case 2: poly(3, -Math.PI / 2, r * 1.35); break;
      case 3: poly(4, 0, r * 1.3); break;
      case 4:
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rr = i % 2 ? r * 0.6 : r * 1.4;
          c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        c.closePath();
        break;
      case 5: poly(6, 0, r * 1.15); break;
      case 6: {
        const a = r * 0.45;
        const b = r * 1.2;
        [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]
          .forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + px, y + py));
        c.closePath();
        break;
      }
      default: poly(5, -Math.PI / 2, r * 1.25);
    }
  }

  // ---------- Minimapa ----------

  const MINIMAP_WIDTH = 160; // ancho aproximado del minimapa, sea cual sea el tamaño del mapa
  let MINI = 4;              // píxeles por casilla: se calcula con las columnas del mapa (4 en el Normal)

  function buildMinimap() {
    MINI = Math.max(2, Math.round(MINIMAP_WIDTH / map.cols));
    const off = document.createElement('canvas');
    off.width = map.cols * MINI;
    off.height = map.rows * MINI;
    const c = off.getContext('2d');
    const colors = THEMES[map.theme] || THEMES.forest;
    c.fillStyle = colors.floor;
    c.fillRect(0, 0, off.width, off.height);
    if (map.theme === 'beach') { c.fillStyle = '#247caa'; c.fillRect(beachShoreCol() * MINI, 0, off.width - beachShoreCol() * MINI, off.height); }
    c.fillStyle = colors.obstacle;
    map.walls.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '1' && !(map.theme === 'beach' && x >= beachShoreCol())) c.fillRect(x * MINI, y * MINI, MINI, MINI);
    });
    c.fillStyle = map.theme === 'beach' ? '#4daec2' : (map.theme === 'jungle' ? '#397f79' : '#4ba7a0');
    for (const pond of map.ponds || []) {
      c.beginPath();
      c.ellipse(pond.x / map.tile * MINI, pond.y / map.tile * MINI,
        pond.rx / map.tile * MINI, pond.ry / map.tile * MINI, 0, 0, Math.PI * 2);
      c.fill();
    }
    return off;
  }

  function drawMinimap(w, h, onScreen) {
    const mw = minimapWalls.width;
    const mh = minimapWalls.height;
    if (w < mw * 2.5) return; // en pantallas muy estrechas no cabe
    const ox = w - mw - 12;
    const oy = h - mh - 12;
    const s = MINI / map.tile;
    ctx.save();
    // Quien lleva la bomba no ve el minimapa: tiene que buscar a los demás por el mapa.
    if (minimapHidden()) {
      const bh = 46;
      if (playerUnder(onScreen, ox, oy + mh - bh, ox + mw, oy + mh)) ctx.globalAlpha = 0.3;
      drawMinimapHidden(ox, oy + mh - bh, mw, bh);
      ctx.restore();
      return;
    }
    if (playerUnder(onScreen, ox, oy, ox + mw, oy + mh)) ctx.globalAlpha = 0.3;
    ctx.drawImage(minimapWalls, ox, oy);
    if (zone) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.beginPath();
      ctx.rect(0, 0, mw, mh);
      ctx.clip();
      drawMinimapZone(mw, mh);
      ctx.restore();
    }
    // Con la lupa, el borde se vuelve amarillo y más grueso para que se note que está activa.
    const lens = lensActive();
    ctx.strokeStyle = lens ? LENS_COLOR : '#f1f3f5';
    ctx.lineWidth = lens ? 3 : 1;
    ctx.strokeRect(ox - 0.5, oy - 0.5, mw + 1, mh + 1);
    for (const p of players.values()) {
      if (!p.alive) continue;
      if (p.id !== myId && p.fx.includes('f') && !isSpectator()) continue;   // en la niebla tampoco sale en el minimapa
      const size = p.id === myId ? 8 : 5;
      const px = ox + p.drawX * s;
      const py = oy + p.drawY * s;
      shapePath(ctx, p.shape, px, py, size / 2);
      ctx.fillStyle = p.color || COLORS[p.index % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = p.id === myId ? YOU : '#f1f3f5';   // tú, con el borde amarillo de la marca «tú»
      ctx.lineWidth = p.id === myId ? 2 : 1;
      ctx.stroke();
      if (bombOf(p.id) !== null) {  // la bomba se marca con un anillo
        ctx.strokeStyle = DANGER;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // La lupa devuelve el minimapa a quien lleva la bomba mientras dura.
  const minimapHidden = () => bombOf(myId) !== null && !lensActive();

  // ---------- Mecha de la bomba ----------
  // Estado de la mecha para dibujar: fracción que queda, si estamos en los últimos segundos y,
  // con animación, en qué fase del parpadeo. Con prefers-reduced-motion no hay parpadeo: la
  // mecha acortada, roja y con la chispa grande ya es el aviso (no depende solo del color).
  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  // La bomba que lleva el jugador `id` (o null si no lleva ninguna). Nadie lleva dos.
  function bombOf(id) {
    for (let i = 0; i < bombs.length; i++) if (bombs[i].holder === id) return bombs[i];
    return null;
  }

  function bombFuse(now, bomb) {
    if (!bomb || bomb.holder === null || !map.bombSeconds) return null;
    const left = Math.max(0, (bomb.left || 0) - (now - bombStamp) / 1000);
    return {
      frac: clamp(left / map.bombSeconds, 0, 1),
      urgent: left <= FUSE_URGENT_SECONDS,
      on: reducedMotion.matches || Math.floor(now / 125) % 2 === 0,
    };
  }

  // ---------- Flecha al portador de la bomba ----------
  // Cuando quien lleva una bomba está fuera de la pantalla, una flecha roja con una bomba en el
  // borde lo señala. Es distinta de las de la lupa (que son del color de cada jugador con borde
  // amarillo): tiene insignia redonda con la bomba y una etiqueta «Bomba: nombre». No se dibuja
  // si la llevas tú (ya está el cartel «¡Tienes la bomba!»), y el servidor ya publica el portador
  // en cada estado, así que no revela nada que el juego oculte (el minimapa del portador sigue oculto).
  // Con dos bombas hay una flecha por cada portador que no se vea (la etiqueta lleva su nombre).

  function drawHolderArrows(w, h, camX, camY, now) {
    for (let i = 0; i < bombs.length; i++) drawHolderArrow(w, h, camX, camY, bombs[i], bombFuse(now, bombs[i]));
  }

  function drawHolderArrow(w, h, camX, camY, bomb, fuse) {
    if (bomb.holder === null || bomb.holder === myId) return;
    const p = players.get(bomb.holder);
    if (!p || !p.alive) return;
    const sx = p.drawX - camX;
    const sy = p.drawY - camY;
    if (sx > 0 && sx < w && sy > 0 && sy < h) return;   // ya se ve
    const pad = 52;
    const cx = w / 2;
    const cy = h / 2;
    const dx = sx - cx;
    const dy = sy - cy;
    const k = Math.min((w / 2 - pad) / Math.abs(dx || 1e-6), (h / 2 - pad) / Math.abs(dy || 1e-6));
    let ax = cx + dx * k;
    let ay = cy + dy * k;
    const angle = Math.atan2(dy, dx);
    // Que no tape el minimapa (abajo a la derecha): se desplaza por el borde hasta quedar fuera.
    if (minimapWalls && w >= minimapWalls.width * 2.5) {
      const mx = w - minimapWalls.width - 12 - 40;
      const my = h - minimapWalls.height - 12 - 40;
      if (ax > mx && ay > my) {
        if (Math.abs(dx) > Math.abs(dy) * (w / h)) ay = my; else ax = mx;
      }
    }
    // Puntero triangular hacia el portador, y detrás la insignia con la bomba.
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(18, -13);
    ctx.lineTo(18, 13);
    ctx.closePath();
    ctx.fillStyle = DANGER;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#f1f3f5';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(ax, ay, 19, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13, 16, 26, 0.92)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = DANGER;
    ctx.stroke();
    drawIcon(ctx, 'bomb', ax - 1, ay + 2, 11, bomb.type || 'standard', fuse);
    // Etiqueta hacia dentro de la pantalla.
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = t('bomb_arrow_label', { name: p.name });
    const tw = ctx.measureText(text).width + 14;
    const lx = clamp(ax - Math.cos(angle) * (tw / 2 + 30), tw / 2 + 4, w - tw / 2 - 4);
    const ly = clamp(ay - Math.sin(angle) * 32, 14, h - 14);
    ctx.fillStyle = 'rgba(13, 16, 26, 0.92)';
    ctx.fillRect(lx - tw / 2, ly - 11, tw, 22);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = DANGER;
    ctx.strokeRect(lx - tw / 2, ly - 11, tw, 22);
    ctx.fillStyle = '#f1f3f5';
    ctx.fillText(text, lx, ly);
  }

  // ---------- Lupa ----------

  const LENS_COLOR = '#ffd43b';

  function lensActive() {
    const me = players.get(myId);
    return Boolean(me && me.alive && (me.fx || '').includes('l'));
  }

  // Flechas en el borde de la pantalla hacia cada jugador vivo que no se ve, con su apodo
  // para no depender solo del color. A los portadores de las bombas los señala su propia flecha.
  function drawLensArrows(w, h, camX, camY) {
    const pad = 34;
    for (const p of players.values()) {
      if (!p.alive || p.id === myId) continue;
      if (p.fx.includes('f')) continue;      // en la niebla, ni con la lupa
      if (bombOf(p.id) !== null) continue;   // a los portadores ya los señala su propia flecha (con bomba y nombre)
      const sx = p.drawX - camX;
      const sy = p.drawY - camY;
      if (sx > 0 && sx < w && sy > 0 && sy < h) continue; // ya se ve en la pantalla
      const cx = w / 2;
      const cy = h / 2;
      const dx = sx - cx;
      const dy = sy - cy;
      // Punto del borde (con margen) en la dirección del jugador.
      const k = Math.min((w / 2 - pad) / Math.abs(dx || 1e-6), (h / 2 - pad) / Math.abs(dy || 1e-6));
      const ax = cx + dx * k;
      const ay = cy + dy * k;
      const angle = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-10, -13);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 13);
      ctx.closePath();
      ctx.fillStyle = p.color || COLORS[p.index % 8];
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = DARK;
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = LENS_COLOR;
      ctx.stroke();
      ctx.restore();
      // Apodo hacia dentro de la pantalla, con fondo oscuro para que se lea sobre cualquier suelo.
      const lx = ax - Math.cos(angle) * 34;
      const ly = ay - Math.sin(angle) * 26;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = p.name;
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(13, 16, 26, 0.85)';
      ctx.fillRect(lx - tw / 2, ly - 10, tw, 20);
      ctx.fillStyle = '#f1f3f5';
      ctx.fillText(label, lx, ly);
    }
  }

  // Recuadro en el sitio del minimapa que explica por qué no está: bomba y dos líneas de texto.
  function drawMinimapHidden(x, y, w, h) {
    ctx.fillStyle = 'rgba(13, 16, 26, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = DANGER;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    const mine = bombOf(myId);
    drawIcon(ctx, 'bomb', x + 20, y + h / 2 + 2, 11, (mine && mine.type) || 'standard', bombFuse(performance.now(), mine));
    ctx.fillStyle = '#f1f3f5';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(t('minimap_hidden'), x + 40, y + h / 2 - 8);
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText(t('minimap_hidden_why'), x + 40, y + h / 2 + 10);
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  // Teclas elegidas por el jugador: { up, down, left, right, sprint } con códigos de tecla (KeyW, Space...).
  function setKeys(keys) {
    const k = { ...DEFAULT_KEYS, ...keys };
    KEYS = buildKeyMap(k);
    sprintCode = k.sprint;
    jumpCode = k.jump;
    if (running) releaseKeys();   // por si había una tecla pulsada con el asignador anterior
  }

  // Paleta elegida: cambia el color de peligro, el rótulo de los apodos y el dorsal de los jugadores; las imágenes precreadas se rehacen.
  function setPalette(name) {
    DANGER = PALETTE_DANGER[name] || PALETTE_DANGER.normal;
    palette = PALETTE_DANGER[name] ? name : 'normal';
    resetSprites();
  }

  // «Reducir efectos» de los ajustes: sin partículas ni temblor (el anillo de la explosión se mantiene).
  function setReduceEffects(on) {
    reduceFx = on === true;
    if (reduceFx) { part.n = 0; shake.x = 0; shake.y = 0; }
  }

  return { start, stop, setFocus, snapPlayers, onState, setKeys, setPalette, setReduceEffects, DEFAULT_KEYS, onEvent, isSpectator, iconURL, COLORS, SHAPES, SYMBOLS, playerMarks };
})();
