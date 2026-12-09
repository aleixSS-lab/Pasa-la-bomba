#!/usr/bin/env node
'use strict';
// Simulación para equilibrar lupas e imanes. Solo Node: usa server/game.js directamente (sin red ni navegador) y juega
// muchas partidas solo con bots, por tamaño de mapa, modo y número de jugadores.
//
// Mide, por partida: cuántos gadgets de cada tipo hay y cuántos se recogen, cuánto dura, qué parte del tiempo de los
// jugadores tienen la lupa o el imán activos, cuántas monedas entran con imán y a cuántos segundos de carrera queda
// de media el gadget más cercano (tiempo que tardaría una persona en ir a por él).
//
// Los bots NO van a por lupas ni imanes (solo a por aceleradores, monedas y a perseguir o huir), así que sus recogidas
// son «por casualidad»: sirven de suelo para comparar valores, no de techo. La columna «a N s» dice cuánto le cuesta a
// una persona que sí los busca.
//
// Uso: node scripts/simular-gadgets.js [--partidas=N] [--semilla=N] [--set=CLAVE=valor,CLAVE=valor] [--modo=bomb|coinRush]
//   --partidas  partidas por combinación tamaño × modo × jugadores (por defecto 12)
//   --semilla   semilla del azar: misma semilla, mismas partidas (por defecto 1)
//   --set       cambia valores de server/config.js solo para esta ejecución (por ejemplo LENS_SECONDS=4,MAGNET_GADGETS=0.9)
//   --jugadores lista de números de jugadores separados por comas (por defecto 2,4,6,8)
//   --json      además de la tabla, escribe el resumen en JSON por la salida
// Es una herramienta de ajuste: no la ejecuta `npm test`. Cuanto más grande el mapa y más jugadores, más tarda.

const CONFIG = require('../server/config');
const game = require('../server/game');

const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
  const [k, ...v] = a.slice(2).split('=');
  return [k, v.length ? v.join('=') : true];
}));
const PARTIDAS = Number(args.partidas) || 12;
const JUGADORES = (args.jugadores || '2,4,6,8').split(',').map(Number);
const MODOS = args.modo ? [args.modo] : ['bomb', 'coinRush'];
const TAMANOS = Object.keys(CONFIG.MAP_SIZES);
const TEMAS = game.MAP_THEMES;
const MAX_SEGUNDOS = 600;   // tope por partida de Pasa la bomba (si nadie gana antes)
const DT = game.TICK_MS / 1000;

if (typeof args.set === 'string') {
  for (const par of args.set.split(',')) {
    const [clave, valor] = par.split('=');
    if (!(clave in CONFIG)) throw new Error(`--set: ${clave} no existe en config.js`);
    CONFIG[clave] = Number(valor);
  }
}

// Azar con semilla (mulberry32): así dos ejecuciones con la misma semilla juegan las mismas partidas.
let estado = (Number(args.semilla) || 1) >>> 0;
Math.random = () => {
  estado = (estado + 0x6d2b79f5) >>> 0;
  let t = estado;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Segundos de carrera, de media, desde una casilla libre al gadget de ese tipo más cercano (anchura sobre la cuadrícula).
function segundosHastaMasCercano(g, tipo) {
  const orígenes = [...g.gadgets.values()].filter((x) => x.type === tipo);
  if (!orígenes.length) return null;
  const dist = new Int32Array(g.cols * g.rows).fill(-1);
  const cola = [];
  for (const o of orígenes) {
    const i = Math.floor(o.y / game.TILE) * g.cols + Math.floor(o.x / game.TILE);
    dist[i] = 0;
    cola.push(i);
  }
  for (let h = 0; h < cola.length; h++) {
    const i = cola[h];
    const x = i % g.cols;
    const y = Math.floor(i / g.cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows || g.walls[ny][nx]) continue;
      const j = ny * g.cols + nx;
      if (dist[j] === -1) { dist[j] = dist[i] + 1; cola.push(j); }
    }
  }
  let suma = 0;
  for (const c of g.reachable) suma += dist[c[1] * g.cols + c[0]];
  return (suma / g.reachable.length) * (game.TILE / game.SPEED);
}

function jugar(modo, tam, n, tema) {
  const lista = Array.from({ length: n }, (_, i) => ({ id: `b${i}`, name: `Bot${i}`, index: i, bot: true }));
  const g = game.createGame(lista, tema, modo, tam);
  const tipoPropio = modo === 'bomb' ? 'lens' : 'magnet';
  const r = {
    libres: g.reachable.length,
    hay: { lens: 0, magnet: 0, swap: 0, double: 0 },
    recogidos: { lens: 0, magnet: 0, swap: 0, double: 0 },
    swapsConCambio: 0,   // intercambios que sí movieron a alguien
    monedasExtra: 0,     // monedas de más que han dado las monedas dobles
    segundosHasta: segundosHastaMasCercano(g, tipoPropio),
    monedasConIman: 0, monedas: 0,
    segundosActivo: 0,   // segundos de jugador con el efecto propio del modo activo
    segundosJugador: 0,
  };
  for (const x of g.gadgets.values()) if (x.type in r.hay) r.hay[x.type]++;
  const campo = modo === 'bomb' ? 'lensUntil' : 'magnetUntil';
  const limite = modo === 'bomb' ? MAX_SEGUNDOS : CONFIG.COIN_RUSH_SECONDS + 5;
  let fin = false;
  while (!fin && g.time < limite) {
    for (const p of g.players.values()) {
      if (!p.alive) continue;
      r.segundosJugador += DT;
      if (g.time < p[campo]) r.segundosActivo += DT;
    }
    const res = game.step(g, DT);
    for (const e of res.events) {
      if (e.type === 'gadget' && e.kind in r.recogidos) r.recogidos[e.kind]++;
      if (e.type === 'coin') { r.monedas++; if (e.magnet) r.monedasConIman++; r.monedasExtra += (e.value || 1) - 1; }
      if (e.type === 'gadget' && e.kind === 'swap' && e.with) r.swapsConCambio++;
    }
    if (res.winnerIds.length) fin = true;
  }
  r.segundos = g.time;
  r.terminada = fin;
  return r;
}

