'use strict';
// Prueba automática. Tiene cinco partes:
//   A) Reglas del juego, sin red: velocidades, gadgets, pasar la bomba, explosión y ganador.
//   B) Partida completa por red con 3 jugadores simulados (con la bomba acelerada para no esperar).
//   C) Series al mejor de 3 y de 5: formato elegido en la sala, rondas, ganador de la serie y vuelta a la sala.
//   D) Bots: añadirlos y quitarlos en la sala, jugar contra uno y cerrar la sala cuando no quedan personas.
//   E) Tamaño del mapa: el máster lo elige en la sala (solo él, solo esperando), se conserva al volver y llega en game_start.
//   G) Salas abiertas y partida rápida: lista pública (solo salas en espera, públicas y con hueco, sin datos sensibles) y ping.
//   F) Reconexión (token de sesión, periodo de gracia, sin suplantar) y modo espectador, con varios sockets.
//   H) Zona segura que se encoge (Pasa la bomba): cuándo empieza, pasos, recolocar a quien queda fuera y avisos por red.
//   I) Dos bombas a la vez (6 a 8 jugadores): reparto, pases, explosiones independientes, fin de partida y bots.
// (La parte A incluye también la IA de los bots: perseguir, huir, recoger monedas y partidas enteras de bots.)
// Uso: npm test

const assert = require('assert');
const { io: connect } = require('socket.io-client');
const CONFIG = require('../server/config');
const game = require('../server/game');
const { start, io } = require('../server/index');

const PORT = 3999;
const URL = `http://localhost:${PORT}`;
const ok = (text) => console.log(`  ✓ ${text}`);
const near = (value, expected, margin, what) =>
  assert.ok(Math.abs(value - expected) <= margin, `${what}: se esperaba ${expected} y salió ${value.toFixed(1)}`);

// ---------- A) Reglas del juego ----------

// Partida en un mapa vacío (solo el borde), sin gadgets y sin bomba, para medir con precisión.
function arena(names) {
  const g = game.createGame(names.map((name, index) => ({ id: name, name, index })));
  g.walls = g.walls.map((row, y) => row.map((_, x) => x === 0 || y === 0 || x === g.cols - 1 || y === g.rows - 1));
  g.gadgets.clear();
  g.bombs = [{ holderId: null, left: 0, pause: 999 }];
  names.forEach((name, i) => Object.assign(g.players.get(name), { x: 100, y: 100 + i * 200 }));
  return g;
}

function run(g, seconds) {
  const out = { events: [], winnerId: null };
  for (let i = 0; i < Math.round(seconds * 20); i++) {
    const r = game.step(g, 0.05);
    out.events.push(...r.events);
    if (r.winnerId !== null) out.winnerId = r.winnerId;
  }
  return out;
}

// Distancia que recorre un jugador en un segundo tras pisar (o no) un gadget.
function distanceInOneSecond(gadgetType, withBomb) {
  const g = arena(['A', 'B']);
  const a = g.players.get('A');
  if (gadgetType) {
    g.gadgets.set(999, { id: 999, type: gadgetType, x: a.x, y: a.y });
    const { events } = run(g, 0.05);
    assert.strictEqual(events[0].kind, gadgetType);
    assert.ok(g.gadgets.has(events[0].added.id), 'el gadget usado debe reaparecer en otro sitio');
    g.gadgets.clear();
  }
  if (withBomb) g.bombs = [{ holderId: 'A', left: 99, pause: 0 }];
  a.input.right = true;
  const from = a.x;
  run(g, 1);
  return a.x - from;
}

