#!/usr/bin/env node
// Comandos comunes para agentes (Claude, Codex u otro): hacen las tareas rutinarias de CLAUDE.md
// con las comprobaciones puestas, para no tener que pedir permiso por cada comando suelto.
// Solo usa Node y git. Nunca toca main, nunca fuerza, y subir/fusionar exigen --si (el «sí» del usuario).
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PREFIJOS = ['view', 'game', 'net', 'fix', 'docs', 'test'];
const [cmd, ...args] = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const pos = args.filter((a) => !a.startsWith('--'));

function git(...a) {
  return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
function gitOk(...a) {
  try { git(...a); return true; } catch { return false; }
}
function parar(msg) { console.error('NO: ' + msg); process.exit(1); }
function actual() { return git('rev-parse', '--abbrev-ref', 'HEAD'); }
function limpio() { return git('status', '--porcelain') === ''; }
function pedirSi(que) {
  if (!flags.has('--si')) parar(`${que} necesita el «sí» del usuario en esta conversación. Pregunta primero y repite el comando con --si.`);
}

// Comprueba, sin tocar nada, si la rama actual chocaría con origin/main. Devuelve { estado, archivos }:
// 'al-dia' (ya contiene main), 'limpio' (main avanzó pero se fusionaría sin conflictos), 'conflicto' o 'desconocido'.
function conflictosConMain() {
  try { git('fetch', 'origin', 'main', '--quiet'); } catch { /* sin red: se usa el último origin/main conocido */ }
  if (!gitOk('rev-parse', '--verify', 'origin/main')) return { estado: 'desconocido', archivos: [] };
  if (gitOk('merge-base', '--is-ancestor', 'origin/main', 'HEAD')) return { estado: 'al-dia', archivos: [] };
  // Git >= 2.38: fusión de prueba que no toca el árbol de trabajo (código 1 = conflictos, 129 = no soportado).
  const nuevo = spawnSync('git', ['merge-tree', '--write-tree', '--name-only', 'HEAD', 'origin/main'], { cwd: ROOT, encoding: 'utf8' });
  if (nuevo.status === 0) return { estado: 'limpio', archivos: [] };
  if (nuevo.status === 1) {
    const lineas = nuevo.stdout.split('\n').slice(1).filter(Boolean);
    return { estado: 'conflicto', archivos: [...new Set(lineas.filter((l) => !l.startsWith('Auto-merging') && !l.startsWith('CONFLICT')))] };
  }
  // Git más antiguo: fusión de prueba clásica; hay conflicto si aparecen marcas.
  const base = git('merge-base', 'HEAD', 'origin/main');
  const viejo = spawnSync('git', ['merge-tree', base, 'HEAD', 'origin/main'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (viejo.status !== 0) return { estado: 'desconocido', archivos: [] };
  const hay = /^\+?<<<<<<< /m.test(viejo.stdout);
  return { estado: hay ? 'conflicto' : 'limpio', archivos: [] };
}

function exigirSinConflictos() {
  const c = conflictosConMain();
  if (c.estado === 'conflicto') parar('esta rama choca con main' + (c.archivos.length ? ' en: ' + c.archivos.join(', ') : '') + '. No se sube. Ponla al día con git merge origin/main, resuelve los conflictos con el usuario y repite (FUSION.md, sección 0).');
  if (c.estado === 'desconocido') parar('no puedo comprobar si choca con main (no hay origin/main). Pide al usuario un git pull y repite (FUSION.md, sección 0).');
  console.log(c.estado === 'al-dia' ? 'Sin conflictos: la rama contiene lo último de main.' : 'Sin conflictos, pero main ha avanzado: conviene git merge origin/main antes de fusionar.');
}

const comandos = {
  estado() {
    try { git('fetch', '--all', '--quiet'); } catch { console.log('(aviso: no se pudo hacer git fetch; pide al alumno un git pull y no supongas que estás al día)'); }
    console.log('Rama actual:', actual());
    console.log(git('status', '-sb'));
    console.log('\nÚltimos commits de main:\n' + git('log', '--oneline', '-5', 'main'));
    const sin = git('branch', '-a', '--no-merged', 'main').split('\n').map((s) => s.trim()).filter(Boolean);
    console.log('\nRamas sin fusionar en main:' + (sin.length ? '\n  ' + sin.join('\n  ') : ' ninguna'));
    for (const f of ['.subir-ahora', '.fusionar-main']) if (fs.existsSync(path.join(ROOT, f))) console.log(`\nAVISO: existe ${f} (petición pendiente)`);
    const log = path.join(ROOT, 'autosubida.log');
    if (fs.existsSync(log)) console.log('\nautosubida.log (final):\n' + fs.readFileSync(log, 'utf8').trim().split('\n').slice(-5).join('\n'));
  },

  // rama <prefijo-nombre>   (siempre desde main actualizado: regla de Aleix, sesión 27)
  rama() {
    const [nombre, otra] = pos;
    if (otra && otra !== 'main' && otra !== 'origin/main') parar('las ramas salen siempre de main (CLAUDE.md 6.3), no de «' + otra + '». Si necesitas algo de una rama sin fusionar, pregunta al usuario: primero se fusiona en main.');
    const re = new RegExp(`^(${PREFIJOS.join('|')})(-[a-z0-9]+){1,4}$`);
    if (!nombre || !re.test(nombre)) parar(`nombre de rama no válido. Usa prefijo (${PREFIJOS.join(', ')}) + 1 a 4 palabras en minúsculas sin tildes, separadas por guiones.`);
    if (gitOk('rev-parse', '--verify', nombre)) parar(`la rama ${nombre} ya existe.`);
    if (!limpio()) parar('hay cambios sin commit. Avisa al usuario antes de cambiar de rama.');
    try { git('fetch', 'origin', 'main', '--quiet'); } catch { console.log('(aviso: no se pudo traer main de GitHub; se usa el último que se conoce)'); }
    const base = gitOk('rev-parse', '--verify', 'origin/main') ? 'origin/main' : 'main';
    git('checkout', '--no-track', '-b', nombre, base);
    console.log(`Rama ${nombre} creada a partir de ${base}.`);
  },

  // subir --si : pide a la tarea de Windows que suba la rama actual
  subir() {
    const b = actual();
    if (b === 'main') parar('main nunca se sube desde aquí.');
    if (!limpio()) parar('hay cambios sin commit: haz commit antes de subir.');
    exigirSinConflictos();
    pedirSi('Subir a GitHub');
    fs.writeFileSync(path.join(ROOT, '.subir-ahora'), '');
    console.log(`Creado .subir-ahora para ${b}. En menos de un minuto debe desaparecer y autosubida.log dirá «Subida ${b}».`);
  },

  // fusionar <rama> --si --navegador-ok --docs-ok
  fusionar() {
    const [rama] = pos;
    if (!rama || rama === 'main') parar('indica la rama que se fusiona en main.');
    if (!gitOk('rev-parse', '--verify', rama)) parar(`no existe la rama ${rama}.`);
    if (!limpio()) parar('hay cambios sin commit (FUSION.md, comprobación 4).');
    let remota;
    try { remota = git('rev-parse', 'origin/' + rama); } catch { parar(`la rama ${rama} no está subida a GitHub.`); }
    if (remota !== git('rev-parse', rama)) parar('la rama local y la de GitHub no coinciden: súbela primero.');
    if (!gitOk('merge-base', '--is-ancestor', 'origin/main', rama)) parar('la rama no contiene todo lo de main: haz git merge origin/main en la rama y repite las comprobaciones.');
    if (!flags.has('--navegador-ok')) parar('falta la prueba en el navegador con dos jugadores (FUSION.md, comprobación 2). Hazla y repite con --navegador-ok.');
    if (!flags.has('--docs-ok')) parar('falta confirmar la documentación al día (FUSION.md, comprobación 3). Repítelo con --docs-ok.');
    console.log('Ejecutando npm test…');
    const t = spawnSync('npm', ['test'], { cwd: ROOT, stdio: 'inherit', shell: true });
    if (t.status !== 0) parar('npm test falla.');
    console.log('\nLas 4 comprobaciones previas están hechas. Commits que entrarían en main:\n' + git('log', '--oneline', 'origin/main..' + rama));
    pedirSi('Fusionar en main');
    fs.writeFileSync(path.join(ROOT, '.fusionar-main'), rama);
    console.log(`\nCreado .fusionar-main con «${rama}». Después: ls-remote, web de Render y avisar al otro coautor (FUSION.md, sección 4).`);
  },

  // conflictos : ¿choca la rama actual con main? (no cambia nada)
  conflictos() {
    exigirSinConflictos();
  },

  // probar : npm test
  probar() {
    const t = spawnSync('npm', ['test'], { cwd: ROOT, stdio: 'inherit', shell: true });
    process.exit(t.status === 0 ? 0 : 1);
  },

  // start [--parar] : arranca el servidor (npm start) en segundo plano en http://localhost:3000
  // Para jugar con otras personas: start.bat (túnel) o la web de Render.
  async start() {
    const pidFile = path.join(ROOT, '.servidor.pid');
    const port = process.env.PORT || 3000;
    if (flags.has('--parar')) {
      if (!fs.existsSync(pidFile)) return console.log('No hay servidor arrancado desde aquí.');
      try { process.kill(+fs.readFileSync(pidFile, 'utf8')); console.log('Servidor parado.'); } catch { console.log('El servidor ya no estaba en marcha.'); }
      return fs.unlinkSync(pidFile);
    }
    const responde = () => new Promise((ok) => {
      http.get({ host: '127.0.0.1', port, path: '/', timeout: 1000 }, (r) => { r.resume(); ok(r.statusCode === 200); }).on('error', () => ok(false)).on('timeout', function () { this.destroy(); ok(false); });
    });
    if (await responde()) return console.log(`Ya hay un servidor en http://localhost:${port}`);
    if (!fs.existsSync(path.join(ROOT, 'node_modules'))) parar('faltan las dependencias: pide al usuario probar.bat (el entorno de la IA no puede hacer npm install).');
    const log = fs.openSync(path.join(ROOT, 'servidor.log'), 'w');
    const hijo = require('child_process').spawn(process.execPath, ['server/index.js'], { cwd: ROOT, detached: true, stdio: ['ignore', log, log] });
    hijo.unref();
    fs.writeFileSync(pidFile, String(hijo.pid));
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (await responde()) return console.log(`Servidor en marcha: http://localhost:${port} (pararlo: npm run agente -- start --parar). Para jugar con otras personas: start.bat o la web de Render.`);
    }
    parar('el servidor no responde; mira servidor.log.');
  },

  // diario : número de la siguiente sesión y plantilla de entrada
  diario() {
    const txt = fs.readFileSync(path.join(ROOT, 'DIARIO.md'), 'utf8');
    const n = Math.max(0, ...[...txt.matchAll(/^## Sesión (\d+)/gm)].map((m) => +m[1])) + 1;
    const hoy = new Date().toISOString().slice(0, 10);
    console.log(`## Sesión ${n} — ${hoy} — Título corto

**Autor:** 
**Herramienta:** 

**Qué se pidió:** 

**Qué se hizo:**

**Decisiones y por qué:**

**Qué falló y cómo se arregló:**

**Pendiente de investigar por el alumno:** 

**Siguiente paso:** `);
  },
};

if (!comandos[cmd]) {
  console.log('Uso: node scripts/agente.js <estado | conflictos | probar | start [--parar] | rama <nombre> | subir --si | fusionar <rama> --si --navegador-ok --docs-ok | diario>');
  process.exit(cmd ? 1 : 0);
}
Promise.resolve(comandos[cmd]()).catch((e) => parar(e.message));
