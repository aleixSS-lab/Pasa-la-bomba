'use strict';
// Prueba de la versión .exe sin construir el .exe: arranca el punto de entrada (scripts/exe.js) como
// proceso aparte, desde una carpeta de trabajo vacía y con el cliente en OTRA carpeta (PUBLIC_DIR), y
// comprueba que sirve esos archivos, que enseña la dirección y que avisa si el puerto está ocupado.
// Lo que no se prueba aquí (porque exige Windows y red) está en el README: construir y abrir el .exe.
// Uso: npm test (se ejecuta al final) o node test/exe.js

const assert = require('assert');
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');

const ok = (text) => console.log(`  ✓ ${text}`);
const ENTRADA = path.join(__dirname, '..', 'scripts', 'exe.js');

function puertoLibre() {
  return new Promise((resolve) => {
    const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

function pedir(port, ruta) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: ruta }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

// Lanza la entrada y espera a que escriba «en marcha» con la dirección local (o a que termine). La salida llega a trozos:
// esperar solo a «en marcha» hacía que a veces se comprobara antes de que llegara la línea con la dirección.
function lanzar(env, cwd) {
  const proc = spawn(process.execPath, [ENTRADA], { cwd, env: { ...process.env, NO_BROWSER: '1', ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
  let salida = '';
  proc.stdout.on('data', (c) => { salida += c; });
  proc.stderr.on('data', (c) => { salida += c; });
  const listo = new Promise((resolve) => {
    const t = setInterval(() => { if (/en marcha[\s\S]*http:\/\/localhost:\d+|ocupado|No se ha podido/.test(salida)) { clearInterval(t); resolve(); } }, 50);
    proc.once('exit', () => { clearInterval(t); resolve(); });
  });
  return { proc, listo, salida: () => salida };
}

// Cierra el proceso y espera a que termine de verdad: en Windows, mientras no ha terminado,
// su carpeta de trabajo sigue ocupada y no se puede borrar (EPERM).
function cerrar(proc) {
  if (proc.exitCode !== null || proc.signalCode !== null) return Promise.resolve();
  return new Promise((resolve) => { proc.once('exit', resolve); proc.kill(); });
}

async function main() {
  console.log('G) Versión .exe (punto de entrada y carpeta del cliente configurable)');
  const trabajo = fs.mkdtempSync(path.join(os.tmpdir(), 'pasa-exe-'));
  const recursos = path.join(trabajo, 'recursos');
  fs.mkdirSync(path.join(recursos, 'css'), { recursive: true });
  fs.writeFileSync(path.join(recursos, 'index.html'), '<!doctype html><title>CARPETA-DE-PRUEBA</title>');
  fs.writeFileSync(path.join(recursos, 'css', 'style.css'), 'body{}');

  const port = await puertoLibre();
  const a = lanzar({ PORT: String(port), PUBLIC_DIR: recursos }, trabajo);
  try {
    await a.listo;
    assert.ok(/en marcha/.test(a.salida()), `no arrancó: ${a.salida()}`);
    assert.ok(a.salida().includes(`http://localhost:${port}`), 'no enseña la dirección local');
    ok('arranca desde una carpeta de trabajo vacía y enseña la dirección local');

    const index = await pedir(port, '/');
    assert.strictEqual(index.status, 200);
    assert.ok(index.body.includes('CARPETA-DE-PRUEBA'), 'no sirve el index.html de PUBLIC_DIR');
    assert.strictEqual((await pedir(port, '/css/style.css')).status, 200);
    ok('sirve el cliente desde PUBLIC_DIR, no desde __dirname');

    const lan = JSON.parse((await pedir(port, '/api/lan')).body);
    assert.strictEqual(lan.port, port);
    for (const address of lan.addresses) assert.ok(a.salida().includes(`http://${address}:${port}`), `falta la IP ${address} en pantalla`);
    ok('la ventana muestra todas las IP de la red local que da /api/lan');

    const b = lanzar({ PORT: String(port), PUBLIC_DIR: recursos }, trabajo);
    await b.listo;
    assert.ok(/ocupado/.test(b.salida()), `no avisa del puerto ocupado: ${b.salida()}`);
    await cerrar(b.proc);
    ok('si el puerto está ocupado lo explica en vez de cerrarse con un error');
  } finally {
    await cerrar(a.proc);
    // Por si Windows tarda un instante más en soltar la carpeta, el borrado se reintenta.
    fs.rmSync(trabajo, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }

  // El servidor sin PUBLIC_DIR sigue sirviendo el cliente de siempre.
  const port2 = await puertoLibre();
  const c = lanzar({ PORT: String(port2), PUBLIC_DIR: '' }, os.tmpdir());
  try {
    await c.listo;
    const index = await pedir(port2, '/');
    assert.ok(index.body.includes('Pasa la bomba'), 'sin PUBLIC_DIR no sirve public/');
    ok('sin PUBLIC_DIR sirve la carpeta public/ del proyecto');
  } finally {
    c.proc.kill();
  }

  // Configuración de empaquetado: sin esto el .exe saldría sin el cliente.
  const pkg = require('../package.json');
  assert.ok(pkg.pkg.assets.includes('public/**/*'), 'falta public/**/* en pkg.assets');
  // socket.io lee su cliente (/socket.io/socket.io.js) con una ruta que pkg no detecta: sin esto, el
  // .exe arranca pero el navegador no puede conectar (se vio al construirlo en la sesión 42).
  assert.ok(pkg.pkg.assets.includes('node_modules/socket.io/client-dist/*.js'), 'falta el cliente de socket.io en pkg.assets');
  assert.strictEqual(pkg.bin, 'scripts/exe.js');
  assert.ok(pkg.scripts.empaquetar && pkg.devDependencies['@yao-pkg/pkg']);
  ok('package.json incluye el cliente (y el de socket.io) en el .exe y el script empaquetar');

  console.log('Versión .exe: todo correcto');
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