function testRules() {
  near(distanceInOneSecond(null), game.SPEED, 3, 'velocidad normal');
  near(distanceInOneSecond(null, true), game.SPEED * CONFIG.BOMB_SPEED, 3, 'velocidad con bomba');
  near(distanceInOneSecond('boost'), game.SPEED * CONFIG.BOOST_FACTOR, 3, 'velocidad con acelerador');
  near(distanceInOneSecond('gum'), game.SPEED * CONFIG.GUM_FACTOR, 3, 'velocidad con chicle');
  ok(`velocidades: normal, con bomba (x${CONFIG.BOMB_SPEED}), acelerador (x${CONFIG.BOOST_FACTOR}) y chicle (x${CONFIG.GUM_FACTOR})`);

  // Trampa de oso: inmóvil durante TRAP_SECONDS y después vuelve a moverse.
  let g = arena(['A', 'B']);
  const a = g.players.get('A');
  g.gadgets.set(999, { id: 999, type: 'trap', x: a.x, y: a.y });
  a.input.right = true;
  run(g, 0.05);
  g.gadgets.clear();
  const trappedAt = a.x;
  run(g, CONFIG.TRAP_SECONDS - 0.15);
  near(a.x, trappedAt, 0.01, 'posición dentro de la trampa');
  run(g, 0.5);
  assert.ok(a.x > trappedAt + 20, 'después de la trampa debe volver a moverse');
  ok(`trampa de oso: ${CONFIG.TRAP_SECONDS} s sin moverse`);

  // Lupa: solo en Pasa la bomba; da el efecto «l» durante LENS_SECONDS y reaparece en otro sitio.
  // La cantidad de cada gadget depende de las casillas libres del mapa: se compara con lo que da la fórmula para ese mapa.
  const counts = (mode) => {
    const gm = game.createGame([{ id: 'A', name: 'A', index: 0 }], 'forest', mode);
    const found = {};
    for (const x of gm.gadgets.values()) found[x.type] = (found[x.type] || 0) + 1;
    return { gm, found, expected: (per100) => game.itemCount(per100, gm.reachable.length, gm.theme) };
  };
  const types = (mode) => [...game.createGame([{ id: 'A', name: 'A', index: 0 }], 'forest', mode).gadgets.values()].map((x) => x.type);
  let c = counts('bomb');
  assert.strictEqual(c.found.lens, Math.max(CONFIG.LENS_MAGNET_MIN, c.expected(CONFIG.LENS_GADGETS)));
  assert.strictEqual(types('coinRush').filter((x) => x === 'lens').length, 0);
  g = arena(['A', 'B']);
  const seer = g.players.get('A');
  g.gadgets.set(999, { id: 999, type: 'lens', x: seer.x, y: seer.y });
  let lensEvents = run(g, 0.05).events;
  assert.ok(lensEvents.some((e) => e.type === 'gadget' && e.kind === 'lens' && e.added.type === 'lens'));
  g.gadgets.clear();
  assert.ok(game.effectsOf(g, seer).includes('l'), 'con la lupa recién cogida, efecto «l»');
  run(g, CONFIG.LENS_SECONDS + 0.1);
  assert.ok(!game.effectsOf(g, seer).includes('l'), 'la lupa se acaba a los LENS_SECONDS');
  ok(`lupa: solo en Pasa la bomba, ${CONFIG.LENS_GADGETS} por cada 100 casillas libres y ${CONFIG.LENS_SECONDS} s de efecto`);

  // Hielo: en los dos modos; patinas (sigues deslizándote al soltar las teclas) durante ICE_SECONDS y luego vuelves a frenar al instante.
  for (const mode of ['bomb', 'coinRush']) {
    c = counts(mode);
    assert.strictEqual(c.found.ice, c.expected(CONFIG.ICE_GADGETS));
  }
  g = arena(['A', 'B']);
  const skater = g.players.get('A');
  g.gadgets.set(999, { id: 999, type: 'ice', x: skater.x, y: skater.y });
  assert.ok(run(g, 0.05).events.some((e) => e.type === 'gadget' && e.kind === 'ice' && e.added.type === 'ice'));
  g.gadgets.clear();
  assert.ok(game.effectsOf(g, skater).includes('i'), 'con el hielo recién cogido, efecto «i»');
  skater.input.right = true;
  run(g, 0.5);
  assert.ok(skater.x - 100 < game.SPEED * 0.5 * 0.9, 'en el hielo se arranca más despacio que sin él');
  skater.input.right = false;
  const releasedAt = skater.x;
  run(g, 0.5);
  assert.ok(skater.x > releasedAt + 15, 'al soltar las teclas en el hielo se sigue deslizando');
  run(g, CONFIG.ICE_SECONDS);
  assert.ok(!game.effectsOf(g, skater).includes('i'), 'el hielo se acaba a los ICE_SECONDS');
  const stoppedAt = skater.x;
  run(g, 0.5);
  near(skater.x, stoppedAt, 0.01, 'sin hielo y sin teclas el jugador no se mueve');
  ok(`hielo: en los dos modos, ${CONFIG.ICE_GADGETS} por cada 100 casillas libres, ${CONFIG.ICE_SECONDS} s patinando con inercia`);

  // Escudo: solo en Pasa la bomba; durante SHIELD_SECONDS nadie le puede pasar la bomba a quien lo lleva (él sí puede pasarla).
  c = counts('bomb');
  assert.strictEqual(c.found.shield, c.expected(CONFIG.SHIELD_GADGETS));
  assert.strictEqual(types('coinRush').filter((x) => x === 'shield').length, 0);
  g = arena(['A', 'B', 'C']);
  Object.assign(g.players.get('A'), { x: 600, y: 600 });
  Object.assign(g.players.get('B'), { x: 625.5, y: 600 });  // casi pegado: toca al portador (< 26) pero queda fuera del alcance del escudo del portador (>= 25)
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  g.gadgets.set(999, { id: 999, type: 'shield', x: 625.5, y: 600 });
  assert.ok(run(g, 0.05).events.some((e) => e.type === 'gadget' && e.kind === 'shield' && e.added.type === 'shield'));
  g.gadgets.clear();
  assert.ok(game.effectsOf(g, g.players.get('B')).includes('h'), 'con el escudo recién cogido, efecto «h»');
  assert.ok(!run(g, CONFIG.SHIELD_SECONDS - 0.3).events.some((e) => e.type === 'pass'), 'con escudo no se puede recibir la bomba');
  assert.strictEqual(g.bombs[0].holderId, 'A');
  assert.ok(run(g, 0.5).events.some((e) => e.type === 'pass' && e.to === 'B'), 'al acabarse el escudo se puede recibir la bomba');
  assert.ok(!game.effectsOf(g, g.players.get('B')).includes('h'), 'el escudo se acaba a los SHIELD_SECONDS');
  g = arena(['A', 'B', 'C']);
  Object.assign(g.players.get('A'), { x: 600, y: 600 });
  Object.assign(g.players.get('B'), { x: 625.5, y: 600 });  // casi pegado: toca al portador (< 26) pero queda fuera del alcance del escudo del portador (>= 25)
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  g.gadgets.set(999, { id: 999, type: 'shield', x: 600, y: 600 });
  assert.ok(run(g, 0.1).events.some((e) => e.type === 'pass' && e.from === 'A'), 'el portador con escudo sí puede pasar la bomba');
  ok(`escudo: solo en Pasa la bomba, ${CONFIG.SHIELD_GADGETS} por cada 100 casillas libres, ${CONFIG.SHIELD_SECONDS} s sin poder recibir la bomba`);

  // Intercambio: solo en Pasa la bomba; cambias de sitio con un jugador vivo al azar que no lleve bomba (ni en un estanque) y ninguno
  // de los dos puede recibir la bomba durante SWAP_IMMUNITY segundos. Sin candidato se gasta sin efecto.
  c = counts('bomb');
  assert.strictEqual(c.found.swap, c.expected(CONFIG.SWAP_GADGETS));
  assert.strictEqual(types('coinRush').filter((x) => x === 'swap').length, 0);
  g = arena(['A', 'B', 'C', 'D']);
  const spot = (name) => [g.players.get(name).x, g.players.get(name).y];
  const [aAt, bAt, cAt, dAt] = ['A', 'B', 'C', 'D'].map(spot);
  g.bombs = [{ holderId: 'C', left: 99, pause: 0, type: 'standard' }];   // C lleva la bomba: nunca es candidato
  g.gadgets.set(999, { id: 999, type: 'swap', x: aAt[0], y: aAt[1] });
  let swapEvent = run(g, 0.05).events.find((e) => e.type === 'gadget' && e.kind === 'swap');
  g.gadgets.clear();
  assert.ok(swapEvent && swapEvent.added.type === 'swap');
  assert.ok(['B', 'D'].includes(swapEvent.with), 'solo cambia con jugadores sin bomba');
  assert.deepStrictEqual(spot('C'), cAt, 'el portador no se mueve');
  const swapPartner = g.players.get(swapEvent.with);
  assert.deepStrictEqual(spot('A'), swapEvent.with === 'B' ? bAt : dAt);
  assert.deepStrictEqual([swapPartner.x, swapPartner.y], aAt, 'el otro jugador acaba donde estaba quien lo pisó');
  assert.deepStrictEqual(swapEvent.a, { x: g.players.get('A').x, y: g.players.get('A').y });
  assert.ok(g.players.get('A').immuneUntil > g.time && swapPartner.immuneUntil > g.time, 'los dos quedan sin poder recibir la bomba');
  // Sin otros candidatos (solo A y el portador): se gasta sin efecto y A se queda donde está.
  g = arena(['A', 'C']);
  g.bombs = [{ holderId: 'C', left: 99, pause: 0, type: 'standard' }];
  g.gadgets.set(999, { id: 999, type: 'swap', x: 100, y: 100 });
  swapEvent = run(g, 0.05).events.find((e) => e.type === 'gadget' && e.kind === 'swap');
  assert.ok(swapEvent && swapEvent.with === null);
  assert.deepStrictEqual([g.players.get('A').x, g.players.get('A').y], [100, 100]);
  // El portador que lo pisa también cambia con un jugador sin bomba, y quien llega a su sitio no recibe la bomba de golpe.
  g = arena(['A', 'B', 'C']);
  Object.assign(g.players.get('C'), { x: 130, y: 100 });   // C pegado a A: al llegar a su sitio quedaría tocando al portador
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  g.gadgets.set(999, { id: 999, type: 'swap', x: 100, y: 100 });
  swapEvent = run(g, 0.05).events.find((e) => e.type === 'gadget' && e.kind === 'swap');
  assert.ok(swapEvent && ['B', 'C'].includes(swapEvent.with));
  assert.ok(!run(g, CONFIG.SWAP_IMMUNITY - 0.3).events.some((e) => e.type === 'pass'), 'tras el intercambio nadie recibe la bomba durante SWAP_IMMUNITY');
  ok(`intercambio: solo en Pasa la bomba, ${CONFIG.SWAP_GADGETS} por cada 100 casillas libres, cambia con un jugador sin bomba y da ${CONFIG.SWAP_IMMUNITY} s sin recibirla`);

  // Niebla: solo en Pasa la bomba; quien la pisa tiene el efecto «f» (los demás no le ven) durante FOG_SECONDS, salvo si lleva una bomba.
  c = counts('bomb');
  assert.strictEqual(c.found.fog, c.expected(CONFIG.FOG_GADGETS));
  assert.strictEqual(types('coinRush').filter((x) => x === 'fog').length, 0);
  g = arena(['A', 'B']);
  g.gadgets.set(999, { id: 999, type: 'fog', x: 100, y: 100 });
  assert.ok(run(g, 0.05).events.some((e) => e.type === 'gadget' && e.kind === 'fog' && e.added.type === 'fog'));
  g.gadgets.clear();
  assert.ok(game.effectsOf(g, g.players.get('A')).includes('f'), 'con la niebla recién cogida, efecto «f»');
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  assert.ok(!game.effectsOf(g, g.players.get('A')).includes('f'), 'con una bomba, la niebla no te esconde');
  g.bombs = [{ holderId: null, left: 0, pause: 999 }];
  run(g, CONFIG.FOG_SECONDS + 0.2);
  assert.ok(!game.effectsOf(g, g.players.get('A')).includes('f'), 'la niebla se acaba a los FOG_SECONDS');
  ok(`niebla: solo en Pasa la bomba, ${CONFIG.FOG_GADGETS} por cada 100 casillas libres, ${CONFIG.FOG_SECONDS} s sin que te vean (salvo con bomba)`);

  // Bomba caliente: mismas reglas y gadgets que Pasa la bomba (con zona), pero cada pase le quita HOT_BOMB_PASS_PENALTY
  // segundos a la bomba, sin dejarla por debajo de HOT_BOMB_MIN_LEFT (ni subirla si ya estaba por debajo).
  assert.ok(game.GAME_MODES.includes('hotBomb'));
  const hotTypes = new Set([...game.createGame([{ id: 'A', name: 'A', index: 0 }], 'forest', 'hotBomb').gadgets.values()].map((x) => x.type));
  for (const type of ['lens', 'shield', 'clock', 'swap', 'fog']) assert.ok(hotTypes.has(type), `Bomba caliente tiene ${type}`);
  assert.ok(!hotTypes.has('magnet') && !hotTypes.has('double'));
  assert.ok(game.createGame([{ id: 'A', name: 'A', index: 0 }], 'forest', 'hotBomb').zone, 'Bomba caliente tiene zona segura');
  const passWith = (mode, left) => {
    const h = arena(['A', 'B']);
    h.mode = mode;
    Object.assign(h.players.get('A'), { x: 600, y: 600 });
    Object.assign(h.players.get('B'), { x: 620, y: 600 });
    h.bombs = [{ holderId: 'A', left, pause: 0, type: 'standard' }];
    const pass = run(h, 0.05).events.find((e) => e.type === 'pass');
    assert.ok(pass, 'se pasa la bomba');
    return { pass, left: h.bombs[0].left };
  };
  let hot = passWith('hotBomb', 20);
  near(hot.left, 20 - 0.05 - CONFIG.HOT_BOMB_PASS_PENALTY, 0.01, 'cada pase quita HOT_BOMB_PASS_PENALTY');
  assert.strictEqual(hot.pass.delta, -CONFIG.HOT_BOMB_PASS_PENALTY, 'el pase dice cuánto ha perdido');
  hot = passWith('hotBomb', CONFIG.HOT_BOMB_MIN_LEFT + 0.5);
  near(hot.left, CONFIG.HOT_BOMB_MIN_LEFT, 0.01, 'nunca por debajo del mínimo');
  hot = passWith('hotBomb', 1.5);
  near(hot.left, 1.45, 0.01, 'si ya estaba por debajo del mínimo, ni sube ni baja');
  hot = passWith('bomb', 20);
  near(hot.left, 19.95, 0.01, 'en Pasa la bomba el pase no cambia el tiempo');
  assert.strictEqual(hot.pass.delta, undefined);
  ok(`Bomba caliente: como Pasa la bomba, pero cada pase quita ${CONFIG.HOT_BOMB_PASS_PENALTY} s (sin bajar de ${CONFIG.HOT_BOMB_MIN_LEFT} s)`);

  // Salto: en los dos modos; lanza al jugador hacia donde se movía, por encima de los muros, a una casilla libre fuera de los estanques.
  for (const mode of ['bomb', 'coinRush']) {
    c = counts(mode);
    assert.strictEqual(c.found.jump, c.expected(CONFIG.JUMP_GADGETS), `saltos en ${mode}`);
  }
  g = arena(['A', 'B']);
  g.ponds = [];
  const jumper = g.players.get('A');
  Object.assign(jumper, { x: g.cols * game.TILE / 2, y: g.rows * game.TILE / 2 });
  // Las casillas alcanzables vienen del mapa aleatorio original: si la de llegada era un muro allí, caía en la de
  // al lado y fallaba a veces. En la arena (sin muros dentro) lo son todas las interiores.
  g.reachable = [];
  for (let row = 1; row < g.rows - 1; row++) for (let col = 1; col < g.cols - 1; col++) g.reachable.push([col, row]);
  jumper.input.right = true;
  run(g, 0.1);                                    // se mueve a la derecha: esa es su dirección
  jumper.input.right = false;
  const jumpStart = { x: jumper.x, y: jumper.y };
  // Al pisarlo se guarda (efecto «j») sin moverse; con uno guardado, el siguiente no se recoge; los bots no lo recogen.
  g.gadgets.set(999, { id: 999, type: 'jump', x: jumper.x, y: jumper.y });
  const pickEvent = run(g, 0.05).events.find((e) => e.type === 'gadget' && e.kind === 'jump');
  assert.ok(pickEvent && pickEvent.added.type === 'jump' && !g.gadgets.has(999), 'al pisarlo se recoge y reaparece en otro sitio');
  assert.ok(Math.hypot(jumper.x - jumpStart.x, jumper.y - jumpStart.y) < 1, 'al recogerlo no salta');
  assert.strictEqual(jumper.jumps, 1);
  assert.ok(game.effectsOf(g, jumper).includes('j'), 'con un salto guardado, efecto «j»');
  g.gadgets.clear();
  g.gadgets.set(998, { id: 998, type: 'jump', x: jumper.x, y: jumper.y });
  run(g, 0.05);
  assert.ok(g.gadgets.has(998) && jumper.jumps === CONFIG.JUMP_MAX_STORED, 'con el máximo guardado, el salto se queda en el suelo');
  g.gadgets.clear();
  const botJ = arena(['A', 'B']);
  botJ.players.get('B').bot = true;
  Object.assign(botJ.players.get('B'), { x: 400, y: 400 });
  botJ.gadgets.set(997, { id: 997, type: 'jump', x: 400, y: 400 });
  game.step(botJ, 0.05);
  assert.ok(botJ.gadgets.has(997) && botJ.players.get('B').jumps === 0, 'los bots no recogen saltos');
  // Se lanza con input.jump: salta hacia donde se movía y lo gasta.
  jumper.input.jump = true;
  const jumpEvent = run(g, 0.05).events.find((e) => e.type === 'jump');
  assert.ok(jumpEvent && jumpEvent.by === 'A');
  assert.ok(jumper.x - jumpStart.x > (CONFIG.JUMP_TILES - 1) * game.TILE, 'salta hacia la derecha unas JUMP_TILES casillas');
  assert.ok(Math.abs(jumper.y - jumpStart.y) < game.TILE, 'sin desviarse hacia arriba o abajo');
  assert.deepStrictEqual(jumpEvent.to, { x: jumper.x, y: jumper.y });
  assert.ok(Math.hypot(jumpEvent.from.x - jumpStart.x, jumpEvent.from.y - jumpStart.y) < 5);
  assert.ok(!g.walls[Math.floor(jumper.y / game.TILE)][Math.floor(jumper.x / game.TILE)], 'cae en una casilla libre');
  assert.strictEqual(jumper.jumps, 0);
  assert.ok(!game.effectsOf(g, jumper).includes('j'));
  const landed = { x: jumper.x, y: jumper.y };
  jumper.input.jump = true;                       // sin salto guardado: la pulsación se gasta sin hacer nada
  assert.ok(!run(g, 0.05).events.some((e) => e.type === 'jump') && !jumper.input.jump);
  assert.deepStrictEqual({ x: jumper.x, y: jumper.y }, landed);
  // En una trampa no se puede saltar (y la pulsación se gasta).
  jumper.jumps = 1;
  jumper.frozenUntil = g.time + 1;
  jumper.input.jump = true;
  assert.ok(!run(g, 0.05).events.some((e) => e.type === 'jump') && jumper.jumps === 1, 'en una trampa no se salta');
  ok(`salto: en los dos modos, ${CONFIG.JUMP_GADGETS} por cada 100 casillas libres; se guarda (como mucho ${CONFIG.JUMP_MAX_STORED}) y con la tecla lanza ${CONFIG.JUMP_TILES} casillas hacia donde te mueves`);

  // Reloj: solo en Pasa la bomba; +CLOCK_BONUS si lo pisa el portador, -CLOCK_PENALTY si lo pisa otro, nada sin bomba.
  c = counts('bomb');
  assert.strictEqual(c.found.clock, c.expected(CONFIG.CLOCK_GADGETS));
  assert.strictEqual(types('coinRush').filter((x) => x === 'clock').length, 0);
  g = arena(['A', 'B', 'C']);
  g.bombs = [{ holderId: 'A', left: 10, pause: 0, type: 'standard' }];
  g.gadgets.set(999, { id: 999, type: 'clock', x: 100, y: 100 });
  let clockEvents = run(g, 0.05).events;
  near(g.bombs[0].left, 10 + CONFIG.CLOCK_BONUS - 0.05, 0.01, 'el reloj del portador suma tiempo a la bomba');
  assert.ok(clockEvents.some((e) => e.type === 'gadget' && e.kind === 'clock' && e.delta === CONFIG.CLOCK_BONUS && e.added.type === 'clock'));
  g.gadgets.clear();
  g.gadgets.set(998, { id: 998, type: 'clock', x: 100, y: 300 });
  clockEvents = run(g, 0.05).events;
  near(g.bombs[0].left, 10 + CONFIG.CLOCK_BONUS - 0.1 - CONFIG.CLOCK_PENALTY, 0.01, 'el reloj de otro jugador resta tiempo a la bomba');
  assert.ok(clockEvents.some((e) => e.kind === 'clock' && e.delta === -CONFIG.CLOCK_PENALTY));
  g = arena(['A', 'B']);
  g.gadgets.set(999, { id: 999, type: 'clock', x: 100, y: 100 });
  clockEvents = run(g, 0.05).events;
  assert.strictEqual(g.bombs[0].left, 0, 'sin bomba en juego el reloj no cambia nada');
  assert.ok(clockEvents.some((e) => e.kind === 'clock' && e.delta === 0));
  ok(`reloj: solo en Pasa la bomba, ${CONFIG.CLOCK_GADGETS} por cada 100 casillas libres, +${CONFIG.CLOCK_BONUS} s al portador y -${CONFIG.CLOCK_PENALTY} s a los demás`);

  // Esprint: más rápido durante SPRINT_SECONDS y después recarga; mantener la tecla no lo repite.
  g = arena(['A', 'B']);
  const s = g.players.get('A');
  s.input.right = true;
  s.input.sprint = true;
  let from = s.x;
  let r0 = run(g, 1);
  assert.deepStrictEqual(r0.events, [{ type: 'sprint', by: 'A' }]);
  near(s.x - from, game.SPEED * CONFIG.SPRINT_FACTOR, 4, 'distancia en 1 s de esprint');
  run(g, CONFIG.SPRINT_SECONDS - 1 + 0.05);   // se acaba el esprint
  s.input.sprint = true;                      // pedirlo durante la recarga no hace nada...
  r0 = run(g, 0.1);
  assert.strictEqual(r0.events.length, 0, 'en recarga no se puede esprintar');
  assert.strictEqual(s.input.sprint, false, 'la petición se gasta aunque no se pueda usar');
  from = s.x;
  run(g, 1);
  near(s.x - from, game.SPEED, 4, 'velocidad normal durante la recarga');
  assert.ok(game.sprintWait(g, s) > 0, 'sprintWait cuenta la recarga');
  run(g, CONFIG.SPRINT_COOLDOWN);             // ...y al acabar la recarga no se dispara solo
  assert.strictEqual(game.sprintWait(g, s), 0);
  assert.ok(!game.effectsOf(g, s).includes('s'), 'sin pedirlo otra vez, no hay esprint');
  s.input.sprint = true;
  r0 = run(g, 0.05);
  assert.strictEqual(r0.events[0].type, 'sprint', 'acabada la recarga se puede repetir');
  // Atrapado en una trampa no se puede esprintar (y la petición no queda guardada).
  g = arena(['A', 'B']);
  const tr = g.players.get('A');
  tr.frozenUntil = 1;
  tr.input.sprint = true;
  r0 = run(g, 0.1);
  assert.strictEqual(r0.events.length, 0, 'en la trampa no se esprinta');
  run(g, 1);
  assert.ok(!game.effectsOf(g, tr).includes('s'), 'al salir de la trampa no esprinta solo');
  ok(`esprint: x${CONFIG.SPRINT_FACTOR} durante ${CONFIG.SPRINT_SECONDS} s, ${CONFIG.SPRINT_COOLDOWN} s de recarga, no se repite solo ni funciona en la trampa`);

  // Los estanques tienen tamaños y siluetas distintas; entrar en uno teletransporta lejos.
  g = game.createGame([{ id: 'A', name: 'A', index: 0 }, { id: 'B', name: 'B', index: 1 }], 'forest');
  assert.strictEqual(g.ponds.length, 5, 'cada mapa tiene cuatro estanques más el punto de interés central');
  assert.ok(new Set(g.ponds.map((pond) => pond.shape)).size >= 3, 'los estanques tienen siluetas variadas');
  assert.ok(new Set(g.ponds.map((pond) => `${pond.rx}x${pond.ry}`)).size >= 4, 'los estanques tienen tamaños variados');
  for (const theme of game.MAP_THEMES) {
    const themed = game.createGame([], theme);
    assert.strictEqual(themed.ponds.length, 5, `${theme} conserva los cinco estanques`);
    assert.ok(themed.ponds.every((pond) => !themed.walls[Math.floor(pond.y / game.TILE)][Math.floor(pond.x / game.TILE)]), `${theme} tiene estanques en casillas transitables`);
  }
  const teleporter = g.ponds.find((pond) => !pond.landmark);
  const swimmer = g.players.get('A');
  Object.assign(swimmer, { x: teleporter.x, y: teleporter.y });
  const teleport = game.step(g, 0.05).events.find((event) => event.type === 'teleport');
  assert.ok(teleport && teleport.by === 'A', 'entrar en el agua debe generar el teletransporte');
  assert.ok(Math.hypot(teleport.to.x - teleport.from.x, teleport.to.y - teleport.from.y) >= Math.min(g.cols, g.rows) * game.TILE * 0.55);
  assert.ok(!g.ponds.some((pond) => (((teleport.to.x - pond.x) / pond.rx) ** 2 + ((teleport.to.y - pond.y) / pond.ry) ** 2) <= 1), 'la salida no cae en otro estanque');
  assert.ok(!game.step(g, 0.05).events.some((event) => event.type === 'teleport'), 'el salto no se encadena automáticamente');
  ok('cinco estanques variados: al entrar, el jugador aparece en una zona lejana y segura');

  // Pasar la bomba al tocar, con inmunidad para quien la acaba de pasar.
  g = arena(['A', 'B']);
  Object.assign(g.players.get('B'), { x: 120, y: 100 });
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  let r = run(g, 0.05);
  assert.deepStrictEqual(r.events, [{ type: 'pass', from: 'A', to: 'B', bombType: 'standard' }]);
  r = run(g, CONFIG.PASS_IMMUNITY - 0.15);
  assert.strictEqual(g.bombs[0].holderId, 'B', 'A es inmune y no debe recibirla de vuelta todavía');
  run(g, 0.3);
  assert.strictEqual(g.bombs[0].holderId, 'A', 'pasada la inmunidad, B se la devuelve');
  ok(`la bomba se pasa al tocar y hay ${CONFIG.PASS_IMMUNITY} s de inmunidad`);

  // Quien recibe la bomba se queda parado un instante.
  g = arena(['A', 'B']);
  const b = g.players.get('B');
  Object.assign(b, { x: 120, y: 100 });
  b.input.down = true;
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  run(g, 0.05);
  const stunnedAt = b.y;
  run(g, CONFIG.RECEIVE_STUN - 0.1);
  near(b.y, stunnedAt, 0.01, 'posición de quien recibe la bomba');
  ok(`quien recibe la bomba se queda parado ${CONFIG.RECEIVE_STUN} s`);

  // Explosión, bomba nueva al azar y ganador.
  g = arena(['A', 'B', 'C']);
  g.bombs = [{ holderId: 'A', left: 0.2, pause: 0, type: 'standard' }];
  r = run(g, 0.3);
  assert.strictEqual(r.events[0].type, 'explosion');
  assert.strictEqual(r.events[0].id, 'A');
  assert.strictEqual(g.players.get('A').alive, false);
  assert.strictEqual(r.winnerId, null, 'con dos jugadores vivos todavía no hay ganador');
  r = run(g, CONFIG.EXPLOSION_PAUSE + 0.1);
  const next = r.events.find((e) => e.type === 'bomb');
  assert.ok(next && ['B', 'C'].includes(next.holder), 'la bomba nueva va a un jugador vivo');
  near(g.bombs[0].left, CONFIG.BOMB_SECONDS, 0.2, 'tiempo de la bomba nueva');
  g.bombs[0].left = 0.1;
  r = run(g, 0.2);
  assert.strictEqual(r.winnerId, next.holder === 'B' ? 'C' : 'B');
  ok(`explosión: eliminado, bomba nueva al azar a los ${CONFIG.EXPLOSION_PAUSE} s y gana el último vivo`);

  // La bomba congelada ralentiza a jugadores cercanos, pero solo elimina a quien la lleva.
  g = arena(['A', 'B']);
  Object.assign(g.players.get('B'), { x: 140, y: 100 });
  g.bombs = [{ holderId: 'A', left: 0.05, pause: 0, type: 'frozen' }];
  r = run(g, 0.1);
  assert.strictEqual(g.players.get('A').alive, false);
  assert.strictEqual(g.players.get('B').alive, true);
  assert.ok(g.players.get('B').slowUntil > g.time - 0.1);
  assert.strictEqual(r.events.find((event) => event.type === 'explosion').effectType, 'frozen');

  // La bomba explosiva también elimina a los jugadores que están dentro de su radio.
  g = arena(['A', 'B', 'C']);
  Object.assign(g.players.get('B'), { x: 140, y: 100 });
  Object.assign(g.players.get('C'), { x: 400, y: 100 });
  g.bombs = [{ holderId: 'A', left: 0.05, pause: 0, type: 'explosive' }];
  r = run(g, 0.1);
  assert.strictEqual(g.players.get('A').alive, false);
  assert.strictEqual(g.players.get('B').alive, false);
  assert.strictEqual(g.players.get('C').alive, true);
  assert.strictEqual(g.players.get('A').stats.eliminations, 1);
  assert.strictEqual(r.events.find((event) => event.type === 'explosion').effectType, 'explosive');
  ok('bombas congelada y explosiva aplican sus efectos de área');

  // Coin Rush genera monedas, suma una recogida y termina con quien más tiene.
  const duration = CONFIG.COIN_RUSH_SECONDS;
  CONFIG.COIN_RUSH_SECONDS = 0.1;
  g = game.createGame([{ id: 'A', name: 'A', index: 0 }, { id: 'B', name: 'B', index: 1 }], 'forest', 'coinRush');
  assert.strictEqual(g.coins.size, game.itemCount(CONFIG.COINS_PER_100_FREE, g.reachable.length, g.theme));
  // Aísla una única moneda para que las apariciones aleatorias no puedan empatar.
  g.coins.clear();
  g.gadgets.clear();                              // un gadget justo ahí (p. ej. moneda doble) cambiaría lo que vale la moneda
  const coin = { id: g.nextCoinId++, x: 100, y: 100 };
  g.coins.set(coin.id, coin);
  Object.assign(g.players.get('A'), { x: coin.x, y: coin.y });
  r = game.step(g, 0.05);
  assert.ok(r.events.some((event) => event.type === 'coin' && event.by === 'A'));
  assert.strictEqual(g.players.get('A').coins, 1);
  game.step(g, 0.1);
  r = game.step(g, 0.05);
  assert.deepStrictEqual(r.winnerIds, ['A']);
  CONFIG.COIN_RUSH_SECONDS = duration;
  ok('Coin Rush: monedas iniciales, recogida, puntuación y victoria por tiempo');

  // Imán: solo en Coin Rush; durante MAGNET_SECONDS recoge todas las monedas a MAGNET_RADIUS casillas.
  c = counts('coinRush');
  assert.strictEqual(c.found.magnet, Math.max(CONFIG.LENS_MAGNET_MIN, c.expected(CONFIG.MAGNET_GADGETS)));
  assert.strictEqual(types('bomb').filter((x) => x === 'magnet').length, 0);
  g = game.createGame([{ id: 'A', name: 'A', index: 0 }, { id: 'B', name: 'B', index: 1 }], 'forest', 'coinRush');
  g.walls = g.walls.map((row, y) => row.map((_, x) => x === 0 || y === 0 || x === g.cols - 1 || y === g.rows - 1));
  g.gadgets.clear();
  g.coins.clear();
  const holder = g.players.get('A');
  Object.assign(holder, { x: 400, y: 400 });
  Object.assign(g.players.get('B'), { x: 1200, y: 1000 });
  g.gadgets.set(999, { id: 999, type: 'magnet', x: holder.x, y: holder.y });
  game.step(g, 0.05);
  g.gadgets.clear();
  assert.ok(game.effectsOf(g, holder).includes('m'), 'con el imán recién cogido, efecto «m»');
  const reach = CONFIG.MAGNET_RADIUS * game.TILE;
  for (const [dx, dy] of [[reach - 5, 0], [0, -(reach - 8)], [-(reach * 0.6), reach * 0.6]]) {
    const c = { id: g.nextCoinId++, x: holder.x + dx, y: holder.y + dy };
    g.coins.set(c.id, c);
  }
  const far = { id: g.nextCoinId++, x: holder.x + reach + 15, y: holder.y };
  g.coins.set(far.id, far);
  const before = holder.coins;
  r = game.step(g, 0.05);
  assert.strictEqual(holder.coins - before, 3, 'el imán recoge las tres monedas cercanas a la vez');
  assert.ok(g.coins.has(far.id), 'la moneda de más allá del alcance se queda');
  assert.ok(r.events.filter((e) => e.type === 'coin').every((e) => e.magnet));
  run(g, CONFIG.MAGNET_SECONDS);
  assert.ok(!game.effectsOf(g, holder).includes('m'), 'el imán se acaba a los MAGNET_SECONDS');
  ok(`imán: solo en Coin Rush, ${CONFIG.MAGNET_GADGETS} por cada 100 casillas libres, ${CONFIG.MAGNET_SECONDS} s recogiendo monedas a ${CONFIG.MAGNET_RADIUS} casillas`);

  // Moneda doble: solo en Coin Rush; durante DOUBLE_SECONDS cada moneda vale 2 (también en las estadísticas) y luego vuelve a valer 1.
  c = counts('coinRush');
  assert.strictEqual(c.found.double, c.expected(CONFIG.DOUBLE_GADGETS));
  assert.strictEqual(types('bomb').filter((x) => x === 'double').length, 0);
  g.coins.clear();
  g.pendingCoins = [];                            // sin reapariciones al azar que caigan sobre el jugador y cambien la cuenta
  Object.assign(holder, { x: 400, y: 400, coins: 0 });
  holder.stats.coins = 0;
  g.gadgets.set(999, { id: 999, type: 'double', x: holder.x, y: holder.y });
  assert.ok(game.step(g, 0.05).events.some((e) => e.type === 'gadget' && e.kind === 'double' && e.added.type === 'double'));
  g.gadgets.clear();
  assert.ok(game.effectsOf(g, holder).includes('d'), 'con la moneda doble recién cogida, efecto «d»');
  const putCoin = () => { g.pendingCoins = []; const k = { id: g.nextCoinId++, x: holder.x, y: holder.y }; g.coins.set(k.id, k); };
  putCoin();
  r = game.step(g, 0.05);
  assert.strictEqual(holder.coins, 2, 'con la moneda doble, una moneda vale 2');
  assert.strictEqual(holder.stats.coins, 2);
  assert.ok(r.events.some((e) => e.type === 'coin' && e.value === 2));
  g.pendingCoins = [];
  run(g, CONFIG.DOUBLE_SECONDS);
  g.coins.clear();
  assert.ok(!game.effectsOf(g, holder).includes('d'), 'la moneda doble se acaba a los DOUBLE_SECONDS');
  putCoin();
  r = game.step(g, 0.05);
  assert.strictEqual(holder.coins, 3, 'sin la moneda doble, una moneda vuelve a valer 1');
  assert.ok(r.events.some((e) => e.type === 'coin' && e.value === 1));
  ok(`moneda doble: solo en Coin Rush, ${CONFIG.DOUBLE_GADGETS} por cada 100 casillas libres, monedas a 2 durante ${CONFIG.DOUBLE_SECONDS} s`);
}

