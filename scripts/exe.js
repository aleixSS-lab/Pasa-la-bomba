// Punto de entrada de la versión .exe (Windows). Lo empaqueta @yao-pkg/pkg con `npm run empaquetar`.
// Arranca el mismo servidor de siempre, enseña las direcciones para jugar y abre el navegador.
// No depende de ninguna librería nueva: solo Node y el servidor del juego.
const { spawn } = require('child_process');
const net = require('net');
const { start, lanAddresses } = require('../server/index.js');

const PORT = Number(process.env.PORT) || 3000;

// Abre una dirección en el navegador predeterminado. Si falla, no pasa nada: la dirección ya está en pantalla.
function openBrowser(url) {
  try {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]]
      : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(cmd, args, { stdio: 'ignore', detached: true, windowsVerbatimArguments: true }).on('error', () => {}).unref();
  } catch (e) { /* sin navegador: se juega con la dirección de la pantalla */ }
}

// Si algo falla al arrancar, la ventana no debe cerrarse sola sin dejar leer el motivo.
function esperarYSalir(codigo) {
  console.log('\nPulsa Intro para cerrar esta ventana.');
  process.stdin.resume();
  process.stdin.once('data', () => process.exit(codigo));
}

// Se comprueba el puerto antes de arrancar: el error de «puerto ocupado» de listen() lo relanza
// Socket.IO sin que se pueda atrapar, y la ventana se cerraría sola sin explicar nada.
function comprobarPuerto(port) {
  return new Promise((resolve) => {
    const sonda = net.createServer();
    sonda.once('error', (err) => resolve(err));
    sonda.once('listening', () => sonda.close(() => resolve(null)));
    sonda.listen(port);
  });
}

comprobarPuerto(PORT).then((err) => {
  if (!err) return start(PORT).then(arrancado);
  if (err.code === 'EADDRINUSE') {
    console.log(`\nEl puerto ${PORT} ya está ocupado: seguramente Pasa la bomba ya está abierto en otra ventana.`);
    console.log(`Ciérrala, o abre http://localhost:${PORT} si ya la tienes en marcha.`);
    console.log('Para usar otro puerto, abre una ventana de cmd en la carpeta del juego y escribe:  set PORT=3001  y después el nombre del .exe.');
  } else {
    console.log(`\nNo se ha podido arrancar el servidor: ${err.message}`);
  }
  esperarYSalir(1);
});

function arrancado() {
  const local = `http://localhost:${PORT}`;
  console.log('\nPasa la bomba en marcha:');
  console.log(`  En este ordenador:  ${local}`);
  const lan = lanAddresses();
  for (const address of lan) console.log(`  En la red local:    http://${address}:${PORT}   <- esta es la que han de escribir los demás jugadores`);
  if (!lan.length) console.log('  No se ha encontrado red local: solo se puede jugar en este ordenador.');
  console.log('\nSi otro PC no puede entrar, el cortafuegos de Windows está bloqueando el juego:');
  console.log('cuando Windows lo pregunte, permite el acceso en redes privadas.');
  console.log('\nSe abre el navegador. Para parar el juego, cierra esta ventana o pulsa Ctrl+C.\n');
  if (!process.env.NO_BROWSER) openBrowser(local);
}
