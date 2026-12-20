'use strict';
// Parte visual de la partida: dibuja el mapa en el canvas y lee el teclado.
// No decide nada: solo muestra lo que manda el servidor y le envía las teclas pulsadas.

const Game = (() => {
  // Cada jugador conserva una silueta y un color propios.
  const COLORS = ['#ff6b6b', '#4dabf7', '#69db7c', '#f783ac', '#da77f2', '#ff922b', '#38d9a9', '#f1f3f5'];
  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'pentagon'];
  const SYMBOLS = ['●', '■', '▲', '◆', '★', '⬢', '✚', '⬟'];
  // Efectos activos que envía el servidor para cada jugador: t = trampa, g = chicle, b = acelerador, l = lupa, m = imán,
  // i = hielo, h = escudo (el esprint, s, no tiene icono).
  const EFFECTS = { t: 'trap', g: 'gum', b: 'boost', l: 'lens', m: 'magnet', i: 'ice', h: 'shield' };
  const THEMES = {
    forest: { floor: '#315b43', detail: '#a4e584', shade: '#204735', obstacle: '#174d3d' },
    desert: { floor: '#d6ad68', detail: '#f6dfa2', shade: '#bd8750', obstacle: '#8c573a' },
    ruins: { floor: '#39385d', detail: '#b5c8ff', shade: '#292849', obstacle: '#373552' },
    beach: { floor: '#f0ce84', detail: '#ffe5a7', shade: '#d1a96a', obstacle: '#986443' },
    jungle: { floor: '#315b43', detail: '#91b75c', shade: '#214735', obstacle: '#23543e' },
  };
  const BEACH_SHORE_COL = 26;
  const MAP_PIXEL_SCALE = 0.5;
  const DARK = '#0d101a';
  const DANGER = '#ff6b6b';
  const KEYS = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  };

  let canvas, ctx, map, mapCanvas, mapCtx, gadgets, players, myId, sendInput, minimapWalls;
  let holderId = null;
  let bombType = 'standard';
  let coins = new Map();
  let running = false;
  let lastTime = 0;
  let blasts = [];                  // explosiones que se están dibujando
  let pulled = [];                  // monedas que el imán está atrayendo (solo animación)
  let overlays = [];                // paneles de la interfaz que flotan sobre el mapa
  const spectator = { x: 0, y: 0 }; // cámara libre cuando estás eliminado
  const input = { up: false, down: false, left: false, right: false };

  function start(data, id, onInput) {
    canvas = document.getElementById('canvas');
    ctx = canvas.getContext('2d');
    mapCanvas = document.createElement('canvas');
    mapCtx = mapCanvas.getContext('2d');
    map = data;
    myId = id;
    sendInput = onInput;
    holderId = null;
    bombType = 'standard';
    blasts = [];
    pulled = [];
    gadgets = new Map(data.gadgets.map((g) => [g.id, g]));
    coins = new Map((data.coins || []).map((coin) => [coin.id, coin]));
    players = new Map(data.players.map((p) => [p.id, { ...p, drawX: p.x, drawY: p.y }]));
    minimapWalls = buildMinimap();
    buildMapTexture();
    overlays = [...document.querySelectorAll(OVERLAYS)];
    Object.keys(input).forEach((k) => { input[k] = false; });
    if (!running) {
      running = true;
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      window.addEventListener('blur', releaseKeys);
      lastTime = performance.now();
      requestAnimationFrame(frame);
    }
  }

  function stop() {
    running = false;
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    window.removeEventListener('blur', releaseKeys);
  }

  // Nuevas posiciones y estado de la bomba enviados por el servidor.
  function onState(state) {
    holderId = state.bomb.holder;
    bombType = state.bomb.type || 'standard';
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
    } else if (event.type === 'teleport') {
      const p = players.get(event.by);
      if (p) Object.assign(p, { x: event.to.x, y: event.to.y, drawX: event.to.x, drawY: event.to.y });
    } else if (event.type === 'explosion') {
      blasts.push({ x: event.x, y: event.y, radius: event.radius || 90, effectType: event.effectType, start: performance.now() });
      if (event.id === myId) Object.assign(spectator, { x: event.x, y: event.y });
    } else if (event.type === 'coin') {
      coins.delete(event.id);
      if (event.magnet) pulled.push({ x: event.x, y: event.y, by: event.by, start: performance.now() });
    } else if (event.type === 'coin_spawn') {
      coins.set(event.coin.id, event.coin);
    }
  }

  const isSpectator = () => {
    const me = players.get(myId);
    return !me || !me.alive;
  };

  // ---------- Teclado ----------

  function onKey(e) {
    // Espacio = esprint: se envía una sola petición por pulsación (mantenerla no la repite).
    if (e.code === 'Space') {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat && !isSpectator()) sendInput({ ...input, sprint: true });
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
      spectator.x += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 500 * dt;
      spectator.y += ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * 500 * dt;
      spectator.x = clamp(spectator.x, 0, map.cols * map.tile);
      spectator.y = clamp(spectator.y, 0, map.rows * map.tile);
    }
    draw(now);
    requestAnimationFrame(frame);
  }

  function draw(now) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mapW = map.cols * map.tile;
    const mapH = map.rows * map.tile;
    const me = players.get(myId);
    const focus = isSpectator() ? spectator : { x: me.drawX, y: me.drawY };
    // La cámara sigue al jugador (o al espectador) sin salirse del mapa.
    const camX = mapW <= w ? (mapW - w) / 2 : clamp(focus.x - w / 2, 0, mapW - w);
    const camY = mapH <= h ? (mapH - h) / 2 : clamp(focus.y - h / 2, 0, mapH - h);

    ctx.fillStyle = DARK;
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    const viewW = Math.min(w, mapW);
    const viewH = Math.min(h, mapH);
    ctx.drawImage(mapCanvas,
      Math.max(0, camX) * MAP_PIXEL_SCALE,
      Math.max(0, camY) * MAP_PIXEL_SCALE,
      viewW * MAP_PIXEL_SCALE,
      viewH * MAP_PIXEL_SCALE,
      Math.max(0, (w - mapW) / 2),
      Math.max(0, (h - mapH) / 2),
      viewW,
      viewH);
    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    for (const coin of coins.values()) drawCoin(ctx, coin.x, coin.y, map.tile * 0.22);
    // Monedas atraídas por un imán: vuelan hacia el jugador y se encogen en un cuarto de segundo.
    pulled = pulled.filter((c) => now - c.start < 250 && players.has(c.by));
    for (const c of pulled) {
      const k = (now - c.start) / 250;
      const p = players.get(c.by);
      drawCoin(ctx, c.x + (p.drawX - c.x) * k, c.y + (p.drawY - c.y) * k, map.tile * 0.22 * (1 - k * 0.6));
    }

    // Gadgets: cada uno dibujado como lo que es, sobre una sombra para que destaque del suelo.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const g of gadgets.values()) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(g.x + 2, g.y + 4, map.gadgetRadius * (g.type === 'trap' ? 1.6 : 1.15), map.gadgetRadius * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      drawIcon(ctx, g.type, g.x, g.y, map.gadgetRadius * (g.type === 'trap' ? 1.3 : 1.2));
    }

    for (const p of players.values()) {
      if (!p.alive) continue;
      const hasBomb = p.id === holderId;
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
      shapePath(ctx, p.shape, p.drawX, p.drawY, map.radius);
      ctx.fillStyle = p.color || COLORS[p.index % COLORS.length];
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = DARK;
      ctx.stroke();
      shapePath(ctx, p.shape, p.drawX, p.drawY, map.radius);
      ctx.lineWidth = p.id === myId ? 2.5 : 1.5;
      ctx.strokeStyle = '#f1f3f5';
      ctx.stroke();
      if (hasBomb) drawIcon(ctx, 'bomb', p.drawX + map.radius + 16, p.drawY + 2, 12, bombType);

      // Apodo encima y efectos activos debajo, con el mismo dibujo que el gadget.
      ctx.font = 'bold 14px system-ui, sans-serif';
      label(p.name, p.drawX, p.drawY - map.radius - 14, '#ffffff');
      const fx = [...p.fx].map((letter) => EFFECTS[letter]).filter(Boolean);
      fx.forEach((type, i) => drawIcon(ctx, type, p.drawX + (i - (fx.length - 1) / 2) * 20, p.drawY + map.radius + 13, 8));
    }

    // Explosiones: un anillo que crece durante medio segundo.
    blasts = blasts.filter((b) => now - b.start < 600);
    for (const b of blasts) {
      const progress = (now - b.start) / 600;
      ctx.strokeStyle = b.effectType === 'frozen' ? '#64e7ff' : (b.effectType === 'explosive' ? '#ff713c' : '#ffd43b');
      ctx.lineWidth = 8 * (1 - progress) + 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, Math.max(20, b.radius) * progress, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    if (lensActive()) drawLensArrows(w, h, camX, camY);

    // Dónde cae cada jugador vivo en la pantalla, para aclarar los paneles que lo tapan.
    const onScreen = [...players.values()].filter((p) => p.alive)
      .map((p) => ({ x: p.drawX - camX, y: p.drawY - camY }));
    drawMinimap(w, h, onScreen);
    fadeOverlays(onScreen);
  }

  // ---------- Interfaz transparente ----------
  // Si un jugador pasa por debajo de un panel (marcador, cartel, esprint, leyenda, avisos o
  // minimapa), el panel se vuelve casi transparente para que se vea quién hay debajo.

  const OVERLAYS = '#screen-game .banner, #screen-game .hud, #screen-game .toast, #screen-game .sprint, #screen-game .hint';

  // ¿Algún jugador toca el rectángulo (en coordenadas del canvas)? El margen cubre el apodo y los efectos.
  function playerUnder(points, left, top, right, bottom) {
    const m = map.radius + 18;
    return points.some((pt) => pt.x + m > left && pt.x - m < right && pt.y + m > top && pt.y - m < bottom);
  }

  function fadeOverlays(points) {
    const base = canvas.getBoundingClientRect();
    for (const el of overlays) {
      if (el.hidden) { el.classList.remove('see-through'); continue; }
      const r = el.getBoundingClientRect();
      el.classList.toggle('see-through',
        playerUnder(points, r.left - base.left, r.top - base.top, r.right - base.left, r.bottom - base.top));
    }
  }

  function noise(x, y, salt = 0) {
    const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function buildMapTexture() {
    const mapW = map.cols * map.tile;
    const mapH = map.rows * map.tile;
    mapCanvas.width = Math.max(1, Math.ceil(mapW * MAP_PIXEL_SCALE));
    mapCanvas.height = Math.max(1, Math.ceil(mapH * MAP_PIXEL_SCALE));
    mapCtx.imageSmoothingEnabled = false;
    mapCtx.setTransform(MAP_PIXEL_SCALE, 0, 0, MAP_PIXEL_SCALE, 0, 0);
    const colors = THEMES[map.theme] || THEMES.forest;
    mapCtx.fillStyle = colors.floor;
    mapCtx.fillRect(0, 0, mapW, mapH);
    drawAtmosphere(mapCtx, map.theme, mapW, mapH, map.tile);
    drawFloor(mapCtx, map.theme, 0, 0, mapW, mapH, mapW, mapH, map.tile);

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (map.walls[y][x] !== '1') continue;
        if (map.theme === 'beach' && x >= BEACH_SHORE_COL) continue;
        drawObstacle(mapCtx, map.theme, x * map.tile, y * map.tile, map.tile, x, y);
      }
    }
    drawLandmark(mapCtx, map.theme, map.landmark);
    drawPonds(mapCtx, map.ponds || [], map.theme);
  }

  function drawAtmosphere(c, theme, mapW, mapH, tile) {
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

  function drawFloor(c, theme, camX, camY, w, h, mapW, mapH, tile) {
    const x0 = Math.max(0, Math.floor(camX / tile));
    const x1 = Math.min(Math.ceil(mapW / tile), Math.floor((camX + w) / tile) + 1);
    const y0 = Math.max(0, Math.floor(camY / tile));
    const y1 = Math.min(Math.ceil(mapH / tile), Math.floor((camY + h) / tile) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const n = noise(x, y, 3);
      const px = x * tile + 5 + noise(x, y, 4) * (tile - 14);
      const py = y * tile + 5 + noise(x, y, 5) * (tile - 14);
      if (theme === 'beach' && x >= BEACH_SHORE_COL) {
        const ocean = c.createLinearGradient(x * tile, y * tile, (x + 1) * tile, (y + 1) * tile);
        ocean.addColorStop(0, '#2584b2'); ocean.addColorStop(1, '#17658f');
        c.fillStyle = ocean; c.fillRect(x * tile, y * tile, tile, tile);
        c.strokeStyle = n > 0.5 ? 'rgba(155, 229, 233, 0.62)' : 'rgba(81, 174, 202, 0.72)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(x * tile + 5, y * tile + 11 + n * 12); c.quadraticCurveTo(x * tile + 18, y * tile + 6 + n * 12, x * tile + 34, y * tile + 11 + n * 12); c.stroke();
        if (x === BEACH_SHORE_COL) { c.strokeStyle = 'rgba(237, 250, 229, 0.92)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x * tile + 3, y * tile); c.quadraticCurveTo(x * tile - 3, y * tile + 16, x * tile + 4, y * tile + 30); c.stroke(); }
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
  }

  function drawObstacle(c, theme, x, y, size, gx, gy) {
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

  // Trampa de oso abierta vista desde arriba: dos mandíbulas con dientes, placa en el centro
  // y los muelles a los lados, que es lo que la distingue a simple vista.
  function drawTrap(c, x, y, s) {
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const side of [-1, 1]) {                 // muelles en zigzag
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
    for (const [a0, a1] of [[Math.PI + 0.45, Math.PI * 2 - 0.45], [0.45, Math.PI - 0.45]]) {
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
    for (const side of [-1, 1]) {                 // bisagras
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
    const blobs = [[-0.3, 0.15, 0.55], [0.28, 0.25, 0.5], [0, -0.15, 0.58], [-0.05, 0.42, 0.42]];
    c.fillStyle = '#a61e4d';                      // contorno: los mismos círculos un poco más grandes
    for (const [dx, dy, r] of blobs) { circle(c, x + dx * s, y + dy * s, r * s + s * 0.12); c.fill(); }
    c.fillStyle = '#f783ac';
    for (const [dx, dy, r] of blobs) { circle(c, x + dx * s, y + dy * s, r * s); c.fill(); }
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
    const bolt = [[0.18, -1], [-0.55, 0.12], [-0.05, 0.12], [-0.2, 1], [0.55, -0.16], [0.05, -0.16]];
    c.beginPath();
    bolt.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](x + px * k, y + py * k));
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
      for (const sign of [-1, 1]) {               // puntas en V al final de cada eje
        const ex = x + sign * dx;
        const ey = y + sign * dy;
        for (const turn of [-0.7, 0.7]) {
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
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + side * r, top);
      c.lineTo(x + side * r, top + s * 0.3);
      c.stroke();
    }
  }

  // Bomba clásica: esfera negra con borde claro, boquilla, mecha y chispa.
  function drawBombIcon(c, x, y, s, variant = 'standard') {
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
    c.strokeStyle = '#f1f3f5';
    c.lineWidth = s * 0.12;
    c.stroke();
    c.fillStyle = 'rgba(255, 255, 255, 0.35)';    // brillo
    c.beginPath();
    c.ellipse(bx - s * 0.28, by - s * 0.3, s * 0.2, s * 0.12, -0.7, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e9d8a6';                    // mecha
    c.lineWidth = s * 0.12;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bx + s * 0.68, by - s * 0.68);
    c.quadraticCurveTo(bx + s * 0.75, by - s * 1.1, bx + s * 1.0, by - s * 1.05);
    c.stroke();
    c.lineCap = 'butt';
    const sx = bx + s * 1.05;                     // chispa en forma de estrella
    const sy = by - s * 1.08;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 ? s * 0.14 : s * 0.38;
      c[i ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = '#ff922b';
    c.fill();
    circle(c, sx, sy, s * 0.13);
    c.fillStyle = '#fff3bf';
    c.fill();
  }

  const ICONS = { trap: drawTrap, gum: drawGum, boost: drawBoost, lens: drawLens, magnet: drawMagnet, ice: drawIce, shield: drawShield, clock: drawClock, bomb: drawBombIcon };

  function drawIcon(c, type, x, y, s, variant) {
    c.save();
    ICONS[type](c, x, y, s, variant);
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

  const MINI = 4; // píxeles por casilla

  function buildMinimap() {
    const off = document.createElement('canvas');
    off.width = map.cols * MINI;
    off.height = map.rows * MINI;
    const c = off.getContext('2d');
    const colors = THEMES[map.theme] || THEMES.forest;
    c.fillStyle = colors.floor;
    c.fillRect(0, 0, off.width, off.height);
    if (map.theme === 'beach') { c.fillStyle = '#247caa'; c.fillRect(BEACH_SHORE_COL * MINI, 0, off.width - BEACH_SHORE_COL * MINI, off.height); }
    c.fillStyle = colors.obstacle;
    map.walls.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '1' && !(map.theme === 'beach' && x >= BEACH_SHORE_COL)) c.fillRect(x * MINI, y * MINI, MINI, MINI);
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
    // Con la lupa, el borde se vuelve amarillo y más grueso para que se note que está activa.
    const lens = lensActive();
    ctx.strokeStyle = lens ? LENS_COLOR : '#f1f3f5';
    ctx.lineWidth = lens ? 3 : 1;
    ctx.strokeRect(ox - 0.5, oy - 0.5, mw + 1, mh + 1);
    for (const p of players.values()) {
      if (!p.alive) continue;
      const size = p.id === myId ? 7 : 5;
      const px = ox + p.drawX * s;
      const py = oy + p.drawY * s;
      shapePath(ctx, p.shape, px, py, size / 2);
      ctx.fillStyle = p.color || COLORS[p.index % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = '#f1f3f5';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (p.id === holderId) {  // la bomba se marca con un anillo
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
  const minimapHidden = () => holderId !== null && holderId === myId && !lensActive();

  // ---------- Lupa ----------

  const LENS_COLOR = '#ffd43b';

  function lensActive() {
    const me = players.get(myId);
    return Boolean(me && me.alive && (me.fx || '').includes('l'));
  }

  // Flechas en el borde de la pantalla hacia cada jugador vivo que no se ve, con su apodo
  // (y la bomba si la lleva), para no depender solo del color.
  function drawLensArrows(w, h, camX, camY) {
    const pad = 34;
    for (const p of players.values()) {
      if (!p.alive || p.id === myId) continue;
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
      if (p.id === holderId) drawIcon(ctx, 'bomb', lx + tw / 2 + 12, ly, 8, bombType);
    }
  }

  // Recuadro en el sitio del minimapa que explica por qué no está: bomba y dos líneas de texto.
  function drawMinimapHidden(x, y, w, h) {
    ctx.fillStyle = 'rgba(13, 16, 26, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = DANGER;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    drawIcon(ctx, 'bomb', x + 20, y + h / 2 + 2, 11, bombType);
    ctx.fillStyle = '#f1f3f5';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(t('minimap_hidden'), x + 40, y + h / 2 - 8);
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText(t('minimap_hidden_why'), x + 40, y + h / 2 + 10);
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  return { start, stop, onState, onEvent, isSpectator, iconURL, COLORS, SHAPES, SYMBOLS };
})();