// Bots: el portador persigue, quien no la lleva huye, en Coin Rush recogen monedas y aguantan partidas enteras.
function testBotRules() {
  const bot = (g, id) => { g.players.get(id).bot = true; return g.players.get(id); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // El bot con la bomba alcanza a otro jugador que no se mueve y se la pasa.
  let g = arena(['A', 'B']);
  bot(g, 'A');
  Object.assign(g.players.get('B'), { x: 100, y: 500 });
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  let r = run(g, 8);
  assert.ok(r.events.some((e) => e.type === 'pass' && e.from === 'A' && e.to === 'B'), 'el bot con la bomba debe alcanzar a su objetivo');
  ok('un bot con la bomba persigue a otro jugador y se la pasa');

  // Un bot sin la bomba se aleja de quien la lleva (que no se mueve).
  g = arena(['A', 'B']);
  bot(g, 'B');
  Object.assign(g.players.get('A'), { x: 600, y: 600 });
  Object.assign(g.players.get('B'), { x: 680, y: 600 });
  g.bombs = [{ holderId: 'A', left: 99, pause: 0, type: 'standard' }];
  const before = dist(g.players.get('A'), g.players.get('B'));
  run(g, 3);
  assert.ok(dist(g.players.get('A'), g.players.get('B')) > before + 150, 'el bot debe alejarse del portador');
  ok('un bot sin la bomba huye del portador');

  // Coin Rush: un bot recoge la moneda que tiene al otro lado de una pared, rodeándola.
  g = game.createGame([{ id: 'A', name: 'A', index: 0, bot: true }, { id: 'B', name: 'B', index: 1 }], 'forest', 'coinRush');
  g.walls = g.walls.map((row, y) => row.map((_, x) => x === 0 || y === 0 || x === g.cols - 1 || y === g.rows - 1));
  for (let y = 5; y <= 24; y++) g.walls[y][10] = true;                   // pared con un hueco abajo del todo
  g.walls[25][10] = false;
  g.ponds = [];
  g.gadgets.clear();
  g.coins.clear();
  g.pendingCoins = [];
  Object.assign(g.players.get('A'), { x: 6 * 40 + 20, y: 10 * 40 + 20 });
  Object.assign(g.players.get('B'), { x: 36 * 40, y: 3 * 40 });
  g.coins.set(99, { id: 99, x: 14 * 40 + 20, y: 10 * 40 + 20 });
  r = run(g, 14);
  assert.ok(r.events.some((e) => e.type === 'coin' && e.by === 'A'), 'el bot debe recoger la moneda rodeando la pared');
  ok('en Coin Rush un bot recoge monedas encontrando el camino alrededor de los muros');

  // Partidas enteras solo de bots: terminan, nadie sale del mapa y se pasan la bomba.
  const insideMap = (gm) => [...gm.players.values()].every((p) => !p.alive || (p.x > 0 && p.y > 0 && p.x < gm.cols * game.TILE && p.y < gm.rows * game.TILE));
  Object.assign(CONFIG, { BOMB_SECONDS: 12, EXPLOSION_PAUSE: 1, START_COUNTDOWN: 1 });
  let totalPasses = 0;                                                   // en una partida suelta puede no haber ningún pase: se cuentan los tres mapas juntos
  for (const theme of ['forest', 'desert', 'ruins']) {
    g = game.createGame([0, 1, 2, 3].map((i) => ({ id: `B${i}`, name: `Bot ${i + 1}`, index: i, bot: true })), theme, 'bomb');
    let passes = 0;
    let winner = null;
    for (let i = 0; i < 20 * 400 && winner === null; i++) {
      const out = game.step(g, 0.05);
      passes += out.events.filter((e) => e.type === 'pass').length;
      winner = out.winnerId;
      assert.ok(insideMap(g), 'un bot ha salido del mapa');
    }
    assert.ok(winner, `la partida de bots en ${theme} debe terminar`);
    totalPasses += passes;
  }
  assert.ok(totalPasses >= 1, 'los bots deben pasarse la bomba alguna vez');
  Object.assign(CONFIG, { BOMB_SECONDS: 30, EXPLOSION_PAUSE: 3, START_COUNTDOWN: 3 });
  ok('partidas de cuatro bots en los tres mapas: terminan, se pasan la bomba y no salen del mapa');

  g = game.createGame([0, 1, 2].map((i) => ({ id: `B${i}`, name: `Bot ${i + 1}`, index: i, bot: true })), 'desert', 'coinRush');
  let coins = 0;
  for (let i = 0; i < 20 * (CONFIG.COIN_RUSH_SECONDS + 1); i++) coins += game.step(g, 0.05).events.filter((e) => e.type === 'coin').length;
  assert.ok(coins >= 30, `tres bots deberían recoger muchas monedas en Coin Rush (recogieron ${coins})`);
  ok(`tres bots recogen ${coins} monedas en una partida de Coin Rush`);
}

// ---------- B) Partida completa por red ----------

const ask = (socket, event, ...args) => new Promise((resolve) => socket.emit(event, ...args, resolve));
const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));
const client = () => new Promise((resolve) => {
  const socket = connect(URL, { forceNew: true, transports: ['websocket'] });
  socket.on('connect', () => resolve(socket));
});

// Jugador automático: cambia de dirección al azar varias veces por segundo.
function attachBot(socket) {
  const timer = setInterval(() => {
    const dir = ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)];
    socket.emit('input', { [dir]: true });
  }, 300);
  socket.on('disconnect', () => clearInterval(timer));
}

