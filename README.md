# 💣 Pasa la bomba

Juego web multijugador *hyper-casual* para el **DevChallenge3**. De 2 a 8 jugadores, cada uno desde su ordenador y su navegador, comparten un mapa 2D generado al azar. Alguien lleva una bomba a punto de estallar y tiene que pasársela a otro antes de que explote. Gana el último que quede en pie.

Todo el proyecto se ha desarrollado con agentes de IA (Claude y Codex/ChatGPT). Cómo se hizo, qué se pidió y qué falló está en **[DIARIO.md](DIARIO.md)**.

## Jugar ahora

**[https://pasa-la-bomba-0db0.onrender.com](https://pasa-la-bomba-0db0.onrender.com)**

Abre el enlace, crea una sala y pasa el enlace de invitación a los demás. Si es tu primera vez, **«Aprender a jugar»** abre una partida de práctica contra un bot con los pasos marcados (moverse, esprintar, pisar un gadget y pasar la bomba). Si refrescas la página (o se corta la conexión unos segundos), vuelves a la misma sala y a tu sitio en la partida. También se puede **mirar una partida en curso como espectador** (botón de la portada o enlace con `?sala=XXXX&espectador=1`). Para proyectarla en clase, `?sala=XXXX&proyector=1`: la cámara sigue sola al portador de la bomba (o a quien va primero en Coin Rush), sin leyenda y con botón de pantalla completa. Al acabar una partida de Pasa la bomba se ve la última explosión a cámara lenta antes de los resultados (se salta con Escape). Está alojado gratis en Render: si nadie ha jugado en los últimos 15 minutos, la primera carga tarda alrededor de un minuto mientras el servidor se despierta. Si se reinicia, las salas abiertas se pierden.

## Cómo se juega

1. Escribe un apodo y **crea una sala**, eligiendo uno de los cinco mapas pixel art con ambientes por capas (bosque, desierto, ruinas de cristales, playa o jungla), o **únete** con un código de 4 letras (o con el enlace de invitación). También puedes unirte desde la lista de **salas abiertas** o pulsar **Partida rápida** (entra en una sala abierta o crea una). Las salas son privadas salvo que el máster marque «Sala pública»; junto a cada apodo se ve el **ping** (barras y milisegundos).
2. En la sala de espera, el máster puede cambiar el mapa, su **tamaño** (pequeño 24×18, normal 40×30 o grande 60×45; los gadgets y las monedas se reparten según el espacio libre), el modo y el **formato** (partida única, al mejor de 3 o al mejor de 5); cada jugador puede escoger una figura geométrica y su color. El máster puede añadir **bots** (jugadores controlados por el servidor, hasta completar 8) para jugar con menos gente o probar el juego solo; basta una persona y un bot para empezar. El máster inicia la partida cuando estén todos listos. En una serie, el máster pulsa «Siguiente ronda» al acabar cada una y gana quien llegue primero a 2 victorias (al mejor de 3) o a 3 (al mejor de 5). Al volver a la sala se puede cambiar el formato.
3. Tras una cuenta atrás, un jugador al azar recibe la **bomba**. Su temporizador no se reinicia al pasarla.
4. Quien la lleva corre un poco más, pero **no ve el minimapa**. Para pasarla, **toca a otro jugador**. Quien la acaba de pasar es inmune un instante, y quien la recibe se queda parado un momento, para que no se la devuelvan sin parar.
5. Los **estanques** del mapa te teletransportan a una zona lejana y despejada.
6. Cuando la bomba explota, su portador queda **eliminado** y pasa a ser espectador. Poco después, otro jugador vivo recibe una bomba nueva. Con **6 o más jugadores** hay **dos bombas a la vez**, cada una con su cuenta atrás y su portador (nadie lleva las dos).
7. Pulsa **Espacio** para esprintar: vas mucho más rápido un momento y después tiene que recargarse.
8. **La zona segura se encoge** cuando quedan pocos jugadores (o pasa mucho tiempo): avisa unos segundos antes, lo de fuera se marca con rayas y, si te pilla fuera, no mueres: te recolocan dentro.
9. **Gana el último vivo.** También puedes elegir **Bomba caliente** (las mismas reglas, pero cada vez que alguien pasa la bomba le quita un segundo, sin bajar de dos) o **Coin Rush**: recoge monedas durante 90 segundos; gana quien consiga más.

En el modo de bomba pueden aparecer cuatro variantes: estándar, congelada (ralentiza a quienes están cerca), explosiva (radio mayor) y misteriosa (su efecto se revela al explotar). Al final se muestra la clasificación, estadísticas de cada jugador y premios especiales. Al volver a la sala de espera, una tabla suma las partidas, victorias, veces eliminado y monedas de cada jugador en esa sala (se borra al cerrarla).

Gadgets repartidos por el mapa (al pisarlos se gastan y reaparecen en otro sitio):

| Gadget | Efecto |
|---|---|
| Trampa de oso | Te deja inmóvil un momento |
| Chicle | Te frena a la mitad de velocidad durante unos segundos |
| Acelerador | Te hace más rápido durante unos segundos |
| Imán (solo Coin Rush) | Unos segundos recogiendo solas todas las monedas que tengas cerca |
| Lupa (solo Pasa la bomba) | Unos segundos viendo dónde están todos: flechas en el borde de la pantalla y minimapa, aunque lleves la bomba |
| Hielo | Unos segundos patinando: sigues deslizándote al soltar las teclas y cuesta girar y frenar |
| Escudo (solo Pasa la bomba) | Unos segundos en los que nadie puede pasarte la bomba (tú sí puedes pasarla) |
| Reloj (solo Pasa la bomba) | Si lo pisa quien lleva la bomba, esta tarda 2,5 s más en explotar; si lo pisa otro jugador, explota 0,5 s antes |
| Intercambio (solo Pasa la bomba) | Cambias de sitio con un jugador al azar que no lleve bomba; durante 1 s ninguno de los dos puede recibirla |
| Moneda doble (solo Coin Rush) | Durante unos segundos, cada moneda que recojas vale 2 |
| Niebla (solo Pasa la bomba) | Unos segundos en los que los demás no te ven, ni en el mapa ni en el minimapa (si llevas una bomba, se te ve igual) |
| Salto | Se guarda al pisarlo; con la tecla **E** te lanza unas casillas hacia donde te mueves, por encima de muros y obstáculos |

Si quien lleva una bomba queda fuera de tu pantalla, una flecha roja con una bomba y la etiqueta «Bomba: nombre» lo señala en el borde (una por cada portador). La mecha del dibujo de la bomba se acorta según pasa el tiempo y en los últimos 5 segundos se pone roja y parpadea (con la preferencia del sistema «reducir movimiento» no parpadea: queda fija, roja y con la chispa grande).

Los tiempos y multiplicadores exactos están en [`server/config.js`](server/config.js) y se pueden ajustar.

Las explosiones sueltan chispas del color de la bomba (azules la congelante, naranjas la explosiva, doradas la normal) y la pantalla tiembla un instante. Si te molesta, marca «Reducir efectos» en «Ajustes de accesibilidad» (también se apagan con la preferencia del sistema «reducir movimiento»).

### Controles

| Acción | Tecla |
|---|---|
| Moverse | **WASD** o **flechas** (se pueden cambiar en «Ajustes de accesibilidad») |
| Esprint (con recarga) | **Espacio** |
| Lanzar el salto guardado | **E** (se puede cambiar en «Ajustes de accesibilidad») |
| Emotes rápidos (😀 😱 😡 👍, 2 s sobre tu figura) | **1**, **2**, **3** y **4** |
| Menús y sala de espera | **Tab** y **Enter** |

## Cómo arrancarlo en tu ordenador

No hace falta para jugar (usa el enlace de arriba), pero sirve como plan B o para desarrollar. Necesitas [Node.js](https://nodejs.org) 18 o superior. El servidor corre en un único ordenador; los demás jugadores solo necesitan un navegador.

### En Windows, con doble clic

| Archivo | Qué hace |
|---|---|
| `probar.bat` | Instala las dependencias y ejecuta la prueba automática. Deja el resultado en `prueba.log`. |
| `start.bat` | Arranca el servidor y, si está instalado `cloudflared`, el túnel para jugar por internet. Muestra la dirección que hay que compartir. |
| `empaquetar.bat` | Genera la versión `.exe` (`dist\pasa-la-bomba.exe`). Ver «Versión .exe» más abajo. |
| `instalar-autosubida.bat` | Para quien desarrolla (una vez por ordenador): permite que los agentes de IA suban los cambios a GitHub cuando les dices que sí, sin clics. Nunca sube `main`. También pone al día con `main` las ramas sin fusionar que se quedan atrás. `quitar-autosubida.bat` lo quita. |

### Desde la terminal

```
npm install     instala las dependencias (solo la primera vez)
npm start       arranca el servidor en http://localhost:3000
npm test        comprueba las reglas y simula una partida con 3 jugadores (unos 10 s)
```

### Cómo se conectan los demás jugadores

- **Mismo ordenador:** `http://localhost:3000` (solo sirve para probar).
- **Misma red WiFi:** `http://IP-del-servidor:3000`. La IP aparece en la consola al arrancar. Si otro PC no puede entrar, permite Node.js en el Firewall de Windows. Algunas redes de centros educativos aíslan los dispositivos entre sí; en ese caso, usa el túnel.
- **Por internet:** instala `cloudflared` gratis (`winget install --id Cloudflare.cloudflared`) y ejecuta `start.bat`. Comparte la dirección `https://….trycloudflare.com` que aparece; cambia cada vez que se arranca.

### Versión .exe (Windows, sin instalar Node.js)

Además de la web hay una versión que se abre con doble clic en un PC con Windows de 64 bits **sin Node.js**: es el mismo servidor y el mismo cliente empaquetados en un solo archivo, `pasa-la-bomba.exe`. Al abrirlo, la ventana negra muestra la dirección del juego en este PC y la de la red local (la que han de escribir los demás jugadores) y se abre el navegador en `http://localhost:3000`.

**Generarlo** (una vez, en un PC con Windows, [Node.js](https://nodejs.org) 22 o superior e internet):

1. Doble clic en `empaquetar.bat` (o `npm install` y `npm run empaquetar` en la terminal).
2. La primera vez tarda unos minutos: instala `@yao-pkg/pkg` y descarga el Node base del `.exe`.
3. El resultado es `dist\pasa-la-bomba.exe` (unos 60-90 MB). `dist\` no se sube a GitHub.

**Usarlo:** copia el `.exe` donde quieras y ábrelo. Windows preguntará por el cortafuegos: permite el acceso en redes privadas, o los demás jugadores no podrán entrar. Para parar el juego, cierra la ventana negra. Si el puerto 3000 está ocupado (otra ventana del juego abierta), lo dice y no arranca; para otro puerto, abre `cmd` en su carpeta y escribe `set PORT=3001` y luego el nombre del `.exe`.

**Cómo funciona:** [`@yao-pkg/pkg`](https://github.com/yao-pkg/pkg) mete en el `.exe` un Node.js, el código del servidor y la carpeta `public/` y el cliente de Socket.IO (`pkg.assets` en `package.json`); el punto de entrada es `scripts/exe.js`. La carpeta del cliente se puede cambiar con la variable `PUBLIC_DIR`. Las razones de esta herramienta están en el `DIARIO.md`.

**Limitaciones:** el `.exe` no está firmado, así que SmartScreen o el antivirus pueden avisar («Windows protegió su PC»: Más información → Ejecutar de todos modos). No incluye el túnel de `cloudflared`; para jugar por internet sigue valiendo la web de Render o `start.bat`.

## API

El servidor gestiona las partidas y devuelve el resultado:

```
GET /api/games/:codigo
```

```json
{
  "id": "KQPR",
  "status": "finished",
  "mode": "bomb",
  "theme": "forest",
  "mapSize": "normal",
  "bombSeconds": 30,
  "modeSeconds": 90,
  "players": [
    { "name": "Luis",  "bot": false, "place": 1, "eliminated": false },
    { "name": "Ana",   "bot": false, "place": 2, "eliminated": true },
    { "name": "Bot 1", "bot": true,  "place": 3, "eliminated": true }
  ],
  "eliminationOrder": ["Bot 1", "Ana"],
  "winner": "Luis",
  "winners": ["Luis"],
  "statistics": [
    { "name": "Luis", "survivalTime": 42.5, "boosts": 2, "teleports": 1,
      "traps": 0, "eliminations": 1, "bombsPassed": 2, "bombsReceived": 1,
      "distance": 86, "coins": 0, "wins": 1 }
  ],
  "awards": [{ "key": "fastest", "player": "Luis" }],
  "series": {
    "best": 3, "round": 2, "needed": 2, "over": true, "winner": "Luis", "winners": ["Luis"],
    "scores": [{ "name": "Luis", "wins": 2 }, { "name": "Ana", "wins": 0 }, { "name": "Bot 1", "wins": 0 }]
  }
}
```

`status` puede ser `lobby`, `playing` o `finished`. `mapSize` es el tamaño del mapa de la sala: `small`, `normal` o `large`. `winner` y `winners` son de la última ronda; `series` lleva las rondas ganadas por cada jugador (`best` es 1 en una partida única) y, cuando `over` es `true`, quién gana la serie. Si la partida no existe, responde `404` con `{ "error": "game_not_found" }`. El resultado sigue disponible aunque todos salgan de la sala.

`GET /api/rooms` devuelve `{ "rooms": [...], "max": 8 }` con las salas públicas que esperan jugadores y tienen hueco (código, modo, mapa, tamaño, formato y número de jugadores; nunca apodos).

Otro endpoint, `GET /api/lan`, devuelve `{ "addresses": ["192.168.1.20"], "port": 3000 }`: las direcciones del portátil en la red local (sin adaptadores virtuales), que usa el enlace de invitación cuando el máster entra por `localhost`.

La partida en tiempo real va por **WebSockets** (Socket.IO). Los eventos están descritos en [`CLAUDE.md`](CLAUDE.md#5-arquitectura).

## Cómo está hecho

- **Servidor:** Node.js, Express y Socket.IO. Es *autoritativo*: los navegadores solo envían las teclas pulsadas, y el servidor mueve a los jugadores, decide quién lleva la bomba y quién gana. Envía el estado 20 veces por segundo.
- **Cliente:** HTML, CSS, Canvas 2D y JavaScript, sin frameworks ni compilación.
- **Publicación:** Render, plan gratuito. Cada cambio que se fusiona en la rama `main` se publica solo.
- **Flujo de trabajo:** una rama por cambio; al subirla, GitHub Actions abre el pull request a `main` automáticamente. Se fusiona en `main` con el «sí» de quien trabaja con el agente, después de las comprobaciones de [`FUSION.md`](FUSION.md).
- **Sin login ni base de datos:** apodo y código de sala; todo vive en memoria.
- **Mapas:** cinco escenarios elegibles, todos en pixel art con fondos por capas y luz ambiental. Bosque, desierto y ruinas conservan sus obstáculos propios (árboles, cactus o columnas antiguas); la playa tiene mar intransitable en el tercio derecho, castillos de arena y pozas pequeñas, y la jungla una cabaña central, lianas, palmeras y árboles grandes. Hay estanques de varias formas y tamaños que teletransportan a otra zona; el tablero reserva sus alrededores para que sigan accesibles. La portada y la sala de espera comparten el fondo `public/images/lobby-abstract.png`.
- **Modos:** Pasa la bomba, Bomba caliente (cada pase quita tiempo a la bomba) Coin Rush (recuento de monedas durante 90 segundos) y Rutas de monedas (10 mini rutas de plataformas en vista lateral: se salta con Espacio o ↑ y se recogen monedas hasta llegar al portal). En Coin Rush el marcador se ordena en directo por monedas y muestra el podio actualizado. Las instrucciones de la portada cambian con el modo elegido. La bomba puede ser estándar, congelada, explosiva o misteriosa.
- **Resultados:** supervivencia, aceleradores, teletransportes, trampas, eliminaciones, bombas pasadas y recibidas, distancia, monedas y victorias de cada jugador; añade premios informales.
- **Idiomas:** castellano, catalán e inglés, con un selector en la portada. Por defecto se usa el idioma del navegador (si es uno de los tres) y la elección se guarda en el navegador.
- **Personalización:** cada jugador elige círculo, cuadrado, triángulo, rombo, estrella, hexágono, cruz o pentágono, y cualquier color. La figura y el color se comparten con toda la sala.

```
server/   index.js (salas, WebSockets y API) · game.js (reglas, sin red) · config.js (valores ajustables)
public/   index.html · css/style.css · images/ (fondos SVG) · js/main.js (pantallas y conexión) · js/game.js (dibujo y teclado) · js/i18n.js (textos en tres idiomas) · js/sound.js (sonido)
test/     smoke.js (prueba automática) · ajustes.js · idiomas.js · sonido.js · jugadores.js · exe.js
```

## Accesibilidad

- Cada jugador se distingue por **figura y color**, además de su apodo, que va en un rótulo siempre legible (con contorno, o con fondo en las paletas de alto contraste y daltónicos). Tú llevas un **aro y una flecha amarillos**, los bots un robotito junto al nombre y, en las paletas de alto contraste y daltónicos, cada jugador un **número del 1 al 8** sobre la figura. Gadgets y bomba son dibujos reconocibles y siempre aparecen con su nombre en la leyenda.
- Contraste mínimo de 4,5:1 en los textos.
- Si un jugador pasa por debajo de un panel de la interfaz (marcador, cartel, esprint, leyenda o minimapa), el panel se aclara para no taparlo; la transición se quita si el sistema pide menos animaciones.
- Todo se usa con **teclado**, con el foco visible.
- **Sonido opcional**, sintetizado en el navegador y apagado por defecto: el botón «Sonido» de la esquina superior derecha (se recuerda entre visitas) lo activa. Ningún sonido es imprescindible: todo lo que suena también se ve en pantalla y se anuncia al lector de pantalla.
- Los sucesos importantes (quién entra, quién tiene la bomba, quién explota, quién gana) se anuncian al **lector de pantalla**.

## Documentación del proyecto

| Archivo | Para qué |
|---|---|
| [DIARIO.md](DIARIO.md) | Diario de desarrollo con IA: herramientas, prompts, decisiones y fallos. Material de la presentación. |
| [CLAUDE.md](CLAUDE.md) | Normas que sigue cualquier agente de IA que trabaje en el proyecto. |
| [AGENTS.md](AGENTS.md) | Entrada para Codex y otros agentes; remite a `CLAUDE.md`. |
| [FUSION.md](FUSION.md) | Qué se comprueba antes y después de fusionar un cambio en `main` (lo que se publica). |
| `scripts/agente.js` y `.claude/` | Comandos para agentes (`npm run agente -- estado`, `rama`, `probar`, `start`, `subir`, `fusionar`, `diario`), comandos `/` (`/empezar`, `/rama`, `/probar`, `/start`, `/subir`, `/fusionar`, `/diario`) y permisos de Claude Code. Ver `CLAUDE.md`, sección 9 bis. |

## Autores

**Aleix** y **Adriana**, con la ayuda de Claude (Anthropic) y Codex/ChatGPT (OpenAI). Proyecto de clase sin fines comerciales, DevChallenge3, 2026.