const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const f = (v, d = 1) => v.toFixed(d);
const filas = [];

for (const modo of MODOS) {
  for (const tam of TAMANOS) {
    for (const n of JUGADORES) {
      const partidas = [];
      for (let i = 0; i < PARTIDAS; i++) partidas.push(jugar(modo, tam, n, TEMAS[i % TEMAS.length]));
      const tipo = modo === 'bomb' ? 'lens' : 'magnet';
      const hay = media(partidas.map((r) => r.hay[tipo]));
      const rec = media(partidas.map((r) => r.recogidos[tipo]));
      const seg = media(partidas.map((r) => r.segundos));
      const activo = media(partidas.map((r) => r.segundosActivo)) / Math.max(1e-9, media(partidas.map((r) => r.segundosJugador)));
      const monedas = media(partidas.map((r) => r.monedas));
      const conIman = media(partidas.map((r) => r.monedasConIman));
      filas.push({
        modo, tam, n, tipo, partidas: PARTIDAS, hay, recogidos: rec,
        porJugador: rec / n, segundos: seg, activo,
        terminadas: partidas.filter((r) => r.terminada).length,
        segundosHasta: media(partidas.map((r) => r.segundosHasta).filter((v) => v !== null)),
        monedas, conIman,
        nuevoHay: media(partidas.map((r) => r.hay[modo === 'bomb' ? 'swap' : 'double'])),
        nuevoRec: media(partidas.map((r) => r.recogidos[modo === 'bomb' ? 'swap' : 'double'])),
        conCambio: media(partidas.map((r) => r.swapsConCambio)),
        extra: media(partidas.map((r) => r.monedasExtra)),
        sinNinguno: partidas.filter((r) => r.recogidos[tipo] === 0).length / PARTIDAS,
      });
    }
  }
}

const config = ['LENS_GADGETS', 'LENS_SECONDS', 'MAGNET_GADGETS', 'MAGNET_SECONDS', 'MAGNET_RADIUS']
  .map((k) => `${k}=${CONFIG[k]}`).join(' ');
console.log(`Simulación con bots: ${PARTIDAS} partidas por fila, semilla ${args.semilla || 1}. ${config}\n`);
for (const modo of MODOS) {
  const objeto = modo === 'bomb' ? 'lupa' : 'imán';
  console.log(modo === 'bomb' ? 'PASA LA BOMBA (lupas)' : 'COIN RUSH (imanes)');
  console.log(`tamaño  jug  hay ${objeto}s  recogidas  por jug.  sin ninguna  % activa  a N s  partida (s)  terminadas`
    + (modo === 'coinRush' ? '  monedas  con imán' : ''));
  for (const r of filas.filter((x) => x.modo === modo)) {
    console.log(`${r.tam.padEnd(7)} ${String(r.n).padStart(3)}  ${f(r.hay).padStart(8)}  ${f(r.recogidos).padStart(9)}  ${f(r.porJugador, 2).padStart(8)}  `
      + `${f(r.sinNinguno * 100, 0).padStart(9)} %  ${f(r.activo * 100).padStart(7)}  ${f(r.segundosHasta).padStart(5)}  `
      + `${f(r.segundos).padStart(11)}  ${String(r.terminadas).padStart(4)}/${r.partidas}`
      + (modo === 'coinRush' ? `  ${f(r.monedas, 0).padStart(7)}  ${f(r.conIman, 1).padStart(8)}` : ''));
  }
  console.log('');
}
// Los dos gadgets nuevos (intercambio en Pasa la bomba, moneda doble en Coin Rush). Igual que con lupas e imanes, los bots
// no los buscan (salvo la moneda doble a 5 casillas o menos), así que las recogidas son un suelo.
console.log(`NUEVOS: SWAP_GADGETS=${CONFIG.SWAP_GADGETS} SWAP_IMMUNITY=${CONFIG.SWAP_IMMUNITY} DOUBLE_GADGETS=${CONFIG.DOUBLE_GADGETS} DOUBLE_SECONDS=${CONFIG.DOUBLE_SECONDS}`);
for (const modo of MODOS) {
  console.log(modo === 'bomb' ? 'PASA LA BOMBA (intercambios)' : 'COIN RUSH (monedas dobles)');
  console.log('tamaño  jug  hay  recogidos  por jug.' + (modo === 'bomb' ? '  con cambio' : '  monedas extra  % de más'));
  for (const r of filas.filter((x) => x.modo === modo)) {
    console.log(`${r.tam.padEnd(7)} ${String(r.n).padStart(3)}  ${f(r.nuevoHay).padStart(3)}  ${f(r.nuevoRec).padStart(9)}  ${f(r.nuevoRec / r.n, 2).padStart(8)}`
      + (modo === 'bomb' ? `  ${f(r.conCambio).padStart(10)}` : `  ${f(r.extra).padStart(13)}  ${f((r.extra / Math.max(1, r.monedas - r.extra)) * 100).padStart(7)}`));
  }
  console.log('');
}
if (args.json) console.log(JSON.stringify(filas));