async function testNetwork() {
  await start(PORT);
  const [ana, luis, marta] = await Promise.all([client(), client(), client()]);

  // --- Sala de espera ---
  assert.strictEqual((await ask(ana, 'create_room', { name: '   ' })).error, 'invalid_name');
  const created = await ask(ana, 'create_room', { name: 'Ana', theme: 'desert' });
  assert.ok(created.ok && /^[A-Z]{4}$/.test(created.code));
  const code = created.code;
  ok(`sala creada con código ${code}`);

  assert.strictEqual((await ask(ana, 'start_game')).error, 'need_players');
  assert.strictEqual((await ask(luis, 'join_room', { name: 'Luis', code: 'ZZZZ' })).error, 'room_not_found');
  assert.strictEqual((await ask(luis, 'join_room', { name: 'ana', code })).error, 'name_taken');
  ok('se rechazan apodo vacío, código inexistente, apodo repetido y empezar con un solo jugador');

  const update = Promise.all([once(ana, 'room_update'), once(luis, 'room_update')]);
  assert.ok((await ask(luis, 'join_room', { name: 'Luis', code: code.toLowerCase() })).ok);
  const lobbyUpdate = (await update)[0];
  assert.strictEqual(lobbyUpdate.players.length, 2);
  assert.strictEqual(lobbyUpdate.theme, 'desert');
  assert.ok(lobbyUpdate.players.every((p) => p.shape && /^#[0-9a-f]{6}$/.test(p.color)));
  const martaJoins = Promise.all([once(ana, 'room_update'), once(luis, 'room_update'), once(marta, 'room_update')]);
  assert.ok((await ask(marta, 'join_room', { name: 'Marta', code })).ok);
  await martaJoins;
  assert.strictEqual((await ask(luis, 'start_game')).error, 'not_host');
  assert.strictEqual((await ask(luis, 'set_theme', { theme: 'ruins' })).error, 'not_host');
  const themeUpdate = Promise.all([once(ana, 'room_update'), once(luis, 'room_update'), once(marta, 'room_update')]);
  assert.ok((await ask(ana, 'set_theme', { theme: 'ruins' })).ok);
  assert.ok((await themeUpdate).every((room) => room.theme === 'ruins'), 'todos reciben el mapa nuevo');
  assert.strictEqual((await ask(ana, 'set_theme', { theme: 'volcano' })).error, 'invalid_theme');
  const themeBack = Promise.all([once(ana, 'room_update'), once(luis, 'room_update'), once(marta, 'room_update')]);
  assert.ok((await ask(ana, 'set_theme', { theme: 'desert' })).ok);
  assert.ok((await themeBack).every((room) => room.theme === 'desert'));
  const skinUpdate = Promise.all([once(ana, 'room_update'), once(marta, 'room_update')]);
  assert.ok((await ask(luis, 'customize_player', { shape: 'star', color: '#12abef' })).ok);
  const customizedRooms = await skinUpdate;
  assert.ok(customizedRooms.every((room) => room.players.find((p) => p.id === luis.id).shape === 'star'), 'la sala recibe la forma personalizada');
  const customized = customizedRooms[0];
  assert.deepStrictEqual(
    (({ shape, color }) => ({ shape, color }))(customized.players.find((p) => p.id === luis.id)),
    { shape: 'star', color: '#12abef' },
  );
  assert.strictEqual((await ask(luis, 'customize_player', { shape: 'blob', color: '#12abef' })).error, 'invalid_skin');
  assert.strictEqual((await ask(luis, 'customize_player', { shape: 'star', color: 'red' })).error, 'invalid_skin');
  ok('sala: el máster cambia el mapa y cada jugador personaliza forma y color');

  let res = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(res.status, 'lobby');
  assert.strictEqual(res.winner, null);
  assert.strictEqual((await fetch(`${URL}/api/games/NOPE`)).status, 404);
  ok('la API devuelve el estado de la sala y 404 si no existe');

  const lan = await (await fetch(`${URL}/api/lan`)).json();
  assert.ok(Array.isArray(lan.addresses), 'addresses es una lista');
  assert.strictEqual(typeof lan.port, 'number');
  assert.ok(lan.addresses.every((a) => /^\d+\.\d+\.\d+\.\d+$/.test(a) && !a.startsWith('169.254.') && !a.startsWith('127.')), 'solo IPv4 de red real');
  ok('GET /api/lan devuelve las direcciones de la red local sin adaptadores virtuales');

  // --- Partida (con la bomba acelerada) ---
  Object.assign(CONFIG, { BOMB_SECONDS: 3, EXPLOSION_PAUSE: 1, START_COUNTDOWN: 1, BOMB_TYPES: ['standard'] });
  const events = [];
  ana.on('game_event', (e) => events.push(e));
  const starts = Promise.all([ana, luis, marta].map((s) => once(s, 'game_start')));
  const overs = Promise.all([ana, luis, marta].map((s) => once(s, 'game_over')));
  assert.ok((await ask(ana, 'start_game')).ok);
  const maps = await starts;
  const map = maps[0];
  assert.strictEqual(map.theme, 'desert');
  assert.ok(map.landmark && map.landmark.x > 0 && map.landmark.y > 0);
  assert.strictEqual(map.ponds.length, 5);
  assert.deepStrictEqual(
    (({ shape, color }) => ({ shape, color }))(map.players.find((p) => p.id === luis.id)),
    { shape: 'star', color: '#12abef' },
  );
  assert.strictEqual((await ask(ana, 'set_theme', { theme: 'forest' })).error, 'game_in_progress');
  assert.strictEqual((await ask(luis, 'customize_player', { shape: 'circle', color: '#123456' })).error, 'game_in_progress');
  // Mapa Normal por defecto (40×30): la cantidad de gadgets (la mitad desde la sesión 45), con la variación de casillas libres de cada mapa.
  assert.strictEqual(map.mapSize, 'normal');
  assert.strictEqual(`${map.cols}x${map.rows}`, '40x30');
  for (const type of ['trap', 'gum', 'boost', 'ice']) {
    const n = map.gadgets.filter((g) => g.type === type).length;
    assert.ok(n >= 3 && n <= 5, `en Normal debería haber unos 4 gadgets «${type}» y hay ${n}`);
  }
  const lenses = map.gadgets.filter((g) => g.type === 'lens').length;
  assert.ok(map.mode === 'bomb' && lenses >= 2 && lenses <= 3, `en Normal debería haber unas 2 lupas y hay ${lenses}`);
  assert.strictEqual(map.players.length, 3);
  assert.strictEqual(new Set(map.players.map((p) => `${p.x},${p.y}`)).size, 3);
  assert.ok(maps.every((m) => JSON.stringify(m.walls) === JSON.stringify(map.walls)));
  for (let y = Math.floor(map.rows / 2) - 4; y <= Math.floor(map.rows / 2) + 4; y++) {
    for (let x = Math.floor(map.cols / 2) - 4; x <= Math.floor(map.cols / 2) + 4; x++) {
      assert.strictEqual(map.walls[y][x], '0');
    }
  }
  for (const item of [...map.gadgets, ...map.players]) {
    assert.strictEqual(map.walls[Math.floor(item.y / map.tile)][Math.floor(item.x / map.tile)], '0');
    const cellX = Math.floor(item.x / map.tile);
    const cellY = Math.floor(item.y / map.tile);
    assert.ok(Math.abs(cellX - map.cols / 2) > 4 || Math.abs(cellY - map.rows / 2) > 4);
    assert.ok(map.ponds.every((pond) => (((item.x - pond.x) / pond.rx) ** 2 + ((item.y - pond.y) / pond.ry) ** 2) > 1), 'los jugadores y gadgets aparecen fuera del agua');
  }
  for (const pond of map.ponds) {
    const cx = Math.floor(pond.x / map.tile);
    const cy = Math.floor(pond.y / map.tile);
    for (let y = cy - Math.ceil(pond.ry / map.tile) - 1; y <= cy + Math.ceil(pond.ry / map.tile) + 1; y++) {
      for (let x = cx - Math.ceil(pond.rx / map.tile) - 1; x <= cx + Math.ceil(pond.rx / map.tile) + 1; x++) {
        assert.strictEqual(map.walls[y][x], '0', 'cada estanque queda despejado de muros');
      }
    }
  }
  ok('mapa compartido: estanques libres, gadgets y jugadores fuera del agua y de los muros');

  const late = await client();
  assert.strictEqual((await ask(late, 'join_room', { name: 'Tarde', code })).error, 'game_in_progress');
  late.close();
  ok('no se puede entrar en una partida ya empezada');

  const state = await once(luis, 'state');
  assert.strictEqual(state.players.length, 3);
  assert.strictEqual(state.bombs.length, 1, 'con 3 jugadores hay una sola bomba');
  assert.ok('holder' in state.bombs[0] && 'left' in state.bombs[0] && 'type' in state.bombs[0] && 'pause' in state.bombs[0]);
  assert.ok(state.players.every((p) => p.sw === 0), 'al empezar todos tienen el esprint listo');
  assert.ok(map.sprintCooldown > 0, 'el servidor envía la duración de la recarga');

  console.log('  … jugando la partida con jugadores automáticos');
  [ana, luis, marta].forEach(attachBot);
  const results = await overs;
  const result = results[0];
  const nameOf = (id) => map.players.find((p) => p.id === id).name;
  const explosions = events.filter((e) => e.type === 'explosion').map((e) => nameOf(e.id));
  assert.strictEqual(explosions.length, 2);
  assert.ok(events.filter((e) => e.type === 'bomb').length >= 2);
  assert.deepStrictEqual(result.eliminationOrder, explosions);
  assert.ok(result.winner && !explosions.includes(result.winner));
  assert.deepStrictEqual(result.players[0], { name: result.winner, bot: false, place: 1, eliminated: false });
  assert.strictEqual(result.players[2].name, explosions[0]);
  assert.ok(results.every((r) => r.winner === result.winner));
  ok(`partida terminada: explotan ${explosions.join(' y ')}; gana ${result.winner}`);

  res = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(res.status, 'finished');
  assert.strictEqual(res.winner, result.winner);
  assert.deepStrictEqual(res.eliminationOrder, explosions);
  ok('la API devuelve el ganador y el orden de eliminación');

  // --- Revancha y salida ---
  const back = once(luis, 'room_update');
  ana.emit('back_to_lobby');
  let room = await back;
  while (room.status !== 'lobby') room = await once(luis, 'room_update');
  ok('el máster devuelve a todos a la sala de espera');

  // La sala de espera necesita estos datos para mostrar los selectores de mapa, modo y formato
  // (sesión 27): el estado vuelve a «lobby», con el mismo máster, y el máster puede cambiar el mapa.
  assert.strictEqual(room.hostId, ana.id);
  assert.strictEqual(room.theme, 'desert');
  assert.ok(game.GAME_MODES.includes(room.mode) && room.series === 1);
  const themeAfter = Promise.all([once(ana, 'room_update'), once(luis, 'room_update')]);
  assert.ok((await ask(ana, 'set_theme', { theme: 'forest' })).ok);
  assert.ok((await themeAfter).every((r) => r.status === 'lobby' && r.theme === 'forest'));
  assert.strictEqual((await ask(luis, 'set_theme', { theme: 'ruins' })).error, 'not_host');
  ok('al volver a la sala, el máster conserva el control del mapa, el modo y el formato');

  const afterLeave = once(luis, 'room_update');
  ana.close();
  await afterLeave;                       // primero queda «sin conexión» durante la gracia...
  room = await once(luis, 'room_update'); // ...y al acabar se le saca de la sala
  assert.strictEqual(room.players.length, 2);
  assert.strictEqual(room.hostId, luis.id);
  ok('si el máster se va, el siguiente jugador pasa a ser máster');

  luis.close();
  marta.close();
  await new Promise((r) => setTimeout(r, 300));
  res = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(res.winner, result.winner);
  ok('el resultado sigue disponible en la API aunque la sala se vacíe');
}

// Serie al mejor de 3: el máster elige el formato, se juegan rondas hasta que alguien gana 2 y se puede volver a elegir.
async function testSeries() {
  const [ana, luis] = await Promise.all([client(), client()]);
  const code = (await ask(ana, 'create_room', { name: 'Ana' })).code;
  assert.ok((await ask(luis, 'join_room', { name: 'Luis', code })).ok);

  const lobby = once(luis, 'room_update');
  assert.strictEqual((await ask(luis, 'set_series', { best: 3 })).error, 'not_host');
  assert.strictEqual((await ask(ana, 'set_series', { best: 4 })).error, 'invalid_series');
  assert.strictEqual((await ask(ana, 'next_round')).error, 'no_next_round');
  assert.ok((await ask(ana, 'set_series', { best: 3 })).ok);
  assert.strictEqual((await lobby).series, 3);
  ok('el máster elige al mejor de 3 en la sala; un jugador o un formato inválido se rechazan');

  [ana, luis].forEach(attachBot);
  const wins = { Ana: 0, Luis: 0 };
  let round = 0;
  let last = null;
  for (;;) {
    round++;
    const starts = once(luis, 'game_start');
    const over = once(luis, 'game_over');
    assert.ok((await ask(ana, round === 1 ? 'start_game' : 'next_round')).ok);
    const begin = await starts;
    assert.strictEqual(begin.series, 3);
    assert.strictEqual(begin.round, round);
    last = await over;
    for (const name of last.winners) wins[name]++;
    assert.strictEqual(last.series.best, 3);
    assert.strictEqual(last.series.round, round);
    assert.strictEqual(last.series.needed, 2);
    for (const entry of last.series.scores) assert.strictEqual(entry.wins, wins[entry.name]);
    if (last.series.over) break;
    assert.ok(round < 4, 'una serie al mejor de 3 con empates puede alargarse, pero no indefinidamente');
    assert.strictEqual((await ask(luis, 'next_round')).error, 'not_host');
  }
  assert.ok(last.series.winners.length >= 1 && last.series.winners.every((name) => wins[name] >= 2));
  assert.strictEqual(last.series.winner, last.series.winners.join(', '));
  assert.strictEqual((await ask(ana, 'next_round')).error, 'no_next_round');
  const api = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(api.series.winner, last.series.winner);
  assert.strictEqual(api.series.over, true);
  ok(`serie al mejor de 3 terminada en ${round} rondas (Ana ${wins.Ana} - Luis ${wins.Luis}); gana ${last.series.winner}`);

  // Al volver a la sala se conserva el formato pero no las victorias, y se puede cambiar a al mejor de 5.
  const back = once(luis, 'room_update');
  ana.emit('back_to_lobby');
  let room = await back;
  while (room.status !== 'lobby') room = await once(luis, 'room_update');
  assert.strictEqual(room.series, 3);
  const five = once(luis, 'room_update');
  assert.ok((await ask(ana, 'set_series', { best: 5 })).ok);
  assert.strictEqual((await five).series, 5);
  const starts = once(luis, 'game_start');
  assert.ok((await ask(ana, 'start_game')).ok);
  const begin = await starts;
  assert.strictEqual(begin.series, 5);
  assert.strictEqual(begin.round, 1);
  assert.strictEqual((await ask(ana, 'set_series', { best: 1 })).error, 'game_in_progress');
  ok('al volver a la sala se cambia a al mejor de 5, la serie empieza de cero y no se cambia durante la partida');

  ana.close();
  luis.close();
  await new Promise((r) => setTimeout(r, 300));
}

// Bots en la sala: el máster los añade y quita, cuentan como jugadores y la sala se cierra sin personas.
async function testBots() {
  const [ana, luis] = await Promise.all([client(), client()]);
  const code = (await ask(ana, 'create_room', { name: 'Ana' })).code;
  assert.ok((await ask(luis, 'join_room', { name: 'Luis', code })).ok);
  assert.strictEqual((await ask(luis, 'add_bot')).error, 'not_host');
  assert.strictEqual((await ask(luis, 'remove_bot')).error, 'not_host');
  assert.strictEqual((await ask(ana, 'remove_bot')).error, 'no_bots');

  // Hasta llenar la sala: 2 personas + 6 bots = 8.
  let room = null;
  for (let i = 0; i < 6; i++) {
    const update = once(luis, 'room_update');
    assert.ok((await ask(ana, 'add_bot')).ok);
    room = await update;
  }
  assert.strictEqual(room.players.length, 8);
  assert.deepStrictEqual(room.players.filter((p) => p.bot).map((p) => p.name), ['Bot 1', 'Bot 2', 'Bot 3', 'Bot 4', 'Bot 5', 'Bot 6']);
  assert.strictEqual(new Set(room.players.map((p) => p.color)).size, 8, 'cada jugador tiene su color');
  assert.strictEqual((await ask(ana, 'add_bot')).error, 'room_full');
  ok('el máster añade hasta 6 bots (8 jugadores), la sala se llena y solo el máster puede');

  for (let i = 0; i < 5; i++) {
    const update = once(luis, 'room_update');
    assert.ok((await ask(ana, 'remove_bot')).ok);
    room = await update;
  }
  assert.deepStrictEqual(room.players.filter((p) => p.bot).map((p) => p.name), ['Bot 1']);
  const impostor = await client();
  assert.strictEqual((await ask(impostor, 'join_room', { name: 'BOT 1', code })).error, 'name_taken');
  impostor.close();
  luis.close();
  await new Promise((r) => setTimeout(r, 500));
  ok('se quitan bots de uno en uno y nadie puede llamarse como un bot');

  // Una persona y un bot bastan para jugar; los bots juegan solos hasta que explota una bomba.
  const starts = once(ana, 'game_start');
  const over = once(ana, 'game_over');
  assert.ok((await ask(ana, 'start_game')).ok);
  const begin = await starts;
  assert.strictEqual(begin.players.length, 2);
  const result = await over;
  assert.strictEqual(result.players.length, 2);
  assert.ok(result.players.some((p) => p.name === 'Bot 1' && p.bot === true));
  const api = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.ok(api.players.some((p) => p.bot === true) && api.players.some((p) => p.bot === false));
  ok(`partida de una persona contra un bot: gana ${result.winner} y la API marca cuál es el bot`);

  // Sin personas, la sala se cierra aunque queden bots dentro.
  ana.close();
  await new Promise((r) => setTimeout(r, 600));
  const late = await client();
  assert.strictEqual((await ask(late, 'join_room', { name: 'Tarde', code })).error, 'room_not_found');
  late.close();
  ok('si se van todas las personas, la sala con bots se cierra');
}

// ---------- F) Dos bombas a la vez ----------

// Partida en un mapa vacío con n jugadores, sin gadgets y con las bombas paradas (a la espera de que se repartan o se fijen a mano).
function arenaN(n, bots = false) {
  const g = game.createGame(Array.from({ length: n }, (_, i) => ({ id: `P${i}`, name: `P${i}`, index: i, bot: bots })));
  g.walls = g.walls.map((row, y) => row.map((_, x) => x === 0 || y === 0 || x === g.cols - 1 || y === g.rows - 1));
  g.gadgets.clear();
  g.ponds = [];
  g.players.forEach((p, id) => Object.assign(p, { x: 100 + (Number(id.slice(1)) % 4) * 400, y: 100 + Math.floor(Number(id.slice(1)) / 4) * 300 }));
  return g;
}
const heldBy = (g) => g.bombs.map((b) => b.holderId).filter((id) => id !== null);

function testTwoBombs() {
  const MIN = CONFIG.TWO_BOMBS_MIN_PLAYERS;
  assert.strictEqual(MIN, 6);

  // Cuántas bombas hay según los jugadores.
  for (let n = 2; n <= 8; n++) assert.strictEqual(arenaN(n).bombs.length, n >= MIN ? 2 : 1, `bombas con ${n} jugadores`);
  ok(`una bomba con 2 a ${MIN - 1} jugadores y dos con ${MIN} a 8`);

  // Reparto: tras la cuenta atrás, dos portadores distintos, cada uno con su tipo y su tiempo.
  let g = arenaN(8);
  let r = run(g, CONFIG.START_COUNTDOWN + 0.2);
  const given = r.events.filter((e) => e.type === 'bomb');
  assert.strictEqual(given.length, 2, 'se reparten dos bombas');
  assert.notStrictEqual(given[0].holder, given[1].holder, 'cada bomba tiene un portador distinto');
  assert.ok(g.bombs.every((b) => b.holderId !== null && b.left > CONFIG.BOMB_SECONDS - 0.5 && CONFIG.BOMB_TYPES.includes(b.type)));
  g.bombs[0].left = 10;
  run(g, 1);
  near(g.bombs[0].left, 9, 0.06, 'temporizador de la primera bomba');
  near(g.bombs[1].left, CONFIG.BOMB_SECONDS - 1 - 0.2 - 0.0, 0.3, 'la segunda bomba lleva su propio tiempo');
  ok('al empezar se reparten dos bombas a dos jugadores distintos, cada una con su temporizador');

  // Nadie recibe una segunda bomba: A toca a B (que ya lleva la otra) y no pasa nada; toca a C y se la pasa.
  g = arenaN(8);
  g.bombs[0] = { holderId: 'P0', left: 99, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 99, pause: 0, type: 'frozen' };
  Object.assign(g.players.get('P0'), { x: 600, y: 600 });
  Object.assign(g.players.get('P1'), { x: 620, y: 600 });
  r = run(g, 0.3);
  assert.ok(!r.events.some((e) => e.type === 'pass'), 'un portador no puede recibir la otra bomba');
  assert.deepStrictEqual(heldBy(g), ['P0', 'P1']);
  Object.assign(g.players.get('P2'), { x: 600, y: 620 });   // toca a P0 por abajo y no a P1
  Object.assign(g.players.get('P1'), { x: 800, y: 800 });
  r = run(g, 0.1);
  assert.ok(r.events.some((e) => e.type === 'pass' && e.from === 'P0' && e.to === 'P2' && e.bombType === 'standard'), 'la bomba pasa a un jugador libre');
  assert.deepStrictEqual(heldBy(g), ['P2', 'P1']);
  assert.strictEqual(g.bombs[1].type, 'frozen', 'el pase no toca la otra bomba');
  ok('nadie lleva las dos bombas: no se pasa la bomba a quien ya lleva la otra');

  // Una bomba explota sola: elimina a su portador, la otra sigue y la primera vuelve a repartirse a los 3 s (quedan 7 vivos).
  g = arenaN(8);
  g.bombs[0] = { holderId: 'P0', left: 0.05, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 20, pause: 0, type: 'standard' };
  r = run(g, 0.1);
  assert.deepStrictEqual(r.events.filter((e) => e.type === 'explosion').map((e) => e.id), ['P0']);
  assert.ok(!g.players.get('P0').alive && g.players.get('P1').alive);
  assert.strictEqual(g.bombs[1].holderId, 'P1');
  near(g.bombs[1].left, 19.9, 0.01, 'la otra bomba sigue su cuenta');
  assert.strictEqual(g.bombs[0].holderId, null);
  r = run(g, CONFIG.EXPLOSION_PAUSE + 0.2);
  assert.strictEqual(r.events.filter((e) => e.type === 'bomb').length, 1, 'la bomba explotada se vuelve a repartir');
  assert.ok(g.bombs[0].holderId && g.bombs[0].holderId !== 'P1' && g.players.get(g.bombs[0].holderId).alive);
  ok('las bombas explotan por separado: la otra sigue y la explotada se reparte de nuevo a otro jugador vivo');

  // Con menos de 6 vivos, la segunda bomba ya no se reparte (la primera sí).
  g = arenaN(MIN);
  g.bombs[0] = { holderId: 'P0', left: 20, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 0.05, pause: 0, type: 'standard' };
  run(g, 0.1);
  assert.strictEqual(game.step(g, 0.05).winnerId, null);
  r = run(g, CONFIG.EXPLOSION_PAUSE + 1);
  assert.strictEqual(g.bombs[1].holderId, null, `con menos de ${MIN} vivos la segunda bomba no vuelve`);
  assert.strictEqual(g.bombs[0].holderId !== null, true, 'la primera sigue en juego');
  g.bombs[0].left = 0.05;
  run(g, 0.1);
  r = run(g, CONFIG.EXPLOSION_PAUSE + 0.2);
  assert.strictEqual(g.bombs[0].holderId !== null, true, 'una bomba sí se reparte con 4 vivos');
  assert.strictEqual(g.bombs[1].holderId, null);
  ok(`con menos de ${MIN} jugadores vivos solo queda una bomba en juego`);

  // Dos explosiones en el mismo instante con solo dos vivos: gana el segundo portador (la partida acaba en la primera).
  g = arenaN(MIN);
  for (const id of ['P2', 'P3', 'P4', 'P5']) { const p = g.players.get(id); p.alive = false; p.outOrder = ++g.outCount; }
  g.bombs[0] = { holderId: 'P0', left: 0.05, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 0.05, pause: 0, type: 'standard' };
  r = game.step(g, 0.1);
  assert.strictEqual(r.events.filter((e) => e.type === 'explosion').length, 1, 'solo explota una: la partida ya está decidida');
  assert.strictEqual(r.winnerId, 'P1');
  assert.deepStrictEqual(heldBy(g), []);
  ok('si las dos bombas coinciden con dos vivos, explota una y gana el otro');

  // Una explosión que elimina al portador de la otra bomba: esa bomba queda sin portador y se reparte otra vez.
  g = arenaN(8);
  g.bombs[0] = { holderId: 'P0', left: 0.05, pause: 0, type: 'explosive' };
  g.bombs[1] = { holderId: 'P1', left: 20, pause: 0, type: 'standard' };
  Object.assign(g.players.get('P1'), { x: g.players.get('P0').x + 20, y: g.players.get('P0').y });
  run(g, 0.1);
  assert.ok(!g.players.get('P1').alive, 'la explosión elimina también al portador de la otra bomba');
  r = run(g, CONFIG.EXPLOSION_PAUSE + 1.5);
  assert.ok(g.bombs[1].holderId && g.players.get(g.bombs[1].holderId).alive, 'la otra bomba vuelve a repartirse');
  ok('una explosión puede eliminar al portador de la otra bomba, que se reparte de nuevo');

  // Reloj con dos bombas: el portador suma solo a la suya; otro jugador resta a las dos.
  g = arenaN(8);
  g.bombs[0] = { holderId: 'P0', left: 10, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 10, pause: 0, type: 'standard' };
  g.gadgets.set(900, { id: 900, type: 'clock', x: g.players.get('P0').x, y: g.players.get('P0').y });
  run(g, 0.05);
  near(g.bombs[0].left, 10 + CONFIG.CLOCK_BONUS - 0.05, 0.01, 'reloj del portador');
  near(g.bombs[1].left, 10 - 0.05, 0.01, 'el reloj de un portador no cambia la otra bomba');
  g.gadgets.clear();
  g.gadgets.set(901, { id: 901, type: 'clock', x: g.players.get('P5').x, y: g.players.get('P5').y });
  run(g, 0.05);
  near(g.bombs[1].left, 10 - 0.1 - CONFIG.CLOCK_PENALTY, 0.01, 'el reloj de otro jugador resta a la segunda bomba');
  near(g.bombs[0].left, 10 + CONFIG.CLOCK_BONUS - 0.1 - CONFIG.CLOCK_PENALTY, 0.01, 'y a la primera');
  ok('reloj con dos bombas: el portador suma a la suya y quien no lleva ninguna resta a las dos');

  // Cada portador corre más rápido (BOMB_SPEED), también el de la segunda bomba.
  g = arenaN(8);
  g.bombs[1] = { holderId: 'P3', left: 99, pause: 0, type: 'standard' };
  const p3 = g.players.get('P3');
  Object.assign(p3, { x: 300, y: 600 });
  p3.input.right = true;
  run(g, 1);
  near(p3.x - 300, game.SPEED * CONFIG.BOMB_SPEED, 3, 'velocidad del portador de la segunda bomba');
  ok('el portador de cualquiera de las dos bombas corre más rápido');

  // Bots: con dos bombas, el portador solo persigue a quien puede recibirla y quien no la lleva huye del portador más cercano.
  g = arenaN(8, true);
  for (const id of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']) g.players.get(id).bot = false;
  g.bombs[0] = { holderId: 'P0', left: 99, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 99, pause: 0, type: 'standard' };
  Object.assign(g.players.get('P0'), { x: 200, y: 200 });
  Object.assign(g.players.get('P1'), { x: 240, y: 200 });   // el otro portador, el más cercano, no es objetivo
  Object.assign(g.players.get('P2'), { x: 200, y: 700 });
  for (const id of ['P3', 'P4', 'P5', 'P6', 'P7']) Object.assign(g.players.get(id), { x: 1400, y: 1000 });
  r = run(g, 10);
  assert.ok(r.events.some((e) => e.type === 'pass' && e.from === 'P0' && e.to !== 'P1'), 'el bot con la bomba pasa a un jugador que puede recibirla');
  assert.ok(!r.events.some((e) => e.type === 'pass' && e.to === 'P1'), 'nunca se pasa la bomba a quien ya lleva la otra');
  ok('un bot con la bomba no pierde el tiempo con el otro portador y persigue a un jugador libre');

  g = arenaN(8, true);
  for (const id of ['P0', 'P1']) g.players.get(id).bot = false;
  g.bombs[0] = { holderId: 'P0', left: 99, pause: 0, type: 'standard' };
  g.bombs[1] = { holderId: 'P1', left: 99, pause: 0, type: 'standard' };
  Object.assign(g.players.get('P0'), { x: 200, y: 300 });
  Object.assign(g.players.get('P1'), { x: 1500, y: 300 });
  // Un bot cerca del segundo portador, a la misma distancia del primero que del segundo si no tuviera en cuenta los dos.
  Object.assign(g.players.get('P2'), { x: 1400, y: 300 });
  for (const id of ['P3', 'P4', 'P5', 'P6', 'P7']) g.players.get(id).bot = false;
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const b2 = g.players.get('P2');
  const before2 = dist2(g.players.get('P1'), b2);
  run(g, 1);
  assert.ok(dist2(g.players.get('P1'), b2) > before2 - 100 || b2.x < 1400, 'el bot se aparta del portador de la segunda bomba');
  assert.ok(b2.x < 1400, 'el bot huye del portador de la segunda bomba, que es el que tiene cerca');
  ok('un bot sin bomba huye del portador más cercano, sea de la bomba que sea');

  // Partidas enteras de 6 y 8 bots: terminan, nadie lleva las dos bombas, hubo dos bombas a la vez y se pasan la bomba.
  const insideMap = (gm) => [...gm.players.values()].every((p) => !p.alive || (p.x > 0 && p.y > 0 && p.x < gm.cols * game.TILE && p.y < gm.rows * game.TILE));
  Object.assign(CONFIG, { BOMB_SECONDS: 12, EXPLOSION_PAUSE: 1, START_COUNTDOWN: 1 });
  let passes = 0;
  let simultaneous = 0;
  for (const [n, theme] of [[6, 'forest'], [8, 'desert'], [8, 'ruins']]) {
    g = game.createGame(Array.from({ length: n }, (_, i) => ({ id: `B${i}`, name: `Bot ${i + 1}`, index: i, bot: true })), theme, 'bomb');
    let winner = null;
    for (let i = 0; i < 20 * 600 && winner === null; i++) {
      const out = game.step(g, 0.05);
      passes += out.events.filter((e) => e.type === 'pass').length;
      winner = out.winnerId;
      const held = heldBy(g);
      assert.strictEqual(new Set(held).size, held.length, 'un jugador lleva las dos bombas');
      if (held.length === 2) simultaneous++;
      assert.ok(held.every((id) => g.players.get(id).alive), 'una bomba en manos de un eliminado');
      assert.ok(insideMap(g), 'un bot ha salido del mapa');
    }
    assert.ok(winner, `la partida de ${n} bots en ${theme} debe terminar`);
    assert.ok([...g.players.values()].filter((p) => p.alive).length <= 1, 'no quedan varios supervivientes');   // 0 si una bomba explosiva se los lleva a todos
  }
  Object.assign(CONFIG, { BOMB_SECONDS: 30, EXPLOSION_PAUSE: 3, START_COUNTDOWN: 3 });
  assert.ok(simultaneous > 100, 'hubo ratos con dos bombas a la vez');
  assert.ok(passes >= 1, 'los bots se pasan las bombas');
  ok('partidas de 6 y 8 bots: terminan, sin que nadie lleve las dos bombas');
}

// Por red: con 6 jugadores (una persona y cinco bots) el estado trae dos bombas con portadores distintos.
async function testTwoBombsNetwork() {
  const ana = await client();
  const code = (await ask(ana, 'create_room', { name: 'Ana' })).code;
  for (let i = 0; i < 5; i++) assert.ok((await ask(ana, 'add_bot')).ok);
  const first = once(ana, 'state');
  const states = [];
  ana.on('state', (s) => states.push(s));
  assert.ok((await ask(ana, 'start_game')).ok);
  await first;
  await new Promise((r) => setTimeout(r, (CONFIG.START_COUNTDOWN + 1) * 1000));
  const last = states[states.length - 1];
  assert.strictEqual(last.bombs.length, 2, 'el estado trae las dos bombas');
  assert.ok(last.bombs.every((b) => b.holder && b.type && b.left > 0));
  assert.notStrictEqual(last.bombs[0].holder, last.bombs[1].holder);
  const api = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(api.players.length, 6);
  ana.close();
  await new Promise((r) => setTimeout(r, 300));
  ok('por red, con 6 jugadores el estado envía dos bombas con portadores distintos');
}

// ---------- Tamaños de mapa ----------

const SIZE_NAMES = Object.keys(CONFIG.MAP_SIZES);
const eightPlayers = () => Array.from({ length: 8 }, (_, i) => ({ id: `P${i}`, name: `P${i}`, index: i }));

// Casillas libres alcanzables desde el estanque central, contadas a mano (relleno por inundación independiente del servidor).
function floodFree(g) {
  const sx = Math.floor(g.landmark.x / game.TILE);
  const sy = Math.floor(g.landmark.y / game.TILE);
  const seen = new Set([sy * g.cols + sx]);
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (g.walls[ny][nx] || seen.has(ny * g.cols + nx)) continue;
      seen.add(ny * g.cols + nx);
      queue.push([nx, ny]);
    }
  }
  return seen;
}

function testMapSizes() {
  assert.deepStrictEqual(SIZE_NAMES, ['small', 'normal', 'large']);
  assert.deepStrictEqual(game.MAP_SIZES, SIZE_NAMES);

  const densities = {};
  for (const size of SIZE_NAMES) {
    const { cols, rows } = CONFIG.MAP_SIZES[size];
    densities[size] = { gadgets: 0, free: 0 };
    for (const theme of game.MAP_THEMES) {
      for (let n = 0; n < 8; n++) {
        const g = game.createGame(eightPlayers(), theme, 'bomb', size);
        // Dimensiones: lo que lleva el mapa, la cuadrícula de muros y el borde.
        assert.strictEqual(g.size, size);
        assert.strictEqual(g.cols, cols);
        assert.strictEqual(g.rows, rows);
        assert.strictEqual(g.walls.length, rows);
        assert.ok(g.walls.every((row) => row.length === cols));
        for (let x = 0; x < cols; x++) assert.ok(g.walls[0][x] && g.walls[rows - 1][x], 'borde superior e inferior');
        for (let y = 0; y < rows; y++) assert.ok(g.walls[y][0] && g.walls[y][cols - 1], 'borde izquierdo y derecho');

        // Alcanzabilidad: casi todo el suelo se une al estanque central, y también cada estanque, gadget y jugador.
        const reached = floodFree(g);
        const free = g.walls.flat().filter((w) => !w).length;
        assert.ok(reached.size >= free * 0.9, `${size}/${theme}: mapa partido (${reached.size} de ${free} casillas)`);
        for (const pond of g.ponds) {
          assert.ok(reached.has(Math.floor(pond.y / game.TILE) * cols + Math.floor(pond.x / game.TILE)), 'estanque inalcanzable');
          assert.ok(pond.x > game.TILE && pond.y > game.TILE && pond.x < (cols - 1) * game.TILE && pond.y < (rows - 1) * game.TILE, 'estanque dentro del mapa');
        }
        assert.strictEqual(g.ponds.length, 5, `${size}/${theme} conserva los cinco estanques`);
        for (const item of [...g.gadgets.values(), ...g.players.values()]) {
          assert.ok(reached.has(Math.floor(item.y / game.TILE) * cols + Math.floor(item.x / game.TILE)), 'objeto o jugador en zona alcanzable');
          assert.ok(g.ponds.every((pond) => (((item.x - pond.x) / pond.rx) ** 2 + ((item.y - pond.y) / pond.ry) ** 2) > 1), 'fuera del agua');
        }

        // Ocho jugadores, cada uno en su sitio y separados (3 casillas como mínimo).
        const ps = [...g.players.values()];
        assert.strictEqual(ps.length, 8);
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          assert.ok(Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y) >= game.TILE * 3, `${size}/${theme}: jugadores demasiado juntos`);
        }

        // Cantidad de gadgets: la que da la fórmula con las casillas libres de este mapa.
        const per100 = [CONFIG.GADGETS_PER_TYPE, CONFIG.GADGETS_PER_TYPE, CONFIG.GADGETS_PER_TYPE, CONFIG.ICE_GADGETS,
          CONFIG.SHIELD_GADGETS, CONFIG.CLOCK_GADGETS, CONFIG.SWAP_GADGETS, CONFIG.FOG_GADGETS, CONFIG.JUMP_GADGETS];
        const lenses = Math.max(CONFIG.LENS_MAGNET_MIN, game.itemCount(CONFIG.LENS_GADGETS, g.reachable.length, theme));
        assert.strictEqual(g.gadgets.size, lenses + per100.reduce((sum, v) => sum + game.itemCount(v, g.reachable.length, theme), 0));
        densities[size].gadgets += g.gadgets.size;
        densities[size].free += g.reachable.length;
      }
    }
  }
  ok('cada tamaño (24×18, 40×30 y 60×45) genera sus dimensiones, borde, 5 estanques, todo alcanzable y 8 jugadores separados');

  // Los gadgets crecen con el mapa y su densidad por casilla libre es parecida en los tres.
  const density = (size) => densities[size].gadgets / densities[size].free;
  assert.ok(densities.small.gadgets < densities.normal.gadgets && densities.normal.gadgets < densities.large.gadgets);
  // En el Pequeño la densidad sale algo mayor: con la mitad de gadgets (sesión 45) cada tipo se queda en el mínimo de 1.
  near(density('large') / density('normal'), 1, 0.2, 'densidad de gadgets en large respecto a Normal');
  assert.ok(density('small') / density('normal') < 2, 'el Pequeño no tiene más del doble de densidad que el Normal');
  ok('los gadgets se reparten en proporción a las casillas libres (pequeño < normal < grande; Grande con la misma densidad)');

  // Mapa Normal: de media, 4 gadgets de cada tipo básico, 2 de los propios del modo (la mitad que hasta la sesión 45) y 44 monedas, en cada tema.
  for (const theme of game.MAP_THEMES) {
    const total = {};
    let coins = 0;
    const maps = 30;
    for (let n = 0; n < maps; n++) {
      const bomb = game.createGame([], theme, 'bomb', 'normal');
      for (const x of bomb.gadgets.values()) total[x.type] = (total[x.type] || 0) + 1;
      const rush = game.createGame([], theme, 'coinRush', 'normal');
      coins += rush.coins.size;
      total.magnet = (total.magnet || 0) + [...rush.gadgets.values()].filter((x) => x.type === 'magnet').length;
      total.double = (total.double || 0) + [...rush.gadgets.values()].filter((x) => x.type === 'double').length;
    }
    for (const type of ['trap', 'gum', 'boost', 'ice']) near(total[type] / maps, 4, 0.4, `Normal/${theme}: ${type}`);
    for (const type of ['lens', 'shield', 'clock', 'swap', 'fog', 'magnet', 'double']) near(total[type] / maps, 2, 0.4, `Normal/${theme}: ${type}`);
    near(coins / maps, 44, 1.5, `Normal/${theme}: monedas`);
  }
  ok('el mapa Normal tiene de media 4 gadgets de cada tipo, 2 propios del modo y 44 monedas en los tres temas');

  // Las monedas de Coin Rush también siguen a las casillas libres.
  const coinsOf = (size) => game.createGame([], 'forest', 'coinRush', size).coins.size;
  assert.ok(coinsOf('small') < coinsOf('normal') && coinsOf('normal') < coinsOf('large'), 'más monedas cuanto mayor es el mapa');
  assert.strictEqual(game.createGame([], 'forest', 'bomb', 'enorme').size, 'normal', 'un tamaño desconocido cae en Normal');
  assert.strictEqual(game.createGame([], 'forest', 'bomb').cols, 40, 'sin tamaño, el mapa es el de siempre');
  ok('las monedas crecen con el mapa y, sin tamaño o con uno desconocido, el mapa es Normal');

  // Estanque en el mapa pequeño: salta lejos y no cae en el agua. Los bots juegan en los tres tamaños sin salirse del mapa.
  let g = game.createGame(eightPlayers(), 'forest', 'bomb', 'small');
  const swimmer = g.players.get('P0');
  const pond = g.ponds.find((x) => !x.landmark);
  Object.assign(swimmer, { x: pond.x, y: pond.y });
  const jump = game.step(g, 0.05).events.find((event) => event.type === 'teleport' && event.by === 'P0');
  assert.ok(jump && Math.hypot(jump.to.x - jump.from.x, jump.to.y - jump.from.y) >= Math.min(g.cols, g.rows) * game.TILE * 0.55);
  assert.ok(!game.step(g, 0.05).events.some((event) => event.type === 'teleport'));
  const saved = { BOMB_SECONDS: CONFIG.BOMB_SECONDS, EXPLOSION_PAUSE: CONFIG.EXPLOSION_PAUSE, START_COUNTDOWN: CONFIG.START_COUNTDOWN };
  Object.assign(CONFIG, { BOMB_SECONDS: 6, EXPLOSION_PAUSE: 1, START_COUNTDOWN: 1 });
  for (const size of SIZE_NAMES) for (const mode of ['bomb', 'coinRush']) {
    g = game.createGame(eightPlayers().map((p) => ({ ...p, bot: true })), 'ruins', mode, size);
    for (let i = 0; i < 20 * 25; i++) {
      game.step(g, 0.05);
      assert.ok([...g.players.values()].every((p) => !p.alive || (p.x > 0 && p.y > 0 && p.x < g.cols * game.TILE && p.y < g.rows * game.TILE)), `${size}/${mode}: alguien se sale del mapa`);
    }
  }
  Object.assign(CONFIG, saved);
  ok('el estanque teletransporta también en el mapa pequeño y 8 bots juegan 25 s en cada tamaño y modo sin salirse');
}

// El máster elige el tamaño en la sala: solo él, solo en la sala de espera, con valores válidos, y se conserva al volver.
async function testMapSizeNetwork() {
  const [ana, luis] = await Promise.all([client(), client()]);
  const code = (await ask(ana, 'create_room', { name: 'Ana' })).code;
  const joined = once(ana, 'room_update');
  assert.ok((await ask(luis, 'join_room', { name: 'Luis', code })).ok);
  assert.strictEqual((await joined).mapSize, 'normal', 'la sala nueva tiene el tamaño Normal');

  assert.strictEqual((await ask(luis, 'set_map_size', { size: 'small' })).error, 'not_host');
  for (const bad of ['huge', '', 'SMALL', 'constructor', '__proto__', 24, null, undefined, {}, ['small']]) {
    assert.strictEqual((await ask(ana, 'set_map_size', { size: bad })).error, 'invalid_map_size', `valor inválido: ${JSON.stringify(bad)}`);
  }
  assert.strictEqual((await ask(ana, 'set_map_size', undefined)).error, 'invalid_map_size');
  assert.strictEqual((await ask(ana, 'set_map_size', null)).error, 'invalid_map_size');
  const stranger = await client();
  assert.strictEqual((await ask(stranger, 'set_map_size', { size: 'small' })).error, 'room_not_found');
  stranger.close();
  ok('el tamaño solo lo cambia el máster; valores inválidos, sin sala o de un no-máster se rechazan y la sala sigue en Normal');

  const bothSee = Promise.all([once(ana, 'room_update'), once(luis, 'room_update')]);
  assert.ok((await ask(ana, 'set_map_size', { size: 'small' })).ok);
  assert.ok((await bothSee).every((room) => room.mapSize === 'small'), 'todos reciben el tamaño nuevo');
  let api = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(api.mapSize, 'small');

  // Partida pequeña con un bot: el mensaje de inicio lleva las medidas de ese mapa.
  luis.close();
  await new Promise((r) => setTimeout(r, 200));
  assert.ok((await ask(ana, 'add_bot')).ok);
  const starts = once(ana, 'game_start');
  const over = once(ana, 'game_over');
  assert.ok((await ask(ana, 'start_game')).ok);
  const begin = await starts;
  assert.strictEqual(begin.mapSize, 'small');
  assert.strictEqual(begin.cols, 24);
  assert.strictEqual(begin.rows, 18);
  assert.strictEqual(begin.walls.length, 18);
  assert.ok(begin.walls.every((row) => row.length === 24));
  assert.ok(begin.players.every((p) => p.x < 24 * begin.tile && p.y < 18 * begin.tile));
  assert.strictEqual((await ask(ana, 'set_map_size', { size: 'large' })).error, 'game_in_progress');
  ok('la partida pequeña envía cols 24, rows 18 y su cuadrícula de muros; no se cambia el tamaño durante la partida');

  // Al terminar y volver a la sala, el tamaño se conserva (también en la API) y se puede cambiar a Grande.
  const result = await over;
  assert.strictEqual(result.mapSize, 'small');
  const back = once(ana, 'room_update');
  ana.emit('back_to_lobby');
  let room = await back;
  while (room.status !== 'lobby') room = await once(ana, 'room_update');
  assert.strictEqual(room.mapSize, 'small', 'el tamaño sobrevive al volver a la sala');
  // Estadísticas de la sala: cada uno suma la partida jugada; entre los dos, una victoria y una eliminación.
  assert.ok(room.players.every((p) => p.games === 1 && p.coinsTotal === 0), 'una partida jugada, sin monedas en Pasa la bomba');
  assert.strictEqual(room.players.reduce((n, p) => n + p.wins, 0), 1);
  assert.strictEqual(room.players.reduce((n, p) => n + p.outs, 0), 1);
  ok('estadísticas de la sala: al acabar la partida, room_update suma partidas, victorias, eliminaciones y monedas de cada jugador');
  api = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(api.mapSize, 'small');
  assert.ok((await ask(ana, 'set_map_size', { size: 'large' })).ok);
  const large = once(ana, 'game_start');
  assert.ok((await ask(ana, 'start_game')).ok);
  const bigMap = await large;
  assert.strictEqual(`${bigMap.cols}x${bigMap.rows}`, '60x45');
  assert.strictEqual(bigMap.walls.length, 45);
  ok('el tamaño se conserva al volver a la sala y la API lo devuelve; en Grande, el mapa llega con 60×45');
  ana.close();
  await new Promise((r) => setTimeout(r, 300));
}

async function testOpenRooms() {
  const list = async () => (await (await fetch(`${URL}/api/rooms`)).json());
  const codes = async () => (await list()).rooms.map((r) => r.code);
  const [ana, luis, marta, pepe] = await Promise.all([client(), client(), client(), client()]);

  // Una sala nueva es privada por defecto y no sale en la lista.
  const priv = await ask(ana, 'create_room', { name: 'Ana' });
  assert.ok(priv.ok);
  assert.ok(!(await codes()).includes(priv.code), 'las salas son privadas por defecto');
  assert.strictEqual((await ask(ana, 'set_visibility', { public: 'yes' })).error, 'invalid_visibility');
  assert.strictEqual((await ask(luis, 'set_visibility', { public: true })).error, 'room_not_found');

  // El máster la hace pública: sale en la lista, solo con datos de configuración.
  const seen = once(ana, 'room_update');
  assert.ok((await ask(ana, 'set_visibility', { public: true })).ok);
  assert.strictEqual((await seen).isPublic, true);
  let data = await list();
  const entry = data.rooms.find((r) => r.code === priv.code);
  assert.ok(entry, 'una sala pública en espera sale en la lista');
  assert.deepStrictEqual(Object.keys(entry).sort(), ['code', 'coinLevel', 'mapSize', 'mode', 'players', 'series', 'theme']);
  assert.strictEqual(entry.players, 1);
  assert.ok(!JSON.stringify(data).includes('Ana') && !JSON.stringify(data).includes(ana.id), 'sin apodos ni ids de socket');
  // Solo el máster cambia la visibilidad.
  assert.ok((await ask(luis, 'join_room', { name: 'Luis', code: priv.code })).ok);
  assert.strictEqual((await ask(luis, 'set_visibility', { public: false })).error, 'not_host');
  ok('salas privadas por defecto; el máster la hace pública y la lista solo lleva su configuración');

  // Partida rápida: entra en la sala abierta (Marta, que no tiene apodo repetido) y, con el apodo repetido, crea otra.
  const quick = await ask(marta, 'quick_match', { name: 'Marta' });
  assert.deepStrictEqual([quick.ok, quick.code, quick.created], [true, priv.code, false]);
  const dup = await ask(pepe, 'quick_match', { name: 'ana' });
  assert.ok(dup.ok && dup.created && dup.code !== priv.code, 'con el apodo repetido se crea una sala nueva');
  assert.ok((await codes()).includes(dup.code), 'la sala creada por partida rápida es pública');
  assert.strictEqual((await ask(pepe, 'quick_match', { name: '  ' })).error, 'invalid_name');
  ok('partida rápida: entra en una sala abierta o crea una pública si no hay hueco con ese apodo');

  // Con 3 personas y 5 bots (8): sin hueco desaparece de la lista; en partida o privada, también.
  for (let i = 0; i < 5; i++) assert.ok((await ask(ana, 'add_bot')).ok);
  assert.ok(!(await codes()).includes(priv.code), 'una sala llena no sale en la lista');
  // Al salirse de la llena, el hueco que deja es el que encuentra la partida rápida (vuelve a entrar y se llena otra vez).
  const back = await ask(ana, 'quick_match', { name: 'Ana' });
  assert.deepStrictEqual([back.ok, back.code, back.created], [true, priv.code, false]);
  assert.ok(!(await codes()).includes(priv.code));
  // Una sala en partida no sale aunque sea pública.
  const solo = await ask(pepe, 'create_room', { name: 'Pepe', public: true });
  assert.ok((await codes()).includes(solo.code));
  assert.ok((await ask(pepe, 'add_bot')).ok);
  assert.ok((await ask(pepe, 'start_game')).ok);
  assert.ok(!(await codes()).includes(solo.code), 'una sala en partida no sale en la lista');
  assert.strictEqual((await ask(pepe, 'set_visibility', { public: false })).error, 'game_in_progress');
  const hidden = await ask(luis, 'create_room', { name: 'Luis', public: false });
  assert.ok(!(await codes()).includes(hidden.code));
  assert.ok((await ask(luis, 'set_visibility', { public: true })).ok);
  assert.ok((await codes()).includes(hidden.code));
  assert.ok((await ask(luis, 'set_visibility', { public: false })).ok);
  assert.ok(!(await codes()).includes(hidden.code), 'volver a privada la quita de la lista');
  ok('la lista excluye salas llenas, en partida o privadas, y el máster puede volver a ocultar la suya');

  // Ping: ping -> pong con la misma hora; latency válida se reparte a la sala con `pings`; valores inválidos se ignoran.
  const t0 = Date.now();
  const sentBack = once(luis, 'pong');
  luis.emit('ping', t0);
  assert.strictEqual(await sentBack, t0);
  const pinged = once(luis, 'pings');
  luis.emit('latency', { ms: 42.4 });
  const got = await pinged;
  assert.strictEqual(got[luis.id], 42);
  luis.emit('latency', { ms: 'mucho' });
  luis.emit('latency', { ms: -5 });
  luis.emit('latency', { ms: Infinity });
  luis.emit('latency', null);
  await new Promise((r) => setTimeout(r, 700));
  const again = once(luis, 'pings');
  luis.emit('latency', { ms: 123456 });
  assert.strictEqual((await again)[luis.id], 9999, 'el ping se limita a 9999');
  ok('ping/pong: el servidor devuelve la hora, reparte el ping a la sala y descarta valores inválidos');

  [ana, luis, marta, pepe].forEach((s) => s.close());
  await new Promise((r) => setTimeout(r, 300));
}

// ---------- F) Reconexión y espectador ----------

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lastState = (socket) => {
  const box = { state: null };
  socket.on('state', (st) => { box.state = st; });
  return box;
};
const find = (state, id) => state.players.find((p) => p.id === id);

async function testReconnection() {
  const savedConfig = { ...CONFIG };
  Object.assign(CONFIG, { RECONNECT_GRACE_SECONDS: 1, START_COUNTDOWN: 60, BOMB_SECONDS: 30, EXPLOSION_PAUSE: 3, BOMB_TYPES: ['standard'] });

  // --- En la sala de espera ---
  const ana = await client();
  const luis = await client();
  const created = await ask(ana, 'create_room', { name: 'Ana' });
  const code = created.code;
  const seen = once(ana, 'room_update');
  const joined = await ask(luis, 'join_room', { name: 'Luis', code });
  assert.ok(/^[0-9a-f]{32}$/.test(created.token) && /^[0-9a-f]{32}$/.test(joined.token) && created.token !== joined.token);
  assert.ok(!JSON.stringify(await seen).includes(joined.token), 'el token nunca va en room_update');

  // Al desconectarse, Luis se queda en la sala (marcado «away») durante la gracia, en su mismo sitio.
  const away = once(ana, 'room_update');
  const oldId = luis.id;
  luis.close();
  let room = await away;
  assert.strictEqual(room.players.length, 2);
  assert.ok(room.players.find((p) => p.name === 'Luis').away === true);
  const thief = await client();
  assert.strictEqual((await ask(thief, 'join_room', { name: 'luis', code })).error, 'name_taken', 'el apodo sigue reservado durante la gracia');

  const back = once(ana, 'room_update');
  const luis2 = await client();
  const lobbyAgain = once(luis2, 'room_update');
  assert.ok((await ask(luis2, 'resume_session', { token: joined.token })).ok);
  room = await back;
  assert.deepStrictEqual(room.players.map((p) => p.name), ['Ana', 'Luis'], 'conserva su sitio en la lista');
  assert.ok(!room.players.find((p) => p.name === 'Luis').away);
  assert.strictEqual(room.players[1].id, luis2.id);
  assert.notStrictEqual(luis2.id, oldId);
  assert.strictEqual((await lobbyAgain).status, 'lobby');
  assert.strictEqual((await ask(luis2, 'start_game')).error, 'not_host', 'sigue siendo un invitado');
  ok('sala de espera: al desconectarse conserva su sitio y el apodo, y con su token vuelve');

  // --- Sin suplantar ---
  for (const bad of [null, 5, {}, [], '', 'abc', joined.token.toUpperCase(), `${joined.token}0`, { $ne: 1 }, ana.id, 'f'.repeat(32)]) {
    const res = await ask(thief, 'resume_session', { token: bad });
    assert.strictEqual(res.ok, false);
    assert.ok(['invalid_session', 'session_expired'].includes(res.error), `token ${JSON.stringify(bad)} rechazado`);
  }
  assert.strictEqual((await ask(thief, 'resume_session', undefined)).ok, false);
  assert.strictEqual((await ask(thief, 'resume_session', 'texto')).ok, false);
  assert.strictEqual((await ask(thief, 'start_game')).error, 'room_not_found', 'sin token el impostor no está en ninguna sala');
  ok('tokens malformados, desconocidos o ajenos se rechazan y no dan acceso a la sala');

  // Un segundo socket con el mismo token (pestaña duplicada) se queda con el sitio; el anterior se echa.
  const replaced = once(luis2, 'session_replaced');
  const luis3 = await client();
  assert.ok((await ask(luis3, 'resume_session', { token: joined.token })).ok);
  await replaced;
  assert.strictEqual((await ask(luis2, 'customize_player', { shape: 'star', color: '#123456' })).error, 'room_not_found');
  assert.ok((await ask(luis3, 'customize_player', { shape: 'star', color: '#123456' })).ok, 'el socket nuevo es el jugador');
  luis2.close();
  await wait(100);
  assert.strictEqual((await (await fetch(`${URL}/api/games/${code}`)).json()).players.length, 2, 'cerrar el socket echado no saca al jugador');
  ok('con el mismo token en dos sockets manda el último y el anterior pierde el sitio');

  // Pasada la gracia, se le saca de la sala y el token deja de valer.
  const gone = once(ana, 'room_update');
  luis3.close();
  await gone;                                   // marcado «away»
  room = await once(ana, 'room_update');        // y un segundo después, fuera
  assert.deepStrictEqual(room.players.map((p) => p.name), ['Ana']);
  const late = await client();
  assert.strictEqual((await ask(late, 'resume_session', { token: joined.token })).error, 'session_expired');
  ok('pasado el periodo de gracia se le saca de la sala y el token caduca');

  // Salir con leave_room no deja gracia.
  const luis4 = await client();
  assert.ok((await ask(luis4, 'join_room', { name: 'Luis', code })).ok);
  const leaves = once(ana, 'room_update');
  luis4.emit('leave_room');
  assert.strictEqual((await leaves).players.length, 1, 'leave_room saca al jugador al instante');

  // --- En partida ---
  const luis5 = await client();
  const token5 = (await ask(luis5, 'join_room', { name: 'Luis', code })).token;
  CONFIG.START_COUNTDOWN = 1;
  const stateA = lastState(ana);
  const startedA = once(ana, 'game_start');
  assert.ok((await ask(ana, 'start_game')).ok);
  const begin = await startedA;
  assert.ok(!begin.resumed && !begin.spectating);
  const luisId = luis5.id;
  assert.ok(begin.players.some((p) => p.id === luisId));
  luis5.close();
  await wait(400);
  const during = find(stateA.state, luisId);
  assert.ok(during && during.alive, 'durante la gracia su bola sigue en la partida y viva');
  const { x: x0, y: y0 } = during;
  await wait(300);
  const later = find(stateA.state, luisId);
  assert.ok(later.x === x0 && later.y === y0, 'su bola se queda quieta mientras está desconectado');

  const luis6 = await client();
  const resumedStart = once(luis6, 'game_start');
  assert.ok((await ask(luis6, 'resume_session', { token: token5 })).ok);
  const resumed = await resumedStart;
  assert.ok(resumed.resumed === true && !resumed.spectating);
  assert.ok(resumed.walls.length === begin.walls.length && resumed.walls[3] === begin.walls[3], 'recibe el mismo mapa');
  const mine = resumed.players.find((p) => p.id === luis6.id);
  assert.ok(mine && mine.name === 'Luis' && mine.alive && Math.abs(mine.x - x0) < 1 && Math.abs(mine.y - y0) < 1, 'vuelve donde estaba');
  assert.ok(!resumed.players.some((p) => p.id === luisId), 'el id viejo ya no existe');
  const stateB = lastState(luis6);
  await wait(200);
  assert.ok(stateB.state && find(stateB.state, luis6.id), 'recibe el estado con su id nuevo');
  let moved = false;
  for (const dir of ['right', 'down', 'left', 'up']) {
    luis6.emit('input', { [dir]: true });
    await wait(300);
    const now = find(stateB.state, luis6.id);
    if (Math.abs(now.x - x0) + Math.abs(now.y - y0) > 5) { moved = true; break; }
  }
  luis6.emit('input', {});
  assert.ok(moved, 'sus teclas vuelven a mover su bola');
  ok('en partida: la bola se queda quieta y viva durante la gracia y al volver recupera su sitio y sus controles');

  // Quien lleva la bomba la conserva al reconectar (se prueba con quien la tenga).
  await wait(1200);
  const holderId = stateA.state.bombs[0].holder;
  assert.ok(holderId, 'ya hay bomba');
  const holderIsLuis = holderId === luis6.id;
  const holderSocket = holderIsLuis ? luis6 : ana;
  const holderToken = holderIsLuis ? token5 : created.token;
  const left0 = stateA.state.bombs[0].left;
  holderSocket.close();
  const other = await client();
  const resumeStart = once(other, 'game_start');
  assert.ok((await ask(other, 'resume_session', { token: holderToken })).ok);
  await resumeStart;
  const stateC = lastState(other);
  await wait(300);
  assert.strictEqual(stateC.state.bombs[0].holder, other.id, 'el portador sigue siendo él con su id nuevo');
  assert.ok(stateC.state.bombs[0].left < left0 && stateC.state.bombs[0].left > 20, 'la mecha sigue corriendo');
  ok('el portador de la bomba la conserva al reconectar');

  // --- Espectador ---
  const lobbyHost = await client();
  const codeLobby = (await ask(lobbyHost, 'create_room', { name: 'Zoe' })).code;
  const w0 = await client();
  assert.strictEqual((await ask(w0, 'spectate_room', { code: codeLobby })).error, 'game_not_in_progress');
  assert.strictEqual((await ask(w0, 'spectate_room', { code: 'ZZZZ' })).error, 'room_not_found');
  assert.strictEqual((await ask(w0, 'spectate_room', { code: 7 })).error, 'room_not_found');
  assert.strictEqual((await ask(w0, 'spectate_room', undefined)).error, 'room_not_found');
  lobbyHost.close();
  w0.close();

  const w1 = await client();
  const specStart = once(w1, 'game_start');
  const specRoom = once(w1, 'room_update');
  assert.ok((await ask(w1, 'spectate_room', { code: code.toLowerCase() })).ok);
  const sgame = await specStart;
  assert.ok(sgame.spectating === true && sgame.players.length === 2 && !sgame.players.some((p) => p.id === w1.id));
  assert.strictEqual((await specRoom).players.length, 2, 'el espectador no cuenta como jugador');
  const stateW = lastState(w1);
  w1.emit('input', { up: true, sprint: true });
  assert.strictEqual((await ask(w1, 'start_game')).error, 'not_host');
  assert.strictEqual((await ask(w1, 'customize_player', { shape: 'star', color: '#123456' })).error, 'game_in_progress');
  await wait(200);
  assert.ok(stateW.state && stateW.state.players.length === 2 && !find(stateW.state, w1.id), 've la partida y no juega');
  const api = await (await fetch(`${URL}/api/games/${code}`)).json();
  assert.strictEqual(api.players.length, 2);
  const watchers = [];
  for (let i = 0; i < 7; i++) {
    const w = await client();
    assert.ok((await ask(w, 'spectate_room', { code })).ok);
    watchers.push(w);
  }
  const w9 = await client();
  assert.strictEqual((await ask(w9, 'spectate_room', { code })).error, 'spectators_full');
  w9.close();
  w1.close();   // un espectador que se va deja sitio a otro y no afecta a la sala
  await wait(150);
  const w10 = await client();
  assert.ok((await ask(w10, 'spectate_room', { code })).ok);
  watchers.push(w10);
  ok('espectador: ve la partida en curso sin jugar ni contar, no puede actuar y hay un máximo');

  // Cuando se van las personas (y acaba su gracia), la sala se cierra y se avisa a los espectadores.
  const closed = once(watchers[0], 'room_closed');
  [ana, luis6, other].forEach((s) => s.close());
  await closed;
  ok('al cerrarse la sala se avisa a los espectadores');
  watchers.forEach((w) => w.close());

  // --- Reconectar con la partida terminada: recibe el resultado con su id nuevo ---
  Object.assign(CONFIG, { START_COUNTDOWN: 1, BOMB_SECONDS: 2, EXPLOSION_PAUSE: 1 });
  const p1 = await client();
  const code2 = (await ask(p1, 'create_room', { name: 'Pau' })).code;
  const p2 = await client();
  const token2 = (await ask(p2, 'join_room', { name: 'Eva', code: code2 })).token;
  const over1 = once(p1, 'game_over');
  assert.ok((await ask(p1, 'start_game')).ok);
  const finished = await over1;
  p2.close();
  await wait(100);
  const p3 = await client();
  const gameOver = once(p3, 'game_over');
  assert.ok((await ask(p3, 'resume_session', { token: token2 })).ok);
  const res3 = await gameOver;
  assert.strictEqual(res3.winner, finished.winner);
  assert.strictEqual(res3.winnerId === p3.id, finished.winner === 'Eva', 'winnerId usa el id nuevo');
  p1.close();
  p3.close();
  Object.assign(CONFIG, savedConfig);
  ok('con la partida terminada, al volver recibe el resultado');
  await wait(200);
}

// ---------- H) Zona segura que se encoge ----------

// Partida de Pasa la bomba con `alive` jugadores vivos (el resto eliminado) en un mapa de ese tamaño. Sin bomba en juego.
function zoneGame(size, theme, alive = 8, total = 8) {
  const g = game.createGame(Array.from({ length: total }, (_, i) => ({ id: `P${i}`, name: `P${i}`, index: i })), theme, 'bomb', size);
  g.bombs = [{ holderId: null, left: 0, pause: 99999, type: null }];
  g.gadgets.clear();
  [...g.players.values()].slice(alive).forEach((p) => { p.alive = false; p.outOrder = ++g.outCount; });
  return g;
}

// Primer paso de la zona: avanza el reloj hasta que llega zone_warn y zone_shrink y devuelve los eventos.
function runZone(g, seconds) {
  const events = [];
  for (let i = 0; i < Math.round(seconds * 20); i++) events.push(...game.step(g, 0.05).events);
  return events;
}

function testZone() {
  const stepSeconds = CONFIG.SHRINK_STEP_SECONDS;
  // Los tres tamaños y los tres temas: pasos proporcionales, siempre dentro del mapa, centro dentro y zona mínima sin pasarse.
  for (const size of SIZE_NAMES) for (const theme of game.MAP_THEMES) {
    const g = zoneGame(size, theme, 3);
    let last = [0, 0, g.cols, g.rows];
    for (let step = 1; step <= CONFIG.SHRINK_STEPS; step++) {
      const b = game.zoneBounds(g, step);
      assert.ok(b[0] >= last[0] && b[1] >= last[1] && b[2] <= last[2] && b[3] <= last[3], `${size}: la zona solo se encoge`);
      assert.ok(b[0] > last[0] || b[1] > last[1], `${size}: cada paso quita algo`);
      assert.ok(b[0] < g.landmark.x / game.TILE && g.landmark.x / game.TILE < b[2], `${size}: el centro queda dentro`);
      assert.ok(b[1] < g.landmark.y / game.TILE && g.landmark.y / game.TILE < b[3], `${size}: el centro queda dentro`);
      last = b;
    }
    const minW = (last[2] - last[0]) / g.cols;
    const minH = (last[3] - last[1]) / g.rows;
    assert.ok(minW >= CONFIG.SHRINK_MIN_FRACTION - 0.05 && minW <= 0.75, `${size}: ancho mínimo ${minW}`);
    assert.ok(minH >= CONFIG.SHRINK_MIN_FRACTION - 0.05 && minH <= 0.75, `${size}: alto mínimo ${minH}`);
  }
  ok('la zona se encoge en pasos proporcionales y deja siempre el centro dentro, en los 3 tamaños y los 3 temas');

  // Coin Rush o con SHRINK_ENABLED apagado: no hay zona.
  let g = game.createGame(eightPlayers(), 'forest', 'coinRush', 'small');
  assert.strictEqual(g.zone, null);
  assert.strictEqual(game.zoneInfo(g), null);
  runZone(g, 120);
  CONFIG.SHRINK_ENABLED = false;
  assert.strictEqual(zoneGame('small', 'forest').zone, null);
  CONFIG.SHRINK_ENABLED = true;
  ok('Coin Rush y la opción SHRINK_ENABLED = false no tienen zona');

  // Cuándo empieza: con 8 vivos no hasta SHRINK_AFTER_SECONDS; con 3 vivos y una eliminación, enseguida; con 4 vivos, no.
  g = zoneGame('normal', 'forest', 8);
  assert.strictEqual(runZone(g, CONFIG.SHRINK_AFTER_SECONDS - 1).filter((e) => e.type.startsWith('zone')).length, 0, 'con muchos vivos no hay zona antes de tiempo');
  assert.strictEqual(game.zoneInfo(g), null);
  let ev = runZone(g, 2);
  assert.ok(ev.some((e) => e.type === 'zone_warn' && e.step === 1), 'pasado el tiempo, aviso del primer paso');
  g = zoneGame('normal', 'forest', 4);
  assert.strictEqual(runZone(g, 5).length, 0, 'con 4 vivos todavía no');
  g = zoneGame('normal', 'forest', 3);
  ev = runZone(g, 0.2);
  const warn = ev.find((e) => e.type === 'zone_warn');
  assert.ok(warn && warn.step === 1 && warn.steps === CONFIG.SHRINK_STEPS && warn.seconds === CONFIG.SHRINK_WARN_SECONDS, 'con 3 vivos y una eliminación, aviso inmediato');
  assert.strictEqual(game.zoneInfo(g).n.length, 4, 'durante el aviso el cliente recibe la zona siguiente');
  assert.ok(game.zoneInfo(g).t > 0 && game.zoneInfo(g).t <= CONFIG.SHRINK_WARN_SECONDS);
  const everyone = zoneGame('normal', 'forest', 3, 3);
  assert.strictEqual(runZone(everyone, 5).length, 0, 'sin ninguna eliminación, 3 jugadores no activan la zona');
  ok('empieza con 3 vivos o menos tras una eliminación o a los 90 s, y no antes');

  // Tiempos: el paso 1 a los 6 s del aviso, los demás cada 15 s, hasta el último; después, nada más. Nadie muere por la zona.
  g = zoneGame('normal', 'forest', 3);
  const shrinks = [];
  const t0 = g.time;
  for (let i = 0; i < 20 * 120; i++) {
    for (const e of game.step(g, 0.05).events) if (e.type === 'zone_shrink') shrinks.push({ ...e, at: g.time - t0 });
  }
  assert.strictEqual(shrinks.length, CONFIG.SHRINK_STEPS, 'un evento por paso y ninguno más');
  near(shrinks[0].at, CONFIG.SHRINK_WARN_SECONDS, 0.2, 'primer paso');
  for (let i = 1; i < shrinks.length; i++) near(shrinks[i].at - shrinks[i - 1].at, stepSeconds, 0.2, 'tiempo entre pasos');
  assert.deepStrictEqual(shrinks.map((e) => e.step), [1, 2, 3, 4, 5]);
  assert.strictEqual(alivePlayersCount(g), 3, 'la zona no elimina a nadie');
  assert.strictEqual(game.zoneInfo(g).n, null, 'en la zona mínima ya no hay siguiente');
  ok(`${CONFIG.SHRINK_STEPS} pasos: el primero a los ${CONFIG.SHRINK_WARN_SECONDS} s del aviso y luego cada ${stepSeconds} s; no mata a nadie`);

  // Quien queda fuera se recoloca dentro, vivo, sin que coincida con otro jugador, y no puede volver a salir caminando.
  for (const size of SIZE_NAMES) {
    g = zoneGame(size, 'desert', 3);
    const [a, b, c] = [...g.players.values()].slice(0, 3);
    Object.assign(a, { x: 1.5 * game.TILE, y: 1.5 * game.TILE });   // esquina: la primera en quedar fuera
    Object.assign(b, { x: (g.cols / 2 + 0.5) * game.TILE, y: (g.rows / 2 + 3.5) * game.TILE });
    Object.assign(c, { x: (g.cols - 1.5) * game.TILE, y: (g.rows - 1.5) * game.TILE });
    g.walls = g.walls.map((row, y) => row.map((_, x) => x === 0 || y === 0 || x === g.cols - 1 || y === g.rows - 1));
    g.reachable = g.reachable.filter(([x, y]) => !g.walls[y][x]);
    const beforeB = { x: b.x, y: b.y };
    ev = runZone(g, CONFIG.SHRINK_WARN_SECONDS + 0.2);
    const shrink = ev.find((e) => e.type === 'zone_shrink');
    assert.ok(shrink, `${size}: hay paso`);
    assert.deepStrictEqual(shrink.pushed.sort(), [a.id, c.id].sort(), `${size}: solo se recoloca a los de fuera`);
    for (const p of [a, c]) {
      assert.ok(p.alive, 'no muere');
      assert.ok(p.x - game.RADIUS >= shrink.bounds[0] * game.TILE && p.x + game.RADIUS <= shrink.bounds[2] * game.TILE, `${size}: dentro en x`);
      assert.ok(p.y - game.RADIUS >= shrink.bounds[1] * game.TILE && p.y + game.RADIUS <= shrink.bounds[3] * game.TILE, `${size}: dentro en y`);
    }
    assert.ok(Math.hypot(a.x - c.x, a.y - c.y) >= game.TILE * 2);
    assert.deepStrictEqual({ x: b.x, y: b.y }, beforeB, `${size}: quien ya estaba dentro no se mueve`);
    assert.ok(g.reachable.every(([x, y]) => x >= shrink.bounds[0] && x < shrink.bounds[2] && y >= shrink.bounds[1] && y < shrink.bounds[3]), `${size}: el reparto solo usa casillas de la zona`);
    // Empujar contra el borde izquierdo durante 3 s no saca a nadie de la zona.
    a.input.left = true;
    runZone(g, 3);
    assert.ok(a.x - game.RADIUS >= shrink.bounds[0] * game.TILE - 0.01, `${size}: el borde de la zona se comporta como un muro`);
  }
  ok('quien queda fuera se recoloca dentro de la zona, vivo y sin amontonarse; el borde de la zona es como un muro (3 tamaños)');

  // Los gadgets nuevos caen dentro de la zona (los saltos de estanque usan la misma lista de casillas).
  g = zoneGame('large', 'forest', 3);
  runZone(g, CONFIG.SHRINK_WARN_SECONDS + stepSeconds * (CONFIG.SHRINK_STEPS - 1) + 1);
  assert.strictEqual(g.zone.step, CONFIG.SHRINK_STEPS);
  const b = g.zone.bounds;
  for (let i = 0; i < 30; i++) {
    const pos = center0(g);
    assert.ok(pos.x > b[0] * game.TILE && pos.x < b[2] * game.TILE && pos.y > b[1] * game.TILE && pos.y < b[3] * game.TILE, 'el gadget de repuesto cae en la zona');
  }
  assert.ok(g.reachable.length > 0 && g.reachable.every(([x, y]) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]), 'el reparto usa solo casillas de la zona');
  ok('los gadgets de repuesto y el reparto usan solo la zona final (Grande)');

  // Bots: una partida solo de bots con la zona activa desde el principio no se sale de la zona ni se atasca.
  for (const size of SIZE_NAMES) {
    g = game.createGame(Array.from({ length: 4 }, (_, i) => ({ id: `B${i}`, name: `B${i}`, index: i, bot: true })), 'ruins', 'bomb', size);
    g.outCount = 1;
    const savedStep = CONFIG.SHRINK_STEP_SECONDS;
    CONFIG.SHRINK_STEP_SECONDS = 4;
    g.players.get('B3').alive = false;
    g.players.get('B3').outOrder = 1;
    let over = false;
    for (let i = 0; i < 20 * 90 && !over; i++) {
      over = game.step(g, 0.05).winnerId !== null;
      for (const p of g.players.values()) if (p.alive && g.zone.step > 0) {
        assert.ok(p.x >= g.zone.bounds[0] * game.TILE && p.x <= g.zone.bounds[2] * game.TILE
          && p.y >= g.zone.bounds[1] * game.TILE && p.y <= g.zone.bounds[3] * game.TILE, `${size}: un bot salió de la zona`);
      }
    }
    CONFIG.SHRINK_STEP_SECONDS = savedStep;
    assert.ok(over, `${size}: la partida de bots con zona termina (hay ganador)`);
  }
  ok('partidas de bots con la zona activa terminan con ganador y nadie se sale de la zona (3 tamaños)');
}

const alivePlayersCount = (g) => [...g.players.values()].filter((p) => p.alive).length;
// Una casilla de reparto cualquiera de gadget (como respawnGadget) a través del juego real: coge uno nuevo con un pisotón.
function center0(g) {
  const p = [...g.players.values()].find((q) => q.alive);
  g.gadgets.set(9999, { id: 9999, type: 'boost', x: p.x, y: p.y });
  const { events } = game.step(g, 0.05);
  const added = events.find((e) => e.type === 'gadget').added;
  return { x: added.x, y: added.y };
}

async function testZoneNetwork() {
  const ana = await client();
  const code = (await ask(ana, 'create_room', { name: 'Ana' })).code;
  assert.ok((await ask(ana, 'add_bot')).ok);
  assert.ok((await ask(ana, 'add_bot')).ok);
  const saved = { after: CONFIG.SHRINK_AFTER_SECONDS, warn: CONFIG.SHRINK_WARN_SECONDS, step: CONFIG.SHRINK_STEP_SECONDS };
  Object.assign(CONFIG, { SHRINK_AFTER_SECONDS: 0, SHRINK_WARN_SECONDS: 0.3, SHRINK_STEP_SECONDS: 0.6 });
  const events = [];
  const states = [];
  ana.on('game_event', (e) => events.push(e));
  ana.on('state', (s) => states.push(s));
  const started = once(ana, 'game_start');
  try {
    assert.ok((await ask(ana, 'start_game')).ok);
    const begin = await started;
    assert.strictEqual(begin.zone, null, 'al empezar no hay zona activa');
    await new Promise((r) => setTimeout(r, 1500));
  } finally {
    Object.assign(CONFIG, { SHRINK_AFTER_SECONDS: saved.after, SHRINK_WARN_SECONDS: saved.warn, SHRINK_STEP_SECONDS: saved.step });
  }
  assert.ok(events.some((e) => e.type === 'zone_warn'), 'llega zone_warn');
  assert.ok(events.some((e) => e.type === 'zone_shrink' && Array.isArray(e.bounds) && Array.isArray(e.pushed)), 'llega zone_shrink');
  const withZone = states.filter((s) => s.zone);
  assert.ok(withZone.length > 0 && withZone.every((s) => s.zone.b.length === 4 && s.zone.steps === CONFIG.SHRINK_STEPS), 'el estado lleva la zona');
  assert.ok(withZone.some((s) => s.zone.step >= 1) && withZone.some((s) => s.zone.n !== null), 'el estado lleva el paso actual y la zona siguiente durante el aviso');
  ok('por red: game_start sin zona, y luego zone_warn, zone_shrink y la zona en cada estado');
  ana.close();
  await new Promise((r) => setTimeout(r, 300));
}

// «Aprender a jugar»: una sola orden crea la sala privada con un bot en el mapa pequeño y empieza la partida; la
// primera bomba es para la persona, normal y con TUTORIAL_BOMB_SECONDS; nadie más puede unirse ni mirarla.
async function testTutorialNetwork() {
  const [ana, luis] = await Promise.all([client(), client()]);
  assert.strictEqual((await ask(ana, 'start_tutorial', { name: '' })).error, 'invalid_name');
  const starts = once(ana, 'game_start');
  const res = await ask(ana, 'start_tutorial', { name: 'Ana', theme: 'desert' });
  assert.ok(res.ok && res.code && res.token);
  const begin = await starts;
  assert.strictEqual(begin.tutorial, true);
  assert.strictEqual(begin.mode, 'bomb');
  assert.strictEqual(begin.mapSize, 'small');
  assert.strictEqual(begin.bombSeconds, CONFIG.TUTORIAL_BOMB_SECONDS);
  assert.strictEqual(begin.zone, null, 'sin zona que se encoge');
  assert.strictEqual(begin.players.length, 2);
  let event;
  do event = await once(ana, 'game_event'); while (event.type !== 'bomb');
  assert.strictEqual(event.holder, ana.id, 'la bomba es para la persona');
  assert.strictEqual(event.bombType, 'standard');
  assert.strictEqual((await ask(luis, 'join_room', { name: 'Luis', code: res.code })).error, 'room_not_found');
  assert.strictEqual((await ask(luis, 'spectate_room', { code: res.code })).error, 'room_not_found');
  const open = await (await fetch(`${URL}/api/rooms`)).json();
  assert.ok(!open.rooms.some((r) => r.code === res.code));
  ok(`tutorial: sala privada con un bot en el mapa pequeño, bomba normal de ${CONFIG.TUTORIAL_BOMB_SECONDS} s para la persona, sin zona; nadie más entra ni mira`);
  ana.close();
  luis.close();
  await new Promise((r) => setTimeout(r, 300));
}

// Emotes rápidos: el servidor reparte a la sala solo números de 0 a 3 de jugadores en partida, uno cada 2 s como mucho.
async function testEmotesNetwork() {
  const [ana, eva] = await Promise.all([client(), client()]);
  const code = (await ask(ana, 'create_room', { name: 'Ana' })).code;
  assert.ok((await ask(ana, 'add_bot')).ok);
  const emotesOf = (socket) => {
    const list = [];
    socket.on('game_event', (e) => { if (e.type === 'emote') list.push(e); });
    return list;
  };
  const seenByAna = emotesOf(ana);
  ana.emit('emote', { emote: 1 });                 // en la sala de espera no vale
  const started = once(ana, 'game_start');
  assert.ok((await ask(ana, 'start_game')).ok);
  await started;
  assert.ok((await ask(eva, 'spectate_room', { code })).ok);
  const seenByEva = emotesOf(eva);
  for (const bad of [-1, 4, 1.5, '1', null, undefined]) ana.emit('emote', { emote: bad });
  ana.emit('emote', undefined);
  eva.emit('emote', { emote: 0 });                 // los espectadores no
  await new Promise((r) => setTimeout(r, 200));
  assert.strictEqual(seenByAna.length, 0, 'valores inválidos, en la sala de espera o de un espectador: nada');
  ana.emit('emote', { emote: 2 });
  ana.emit('emote', { emote: 3 });                 // demasiado pronto: se ignora
  await new Promise((r) => setTimeout(r, 300));
  assert.deepStrictEqual(seenByEva, [{ type: 'emote', by: ana.id, emote: 2 }], 'la sala (espectadores incluidos) recibe el emote');
  assert.strictEqual(seenByAna.length, 1, 'el segundo emote antes de 2 s se ignora');
  ok('emotes: solo 0 a 3, de jugadores en partida, uno cada 2 s; los recibe toda la sala');
  ana.close();
  eva.close();
  await new Promise((r) => setTimeout(r, 300));
}

// Rutas de monedas (sesión 49): modo aparte con rutas de plataformas; Coin Rush sigue siendo el de mapa.
function testCoinRoutes() {
  const two = [{ id: 'A', name: 'A', index: 0 }, { id: 'B', name: 'B', index: 1, bot: true }];
  const rush = game.createGame(two, 'forest', 'coinRush');
  assert.strictEqual(rush.route, null, 'Coin Rush se juega en el mapa de casillas');
  assert.ok(rush.walls.length > 0 && rush.coins.size > 0);
  const g = game.createGame(two, 'forest', 'coinRoutes', 'normal', { coinLevel: 3 });
  assert.ok(g.route, 'Rutas de monedas crea una ruta de plataformas');
  assert.strictEqual(g.route.level, 3);
  assert.strictEqual(g.zone, null, 'sin zona que se encoge');
  assert.strictEqual(g.gadgets.size, 0, 'sin gadgets');
  assert.ok(g.coins.size > 0, 'la ruta trae sus monedas');
  assert.strictEqual(game.createGame(two, 'forest', 'coinRoutes', 'normal', { coinLevel: 99 }).route.level, CONFIG.COIN_RUSH_LEVEL_COUNT,
    'una ruta fuera de rango se ajusta a la última');
  assert.ok(game.isCoinMode('coinRoutes') && game.isCoinMode('coinRush') && !game.isCoinMode('bomb') && !game.isCoinMode('hotBomb'));
  // El bot avanza solo por la ruta.
  const bot = g.players.get('B');
  const startX = bot.x;
  for (let i = 0; i < 100; i++) game.step(g, 0.05);
  assert.ok(bot.x > startX + 200, 'el bot avanza por la ruta');
  ok('Rutas de monedas: modo aparte con rutas de plataformas, monedas y sin bomba; Coin Rush conserva el mapa');
  // Sesión 51: el bot se caía en los huecos de 34 px y se atascaba bajo las repisas. Ahora llega a la meta en todas las rutas.
  for (let level = 1; level <= CONFIG.COIN_RUSH_LEVEL_COUNT; level++) {
    const route = game.createGame(two, 'forest', 'coinRoutes', 'normal', { coinLevel: level });
    const b = route.players.get('B');
    let falls = 0;
    for (let t = 0; t < CONFIG.COIN_RUSH_SECONDS && !b.routeFinished; t += 0.05) {
      falls += game.step(route, 0.05).events.filter((e) => e.type === 'route_respawn' && e.by === 'B').length;
    }
    assert.ok(b.routeFinished, `el bot llega a la meta de la ruta ${level}`);
    assert.ok(falls <= 2, `el bot casi no se cae en la ruta ${level} (${falls} caídas)`);
    assert.ok(b.coins > 0, `el bot recoge monedas en la ruta ${level}`);
  }
  ok('Rutas de monedas: el bot llega a la meta en todas las rutas sin caerse ni atascarse bajo las repisas');
}

async function main() {
  CONFIG.RECONNECT_GRACE_SECONDS = 0.2;   // las partes B a E dan por hecho que quien se desconecta sale casi al instante
  console.log('Prueba de Pasa la bomba\n\nA) Reglas del juego');
  testRules();
  testBotRules();
  testMapSizes();
  testZone();
  testTwoBombs();
  testCoinRoutes();
  console.log('\nB) Partida completa por red');
  await testNetwork();
  console.log('\nC) Series al mejor de 3 y de 5');
  await testSeries();
  console.log('\nD) Bots en la sala');
  await testBots();
  console.log('\nE) Tamaño del mapa por red');
  await testMapSizeNetwork();
  console.log('\nF) Reconexión y espectador');
  await testReconnection();
  console.log('\nG) Salas abiertas, partida rápida y ping');
  await testOpenRooms();
  console.log('\nH) Zona segura por red');
  await testZoneNetwork();
  console.log('\nI) Dos bombas por red');
  await testTwoBombsNetwork();
  console.log('\nJ) Tutorial por red');
  await testTutorialNetwork();
  console.log('\nK) Emotes por red');
  await testEmotesNetwork();
  console.log('\nTodo correcto.');
  io.close();
  process.exit(0);
}

setTimeout(() => {
  console.error('\nERROR: la prueba ha tardado más de 2 minutos.');
  process.exit(1);
}, 120000).unref();

main().catch((err) => {
  console.error('\nERROR:', err.stack || err);
  process.exit(1);
});
