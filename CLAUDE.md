# CLAUDE.md — Normas del proyecto DevChallenge3

Este archivo lo debe leer cualquier agente de IA antes de tocar el proyecto (Claude, Codex, ChatGPT u otro; `AGENTS.md` remite aquí). Las normas son obligatorias. Si una petición del usuario choca con ellas, avisa y pregunta antes de seguir.

**Equipo.** El proyecto es de dos coautores: **Aleix**, que trabaja con Claude, y **Adriana**, que trabaja con Codex/ChatGPT. Los dos pueden pedir cambios. Al empezar, si no sabes con quién hablas, pregúntalo: hace falta para el campo «Autor» del diario y para saber si se aplica la norma siguiente.

**El ordenador de Adriana no aguanta tareas pesadas.** Cuando trabajas para Adriana (o repartes tareas para ella):

| Sí, sin preguntar (ligeras) | Antes, pregúntale a Adriana (pesadas) |
|---|---|
| Ramas `view-`: CSS, HTML, dibujos del canvas en `public/js/game.js`, textos en `i18n.js` | Cambios en el servidor (`server/`), reglas del juego o red (`game-`, `net-`) |
| Documentación (`docs-`) | Probar en el navegador con varias pestañas o jugadores a la vez, o dejar el servidor encendido mucho rato |
| Un `npm test` antes de subir | Ejecutar las pruebas una y otra vez, simulaciones largas o con bots |
| Una comprobación rápida en el navegador con una sola pestaña | Instalar dependencias (`npm install`, `probar.bat`), clonar el repositorio otra vez, empaquetar el `.exe` |
| | Cambios grandes que tocan muchos archivos, y fusionar en `main` (pide la prueba con dos jugadores de `FUSION.md`) |

- La pregunta, antes de empezar y con una frase de por qué es pesada: «Esto es una tarea pesada para tu ordenador (…). ¿La hago igualmente o se la pasamos a Aleix?». Si dice que no, apúntalo en el diario como tarea para Aleix.
- En caso de duda, es pesada: pregunta.
- Si una tarea `view-` necesita algo del servidor (por ejemplo, contar estadísticas), haz solo la parte visual y pregunta antes de tocar `server/`.
- Esta norma no afecta a Aleix: su portátil sirve de servidor y aguanta las tareas pesadas.

**Fecha de entrega:** hacia el 2 de diciembre de 2026 (unas dos semanas desde el 18-11). Lo que no sea necesario para entregar va detrás.

## 0. Antes de empezar cualquier sesión

1. **Ponte al día con el repositorio antes de hacer nada nuevo.** Los dos coautores trabajan a la vez con agentes distintos, así que puede haber cambios que no conoces:
   - `git fetch --all` y `git pull` en `main`.
   - `git log --oneline main -10` y `git branch -a`: mira qué se ha fusionado y qué ramas nuevas hay del otro coautor.
   - **Mira qué hay sin fusionar.** Revisa las ramas sin fusionar (`git log --oneline main..origin/<rama>` y `git diff --stat main...origin/<rama>`) y las últimas entradas del diario: código, normas, scripts o arreglos que sirvan para lo que te piden, o que toquen los mismos archivos. **Tu rama sale siempre de `main` (sección 6.3), nunca de esa rama.** Si necesitas algo de ella, díselo al usuario en una línea: primero se fusiona esa en `main` (con `FUSION.md`) y después empiezas.
   - Si alguien está haciendo justo lo mismo que te piden, no lo dupliques: avisa y pregunta antes de empezar.
   - Si no puedes conectar con GitHub (sección 10), no supongas que estás al día: pide al alumno que haga `git pull` antes de seguir y díselo con esas palabras.
2. Lee este archivo entero (puede haber cambiado con lo que acabas de traer) y el **resumen** y la **última entrada** de `DIARIO.md`, que dicen en qué punto está el proyecto y qué quedó pendiente. La lista de ajustes pendientes está en `TODO.md`.
3. Ejecuta `git status`. Si hay cambios sin commit de una sesión anterior, avisa al usuario antes de tocar nada. Después crea la rama de la tarea a partir de `main` actualizado (sección 6.3).
4. Ejecuta `npm test` para partir de un estado que funciona. Si falla, díselo al usuario antes de empezar lo que te pida.
5. Lee la sección 10 (limitaciones del entorno de la IA) para no prometer cosas que no puedes hacer.

## 0 bis. Al terminar cada tarea: actualizar la documentación

Una tarea no está acabada hasta que la documentación dice lo mismo que el código. Cada vez que termines algo, antes de preguntar «¿Subo los cambios a GitHub?», repasa esta lista y actualiza en la misma rama y el mismo commit lo que toque:

| Archivo | Cuándo | Qué |
|---|---|---|
| `DIARIO.md`, entrada de la sesión | **Siempre** | Añade la entrada de la sesión (sección 7). Si en la misma conversación haces varias tareas, amplía esa misma entrada con cada prompt nuevo; no hace falta una sesión por tarea. |
| `DIARIO.md`, resumen de arriba | **Siempre** | Estado actual, la línea de la sesión en la tabla y, si los hay, prompts clave nuevos, conceptos para investigar y fallos. |
| `README.md` | Si cambia cómo se arranca o se publica, las reglas, los controles, la API o la URL | Lo que vería alguien que llega al repositorio (sección 7 bis). |
| `CLAUDE.md` | Si cambian normas, estructura de archivos, eventos, endpoints, valores de `config.js`, el stack, las fases o descubres una limitación nueva | La sección correspondiente. En las fases, marca lo hecho y añade los pendientes nuevos. |
| `AGENTS.md` | Si cambia algo de lo que hay en su lista «Lo imprescindible» | Que Codex se entere sin tener que leerlo todo. |
| `TODO.md` | Si la tarea estaba en la lista, o si el usuario pide apuntar algo pendiente | Marcar `[x]` con la sesión, o añadir la tarea en su sección. |
| `FUSION.md` | Solo si el usuario pide cambiar las normas de fusión | Las comprobaciones y el procedimiento. |

Al acabar, dile al usuario en una línea qué documentos has actualizado. Si alguno no se ha podido actualizar, dilo.

## 1. Qué es el proyecto

**Pasa la bomba**: juego web multijugador hyper-casual para una actividad de instituto (DevChallenge3). De 2 a 8 jugadores comparten un mapa 2D generado aleatoriamente. Repositorio: `https://github.com/aleixSS-lab/pasa-la-bomba` (público).

Reglas del juego:

- Tras una cuenta atrás, un jugador al azar recibe una bomba que explota a los 30 segundos.
- Quien la lleva corre un poco más y se la pasa a otro jugador al tocarlo. El tiempo de la bomba no se reinicia al pasarla.
- Quien la acaba de pasar es inmune 1 segundo, y quien la recibe se queda parado medio segundo, para que no se la devuelvan sin parar.
- Cuando explota, el portador queda eliminado y pasa a ser espectador. Tras una pausa, la bomba siguiente va a otro jugador vivo al azar.
- Gana el último jugador vivo.
- **Dos bombas a la vez (sesión 27, ampliación 14).** Con 6 o más jugadores (`TWO_BOMBS_MIN_PLAYERS` en `config.js`) la partida empieza con dos bombas independientes: cada una con su temporizador, su tipo y su portador, y nadie puede llevar las dos (al pasar o repartir se salta a quien ya lleva la otra). `game.bombs` es una lista de `{ holderId, left, pause, type }` (una sola bomba con menos de 6 jugadores al empezar). Cada bomba explota y se reparte de nuevo por separado tras `EXPLOSION_PAUSE`; la segunda solo se vuelve a repartir mientras queden vivos al menos 6 (con menos sigue una sola). Si una explosión deja un único vivo, la partida acaba y la otra bomba no explota; si elimina al portador de la otra bomba, esa bomba se reparte de nuevo. Reloj: suma a la bomba de quien la lleva y, si lo pisa quien no lleva ninguna, resta a todas las bombas en juego. Los bots esquivan al portador más cercano (de cualquiera de las dos) y, con bomba, solo persiguen a quien puede recibirla.
- **Series:** el máster elige en la sala de espera el formato: partida única (por defecto), al mejor de 3 o al mejor de 5. Cada ronda se juega con las reglas de siempre, en cualquiera de los dos modos; quien la gana suma una victoria de serie (todos los que empaten, si es el caso) y la serie es para quien llegue a 2 (al mejor de 3) o a 3 (al mejor de 5). Entre rondas el máster pulsa «Siguiente ronda». Volver a la sala cierra la serie (las victorias de serie se borran, el formato se mantiene) y permite cambiarlo.
- Por el suelo hay gadgets que afectan a quien los pisa: **trampa de oso** (inmóvil 1,5 s), **chicle** (mitad de velocidad 3 s) y **acelerador** (velocidad ×1,5 durante 3 s). Hay además **hielo** (3 s patinando con inercia, en los dos modos); en Pasa la bomba, **lupas** (4 s viendo a todos con flechas y en el minimapa), **escudos** (3 s en los que nadie puede pasarte la bomba; tú sí puedes pasarla), **relojes** (+2,5 s a la bomba si los pisa su portador, −0,5 s si los pisa otro; sin bomba en juego no hacen nada) e **intercambios** (quien lo pisa cambia de sitio con un jugador vivo al azar que no lleve bomba ni esté en un estanque; los dos quedan `SWAP_IMMUNITY` = 1 s sin poder recibir la bomba, para que el azar nunca sea la causa de recibirla; sin candidato se gasta sin efecto; sesión 27, ampliación 22); y en Coin Rush, **imanes** (5 s recogiendo solas las monedas a 1,75 casillas) y **monedas dobles** (5 s en los que cada moneda vale 2, también en las estadísticas; efecto «d» en `state`, aro dorado; sesión 27, ampliación 22). Desde la sesión 44 hay además **niebla** (solo en Pasa la bomba: `FOG_SECONDS` = 4 s en los que los demás no te ven ni en el mapa, ni en el minimapa, ni con la lupa; efecto «f» en `state`, que el servidor solo pone si no llevas bomba, porque la mecha se ve en la niebla; tú te ves medio transparente, los espectadores ven a todos; los bots con bomba no persiguen a quien está en la niebla) y **salto** (en los dos modos; desde la sesión 45, ampliación 7, **se guarda** al pisarlo, como mucho `JUMP_MAX_STORED` = 1, y con uno guardado los demás no se recogen; los bots no los recogen. Se lanza con la tecla de salto, **E** por defecto y cambiable en los ajustes, que envía `jump: true` en `input`; no se salta dentro de una trampa ni parado al recibir la bomba. Te lanza `JUMP_TILES` = 3 casillas hacia la última dirección en que te moviste, por encima de los muros, a la casilla alcanzable más cercana que no sea un estanque, con el `game_event` `jump` (`by`, `from`, `to`). Llevarlo guardado es el efecto «j» de `state`: icono bajo el jugador y la línea «Salto guardado · E» bajo la barra del esprint). Los bots no buscan ni intercambios, ni monedas dobles, ni nieblas, ni saltos. Al usarse reaparecen en otro sitio. Cantidades y tiempos, en `config.js` (`ICE_*`, `SHIELD_*`, `CLOCK_*`, `SWAP_*`, `DOUBLE_*`, `FOG_*`, `JUMP_*`). Lupas e imanes nunca bajan de `LENS_MAGNET_MIN` (2) por mapa, así que el Pequeño no se queda con uno solo. Para reajustarlos con datos: `node scripts/simular-gadgets.js --set=LENS_SECONDS=5` (partidas de bots por tamaño, modo y jugadores; no lo ejecuta `npm test`; los bots no buscan lupas ni imanes, así que lo que mide es un suelo).
- Quien lleva una bomba no ve el minimapa (salvo con la lupa).
- Si un portador está fuera de la pantalla, `drawHolderArrows` (en `public/js/game.js`) dibuja una `drawHolderArrow` por bomba: en el borde, una flecha roja con insignia de bomba y la etiqueta «Bomba: nombre»; no sale si el portador eres tú, ni en Coin Rush, y usa solo los portadores que el servidor ya publica en `state.bombs`. El cartel superior con dos bombas dice «2 bombas · ¡Tú! 20 s · Ana 18 s» y el marcador marca a cada portador con el icono y el tipo de su bomba. La mecha de `drawBombIcon` se acorta con `bomb.left / bombSeconds` y en los últimos 5 s se pone roja y parpadea; con `prefers-reduced-motion` queda fija.
- **Esprint** con la tecla Espacio: velocidad ×1,6 durante 1,5 s y después 6 s de recarga. Se suma a los demás efectos, no funciona dentro de una trampa y mantener la tecla no lo repite. Valores en `config.js` (`SPRINT_*`).

La primera versión del juego era de recoger monedas (Coin Rush); se cambió por decisión del alumno. En la sesión 23 se reincorporó como modo alternativo junto a «Pasa la bomba».

Alcance, que manda sobre todo lo demás:

- Es un **miniproyecto de clase**. Está publicado para poder jugarlo y presentarlo, pero no se va a mantener después de la entrega. Ante la duda, elige siempre la solución más simple que cumpla el enunciado.
- **Coste cero.** Nada de servicios de pago ni de cuentas con tarjeta. El único servicio externo es el plan gratuito de Render (sección 2); en Render, comprueba siempre que el plan elegido sea **Free** ($0), porque por defecto sale marcado uno de pago.
- No añadas funciones que el enunciado no pide (cuentas de usuario, base de datos, chat, niveles...) salvo que el usuario lo pida. El sonido sí está permitido desde la sesión 27, ampliación 21 (se pidió expresamente), con las normas de `public/js/sound.js` (sección 7).

La actividad evalúa dos cosas con el mismo peso:

1. Que el juego funcione y cuide la estética, la usabilidad y la accesibilidad.
2. La documentación de cómo se ha construido con agentes de IA. Por eso el `DIARIO.md` (sección 7) es tan importante como el código.

Requisitos del enunciado que no se pueden perder:

- Más de un jugador, cada uno desde su propia máquina.
- Sala de espera, con un máster que inicia la partida.
- Tablero aleatorio en el que los jugadores aparecen en puntos distintos.
- Comunicación asíncrona (WebSockets).
- Un endpoint que gestione la partida y devuelva quién ha ganado.

## 2. Entorno de ejecución

- **Principal: Render, plan gratuito.** El juego está publicado en **https://pasa-la-bomba-0db0.onrender.com** como *Web Service* gratuito (región Frankfurt), enlazado al repositorio de GitHub. **Cada vez que se fusiona algo en `main`, Render lo vuelve a publicar solo**; las ramas no se publican. Render ejecuta `npm install` y `npm start`, y da el puerto en la variable `PORT` (el servidor ya la lee).
- Limitaciones del plan gratuito que el código tiene que respetar:
  - **Una sola instancia**, así que las salas en memoria funcionan. No añadas nada que dependa de varias instancias.
  - **Se duerme** si nadie entra en 15 minutos, y despertar tarda alrededor de un minuto. Antes de una demo, abrir la web un par de minutos antes.
  - **Puede reiniciarse** en cualquier momento, y entonces se pierden las salas y las partidas. Es aceptable en un proyecto de clase; no añadas base de datos para evitarlo.
  - **Sin disco persistente:** no guardes nada en archivos.
- **Plan B: el portátil del alumno** (Windows x64, Ryzen 7 7435HS) con `npm start`, por la misma WiFi (`http://IP-del-portátil:3000`) o por internet con el túnel de `start.bat`. El mismo código tiene que funcionar en los dos sitios sin cambios.
- Nunca escribas una URL fija en el código. El cliente usa siempre rutas relativas y `window.location`.
- No hay base de datos. El estado de las partidas vive en memoria.
- **Versión `.exe` (sesión 27, ampliación 21).** Además de la web, `empaquetar.bat` (o `npm run empaquetar`) genera `dist/pasa-la-bomba.exe` con **`@yao-pkg/pkg`** (devDependency, solo para construir; nada nuevo en el código del juego). Configuración en `package.json`: `bin` = `scripts/exe.js` (punto de entrada: arranca `server/index.js`, enseña la IP local y la de la red y abre el navegador en `http://localhost:PORT`), `pkg.assets` = `public/**/*` y `node_modules/socket.io/client-dist/*.js` (socket.io lee su cliente con una ruta que pkg no detecta; sin él el `.exe` arranca pero nadie puede conectar, sesión 42) y `pkg.targets` = `node24-win-x64`. Reglas para no romper el empaquetado: la carpeta del cliente la da `PUBLIC_DIR` (por defecto `public/` junto al servidor); no leas archivos con rutas que pkg no detecte (`path.join(__dirname, ...)` con más de dos argumentos o variables) sin añadirlos a `pkg.assets`; no guardes nada en disco; el servidor sigue siendo el mismo que en Render. Prueba sin Windows: `test/exe.js`. **El build real solo se puede hacer en Windows con internet:** los agentes de la nube no pueden; Claude Code en el portátil de Aleix sí (`npm run empaquetar`, probado en la sesión 42 con una partida de dos jugadores por la IP de la red). Motivos de la elección y alternativas (Node SEA, nexe) en `DIARIO.md`.
- **Descartados** (sesión 7): Vercel, porque en el plan gratuito cada conexión se corta a los 5 minutos y cada jugador puede caer en una instancia distinta; y Supabase, porque obligaba a mover el servidor del juego al navegador del máster.

## 3. Stack cerrado

| Parte | Tecnología permitida |
|---|---|
| Servidor | Node.js, Express, Socket.IO |
| Cliente | HTML, CSS, Canvas 2D y JavaScript sin framework ni paso de compilación |
| Pruebas | `socket.io-client` como dependencia de desarrollo, para simular jugadores |
| Publicación | Render, plan gratuito (sección 2); túnel `cloudflared` como plan B |
| Versión `.exe` | `@yao-pkg/pkg`, solo como devDependency de construcción (sección 2); autorizada por el usuario en la sesión 27, ampliación 21 |

Está prohibido añadir cualquier otra librería, framework, bundler o servicio externo sin permiso explícito del usuario. Si crees que hace falta una, explica por qué, espera el visto bueno y anótalo en el diario.

## 4. Idioma

- Todo en castellano: textos del juego, comentarios, `DIARIO.md`, mensajes de commit y respuestas al usuario.
- Nombres de variables, funciones, archivos y eventos en inglés (`createRoom`, `game_event`, `BOMB_SECONDS`).
- Ningún texto visible se escribe directamente en el HTML o en el JS: todos van en `public/js/i18n.js` y se leen con `t('clave')` o con el atributo `data-i18n`. Hay tres idiomas, **castellano (`es`), catalán (`ca`) e inglés (`en`)**, con un bloque cada uno en `i18n.js` (sesión 27, ampliación 21; el catalán se pidió expresamente y ya no está excluido). **Toda clave nueva se añade a los tres bloques** con los mismos marcadores `{variable}`: `test/idiomas.js` falla si falta una clave, sobra o cambia un marcador. El castellano es el idioma de referencia y el de respaldo. Los nombres de los idiomas («Castellano», «Català», «English») no se traducen.
- El servidor no envía frases, solo códigos de error (`room_not_found`); el cliente los traduce con la clave `error_<código>`.

## 5. Arquitectura

```
DevChallenge3/
├── README.md              presentación del juego y cómo arrancarlo (para quien llega al repositorio)
├── CLAUDE.md              normas para los agentes de IA (este archivo)
├── FUSION.md              normas para fusionar en main: comprobaciones antes y después
├── AGENTS.md              entrada para Codex y otros agentes; remite a CLAUDE.md
├── DIARIO.md              diario de desarrollo con IA (material de la presentación)
├── TODO.md                ajustes pendientes por sección (view-, game-, net-, fix-…); se marcan al hacerlos
├── package.json
├── start.bat              arranca servidor + túnel y muestra la URL
├── empaquetar.bat         genera la versión .exe (dist/pasa-la-bomba.exe) con @yao-pkg/pkg; ver «Versión .exe» en la sección 2
├── probar.bat             instala dependencias, ejecuta la prueba y guarda prueba.log (ignorado por git)
├── subir.bat              sube a GitHub la rama actual con doble clic (local, ignorado por git; ahora es el plan B)
├── autosubida.ps1         sube las ramas con commits nuevos cuando existe .subir-ahora, y avanza main hasta una rama cuando existe .fusionar-main; en cada vuelta pone al día con main las ramas sin fusionar que se han quedado atrás
├── autosubida.vbs         lo lanza la tarea programada cada minuto, sin abrir ventanas
├── instalar-autosubida.bat / quitar-autosubida.bat   crean o quitan la tarea programada en el Windows de cada coautor
├── .github/workflows/abrir-pull-request.yml   abre solo el pull request a main al subir una rama
├── server/
│   ├── index.js           Express, Socket.IO, salas, sala de espera y API REST
│   ├── config.js          valores ajustables del juego (tiempos, velocidades, gadgets)
│   └── game.js            mapa aleatorio, movimiento, bomba, gadgets y victoria (sin red)
├── public/
│   ├── index.html
│   ├── favicon.svg        icono de la pestaña del navegador (la bomba del juego, en SVG)
│   ├── favicon.ico        el mismo icono en 16, 32 y 48 px, para navegadores y sitios que no usan SVG
│   ├── css/style.css
│   └── js/
│       ├── i18n.js        todos los textos, en castellano, catalán e inglés, y el cambio de idioma
│       ├── game.js        dibujo en canvas y teclado
│       ├── settings.js    ajustes de accesibilidad (paleta, marcador grande, teclas) guardados en localStorage
│       ├── sound.js       sonido sintetizado con Web Audio y botón de silencio
│       └── main.js        conexión con el servidor y pantallas
└── test/
    ├── smoke.js           comprueba las reglas y simula una partida completa con 3 jugadores
    ├── idiomas.js         comprueba que los idiomas tienen las mismas claves y marcadores y que el cambio de idioma funciona
    └── jugadores.js       comprueba las marcas de los jugadores en el mapa (tú, bot, dorsal) y que sus imágenes se crean una sola vez
```

No cambies esta estructura sin preguntar.

Reglas de diseño:

- **Servidor autoritativo.** El cliente solo envía sus teclas pulsadas. El servidor mueve a los jugadores, detecta colisiones, decide quién tiene la bomba, quién pisa cada gadget y quién gana.
- **Valores en `server/config.js`.** Todos los números de *equilibrio* del juego (tiempos, multiplicadores, cantidad de gadgets, tamaños de mapa) están ahí y solo ahí, para ajustarlos probando. No los escribas a mano en otro archivo ni en los textos: si un texto necesita un número, el servidor lo envía (por ejemplo `bombSeconds`). Si cambias uno, ejecuta `npm test`. Las constantes *estructurales* (tamaño de las casillas, velocidad base y frecuencia del servidor en `server/game.js`; las medidas del mapa **no** son una constante: salen de `MAP_SIZES` y cada partida lleva las suyas; mínimo 2 y máximo 8 jugadores en `server/index.js`) se quedan donde están.
- **20 actualizaciones por segundo.** El servidor emite las posiciones cada 50 ms y el cliente las suaviza al dibujar. No hace falta nada más sofisticado.
- **Bots.** El máster los añade y quita en la sala de espera (`add_bot`, `remove_bot`; solo con la sala esperando). Son jugadores de la sala con `bot: true` y nombre `Bot N`, cuentan para el mínimo de 2 y el máximo de 8, y no tienen navegador. Su IA está en `server/game.js` (`runBot`, `botPlan`): cada `BOT_THINK_SECONDS` buscan el camino más corto (búsqueda en anchura sobre la cuadrícula) hacia su objetivo y rellenan el mismo `input` que una persona, así que cumplen exactamente las mismas reglas. Con la bomba persiguen, sin ella huyen del portador, y en Coin Rush van a la moneda más cercana; esquivan estanques, trampas y chicles. Una sala sin personas se cierra aunque queden bots, y el máster nunca es un bot. Los tres valores de nivel están en `config.js` (`BOT_*`).
- **Sin login.** El jugador escribe un apodo (único dentro de la sala) y crea una sala o se une con un código de 4 letras. Quien crea la sala es el máster y es el único que puede iniciar la partida. Si el máster se va, lo es el siguiente jugador.
- **Reconexión (sesión 27, ampliación 15).** Al entrar (`create_room` / `join_room`) el servidor devuelve en el ack un `token` secreto (16 bytes aleatorios, 32 caracteres hexadecimales) que **nunca** va en `room_update`; el cliente lo guarda en `sessionStorage` (siempre con `try/catch`) y, al conectar, lo envía con `resume_session`. Si el socket de un jugador se cae, el servidor lo conserva `RECONNECT_GRACE_SECONDS` (`config.js`, 15 s) marcado `away: true` en `room_update` (el cliente pone «sin conexión»): sigue en la sala, su apodo queda reservado y, en partida, su bola se queda quieta (se anulan sus teclas) y **no se elimina**. Con el token, `renamePlayer` (`server/index.js`) cambia su id viejo por el del socket nuevo en la sala, la serie, el máster, `game.players` y el portador de la bomba, y le reenvía el estado (`game_start` con `resumed: true`, o `game_over`). Pasada la gracia, o con `leave_room`, se le saca (`dropPlayer`) y el token caduca. Un token de otro formato, desconocido o caducado se rechaza (`invalid_session`, `session_expired`); si el socket anterior seguía conectado (pestaña duplicada), recibe `session_replaced` y pierde el sitio: manda el último. Una sala sin personas conectadas ni en gracia se cierra como siempre.
- **Espectador (sesión 27, ampliación 15).** `spectate_room` (`{ code }`) deja mirar una sala **en curso** sin jugar: el servidor mete el socket en la sala de Socket.IO (recibe `state`, `game_event`, `game_over`...) y le envía `room_update` y `game_start` con `spectating: true`, pero no lo añade a `room.players`, así que no cuenta como jugador, no puede actuar (`input` y los eventos del máster se rechazan) y no cabe en el máximo de 8. Hasta `MAX_SPECTATORS` (8) por sala (`spectators_full`); si la sala no está jugando, `game_not_in_progress`. Si se van todas las personas, los espectadores reciben `room_closed`. En el cliente: botón «Ver una partida como espectador» en la portada o enlace `?sala=XXXX&espectador=1`; la cámara es la libre de los eliminados (`Game.isSpectator`) y arranca en el centro del mapa. Un espectador no tiene token: al refrescar vuelve a mirar por la URL.
- **Tutorial «Aprender a jugar» (sesión 45, ampliación 1).** Botón en la portada (`#btn-tutorial`; sin apodo usa «Aprendiz»). El servidor lo monta con `start_tutorial` (tabla de eventos). En el cliente, `main.js` enseña la caja `#tutorial` con cuatro pasos (`TUTORIAL_STEPS`: moverse dos casillas, esprintar, pisar un gadget y pasar la bomba) que se marcan solos con lo que ya llega (`state` y `game_event`), en cualquier orden; lo hecho se tacha y lleva «✓» y «(hecho)», el paso actual tiene `aria-current` y cada paso nuevo se anuncia. «Salir del tutorial» vuelve a la portada. Prueba: `testTutorialNetwork` en `test/smoke.js`.
- **Logo que lleva al inicio (cliente; sesión 50).** Botón fijo `#btn-home` arriba a la izquierda con la bomba de `favicon.svg` (`alt=""`; nombre accesible «Ir al inicio» con `data-i18n-label="go_home"`). Sale en inicio, sala de espera y resultados, y nunca en la partida (`body.playing .home-logo` en `style.css`). `goHome` en `main.js`: desde la portada solo lleva el foco al título; desde la sala o los resultados hace lo mismo que «Salir» (`leave`).
- **Modo proyector (cliente; sesión 43).** Para enseñar la partida en clase. La cámara de quien no juega (espectador o eliminado) **sigue la acción sola**: `actionFocus` en `public/js/game.js` elige al portador de la primera bomba viva o, en Coin Rush y en la pausa entre bombas, a quien lleva más monedas. Al mover la cámara con las teclas manda el espectador, y a los `AUTO_CAM_IDLE_MS` (4 s) sin tocarlas vuelve la cámara automática. Los espectadores tienen además el botón «Pantalla completa» (`#btn-fullscreen`, solo si el navegador la admite; el texto cambia al entrar y salir). El enlace `?sala=XXXX&proyector=1` es un espectador que además quita la leyenda y la barra de esprint (`body.projector` en `style.css`). Sin cambios en el servidor.
- **Mapa.** Cuadrícula con muros aleatorios, de tres tamaños que elige el máster en la sala de espera (sesión 27, ampliación 6): **pequeño 24×18, normal 40×30 (por defecto, el de siempre) y grande 60×45**, definidos en `MAP_SIZES` de `config.js`. Las medidas (`cols`, `rows`) ya no son constantes globales: cada mapa generado las lleva (`game.cols`, `game.rows`) y el cliente usa siempre las que recibe en `game_start`. Los muros, los estanques (posición y, con `pondScale`, tamaño) y el claro del centro (`landmarkClearance`) se escalan con el tamaño, y la comprobación de alcanzabilidad por relleno sigue valiendo para los tres. Los gadgets y las monedas se reparten **en proporción a las casillas libres** de cada mapa generado (valores «por cada 100 casillas libres» en `config.js`, con `THEME_DENSITY` para que el mapa Normal de cada tema tenga de media 4 gadgets de cada tipo básico, 2 de cada objeto propio de un modo (la mitad que hasta la sesión 45; al menos 1 de cada tipo y 2 lupas o imanes en cualquier mapa) y 44 monedas). Además, el mapa tiene detalles de suelo y obstáculos específicos de bosque, desierto o ruinas. El fondo ilustrado de bosque `public/images/forest-backdrop.svg` se usa en portada y sala para todos los temas. En el tablero y el minimapa, bosque, desierto y ruinas comparten el suelo pixelado del bosque, pero cada tema mantiene sus obstáculos propios. Cada tema genera cinco estanques transitables de varias formas y tamaños; entrar en uno transporta al jugador a una zona lejana y libre. Los estanques y la zona central se reservan durante la generación para que no se tapen con muros, gadgets o apariciones. La recarga del teletransporte está en `config.js`.
- **Temas playa y jungla y mapas por capas (Adriana, rama `view-mapas-realistas`; integrados el 20-12-2026).** Cinco temas (`MAP_THEMES` en `server/game.js`: `forest`, `desert`, `ruins`, `beach`, `jungle`). En la playa el mar ocupa las columnas desde `beachShoreCol(cols)` (el 65 % del ancho: la 26 de 40 en Normal), son muros que no se dibujan como obstáculo y se ven como agua en el tablero y el minimapa; vale para los tres tamaños de mapa. **Desde la sesión 51, bosque, desierto y ruinas usan el dibujo pixelado anterior a la sesión 47** (`isClassic(theme)` lleva a `drawFloorClassic`, `drawObstacleClassic` y `drawLandmarkClassic`), sin capa de luz; solo playa y jungla usan el dibujo nuevo. `drawAtmosphere` (en `public/js/game.js`) añade luz, motas y bordes escalonados en esos dos y se dibuja dentro de cada bloque de la caché del fondo, así que no cuesta nada por fotograma. Las instrucciones de la portada van en un desplegable (`<details class="instructions">`) cerrado al principio. Miniaturas de los mapas en `public/images/preview-*.svg`; fondo de portada y sala en `public/images/lobby-abstract.png`.
- **Personalización.** Cada jugador elige en la sala de espera una de ocho figuras geométricas (`circle`, `square`, `triangle`, `diamond`, `star`, `hexagon`, `cross`, `pentagon`) y un color hexadecimal. El cliente dibuja la silueta en la partida, minimapa, marcador y sala; el servidor valida y comparte figura y color. Solo el máster puede cambiar el mapa mientras la sala está esperando.
- **Rutas de monedas (`coinRoutes`, sesión 49; rutas hechas por Adriana en `game-coinrush-rutas`).** Modo aparte, no sustituye a Coin Rush. `createGame` crea con `createCoinRoute(coinLevel)` una ruta lateral de plataformas (`game.route`: plataformas, monedas, decoración, meta) en vez del mapa de casillas: sin gadgets, sin zona y sin bomba. El máster elige una de `COIN_RUSH_LEVEL_COUNT` (10) rutas (`coinLevel` en `create_room` y `quick_match`; `set_coin_level` `{ level }` en la sala de espera, error `invalid_coin_level`); el mapa y el tamaño no se usan. `step` pasa a `stepCoinRoute`: gravedad y salto (`COIN_ROUTE_*` en `config.js`), los bots (`steerRouteBot`) saltan solos ante obstáculos y huecos, y si tienen una repisa encima retroceden para coger carrerilla o esperan a salir de debajo (sesión 51; `test/smoke.js` comprueba que llegan a la meta en todas las rutas), y acaba cuando todos llegan a la meta o a los `COIN_RUSH_SECONDS`. El salto es una tecla mantenida (Espacio, ↑ o E): en `server/index.js` `input.jump` solo se guarda como petición pendiente fuera de las rutas. Todo lo que es «por monedas» (marcador, resultados, mínimo de un jugador, sin repetición) pregunta `isCoinMode(mode)` (`coinRush` o `coinRoutes`), en `server/game.js` y en `public/js/main.js`; lo que es solo del mapa de Coin Rush (imán, moneda doble, monedas que reaparecen) sigue preguntando `mode === 'coinRush'`.
- **Modos.** El máster elige `bomb`, `hotBomb`, `coinRush` o `coinRoutes` al crear la sala y puede cambiarlo en la sala de espera. Coin Rush crea monedas en casillas transitables, las repone tras recogerlas y termina según `COIN_RUSH_SECONDS`; el HUD ordena en directo a los jugadores por monedas y actualiza los puestos; las instrucciones de portada dependen del modo seleccionado (Bomba caliente usa las de Pasa la bomba más la línea `#how-hot`; `test/iconos-animados.js` comprueba que cada lista enseña solo los gadgets de su modo). En modo bomba, cada ronda elige `standard`, `frozen`, `explosive` o `mystery`; los radios y duración del efecto congelado están en `config.js`. **Bomba caliente (`hotBomb`, sesión 45, ampliación 4)** son las reglas de Pasa la bomba (mismos gadgets, zona, dos bombas, repetición final y premios: el código pregunta `mode !== 'coinRush'`, nunca `mode === 'bomb'`), pero cada pase quita `HOT_BOMB_PASS_PENALTY` (1 s) a esa bomba sin dejarla por debajo de `HOT_BOMB_MIN_LEFT` (2 s) ni subirla si ya estaba por debajo; el `game_event` `pass` lleva entonces `delta` (segundos perdidos, negativo) y el aviso añade «La bomba pierde 1 s». El tutorial siempre es `bomb`.
- **Estadísticas de partida.** El estado de cada jugador cuenta supervivencia, aceleradores, teletransportes, trampas, eliminaciones, bombas pasadas y recibidas, distancia, monedas y victorias en esa sala. El resultado REST y `game_over` incluyen `mode`, `modeSeconds`, `statistics`, `winners` y `awards`. Todo se guarda en memoria, sin persistencia entre reinicios. **Estadísticas de la sala (sesión 45, ampliación 5):** cada jugador de `room.players` lleva `games`, `wins`, `outs` (veces eliminado) y `coinsTotal`, que el servidor suma al acabar cada partida (`tick`, en `server/index.js`) y viajan en `room_update`; la sala de espera las enseña en la tabla `#room-stats` (`renderRoomStats` en `main.js`, con `th scope`), ordenadas por victorias y monedas, solo cuando ya se ha jugado alguna partida. Quien sale de la sala pierde las suyas.
- **Endpoints REST** (solo lectura, en `server/index.js`):
  - `GET /api/games/:id` (el id es el código de sala) devuelve en JSON `id`, `status` (`lobby`, `playing` o `finished`), `mapSize`, `bombSeconds`, `players` (por puesto, cada uno con `bot`), `eliminationOrder`, `winner` y `series` (`best`, `round`, `needed`, `over`, `winner`, `winners`, `scores`). Si no existe, 404 con `{ "error": "game_not_found" }`. El resultado se guarda aunque la sala se vacíe. El final de partida también se notifica por WebSocket (`game_over`).
  - `GET /api/rooms` (sesión 27, ampliación 14) devuelve `{ rooms, max }`: las salas abiertas, es decir, solo las que están en la sala de espera (`lobby`), son **públicas** y tienen hueco, las más llenas primero y como mucho 20. Cada una lleva solo `code`, `mode`, `theme`, `mapSize`, `series` y `players` (cuántos); nunca apodos, ids de socket ni nada más. Las salas son **privadas por defecto** (solo se entra con el código); el máster las marca públicas al crearlas (`create_room` con `public: true`) o en la sala de espera (`set_visibility`).
  - `GET /api/lan` devuelve `{ addresses, port }` con las IP del portátil en la red local, sin adaptadores virtuales (VirtualBox, WSL, Hyper-V). Lo usa el cliente para que el enlace de invitación no diga `localhost`.
- **Fondo del mapa en caché (cliente; sesión 27, ampliación 12).** El suelo, los obstáculos, la laguna y los estanques no cambian durante la partida (el servidor envía muros y estanques una sola vez en `game_start`) ni se animan, así que `draw()` de `public/js/game.js` ya no los repinta en cada cuadro: `drawBackground` copia al canvas la parte visible desde una caché de lienzos fuera de pantalla. La caché está troceada en bloques de 512 × 512 px del mapa (`BG_BLOCK`; el mapa Grande a `devicePixelRatio` 2 serían ~69 MB en un solo lienzo) y cada bloque se dibuja con `drawFloor`, `drawObstacle`, `drawLandmark` y `drawPonds` la primera vez que se ve (`buildBackgroundBlock`), así que no hay un tirón al empezar. La escala de la caché es `min(devicePixelRatio, 2)` y la copia se hace en píxeles de pantalla enteros con el origen `Math.round(camX)`, sin reescalar ni costuras. **Cuándo se invalida:** en `start()` (cada `game_start`: partida nueva, siguiente ronda o volver a jugar), si cambia el mapa o la escala (zoom del navegador, ventana que pasa a otro monitor) y se libera en `stop()` (salir, volver a la sala, fin de partida, desconexión) poniendo a 0 el tamaño de cada bloque. Redimensionar la ventana no la invalida. **Regla:** todo lo que dependa de algo que cambie durante la partida (jugadores, gadgets, monedas, explosiones, flechas, HUD, minimapa, y cualquier animación) se dibuja cada cuadro encima de la caché, nunca dentro. Si algún día cambian los muros o los estanques en mitad de la partida (por ejemplo, «mapa que se encoge»), hay que llamar a `releaseBackground()` en ese momento.
- **Ajustes de accesibilidad (cliente; sesión 27, ampliación 15).** `public/js/settings.js` (desplegable «Ajustes de accesibilidad» de la pantalla de inicio) guarda en `localStorage` (clave `bomba-ajustes`, siempre con `try/catch`) tres cosas: la **paleta** (`normal`, `contrast`, `colorblind`), el **marcador grande** y las **teclas** (arriba, izquierda, abajo, derecha y esprint; por defecto WASD y Espacio, con botón «Restablecer teclas»; las flechas siempre mueven y no se pueden reasignar; se rechazan repetidas, Tab, Escape y teclas de control). La paleta se aplica con `data-palette` en `<html>` y variables CSS (al final de `style.css`), y en el canvas con `Game.setPalette` (hoy cambia el color de peligro `DANGER`); las teclas con `Game.setKeys`. Los textos con teclas llevan `{move}` y `{sprint}` en `i18n.js` y `data-keys` en el HTML; se leen con `t(clave, Settings.keyVars())`. Prueba: `test/ajustes.js`. Además, `Game.stop()` cancela el `requestAnimationFrame` pendiente (antes, con la pestaña oculta, un `stop()` + `start()` podía dejar dos bucles).
- **Sonido (cliente; sesión 27, ampliación 21).** `public/js/sound.js` sintetiza los sonidos con la Web Audio API (sin archivos ni dependencias): pasar y recibir la bomba, explosión, moneda y gadget propios, tic de la mecha de tu bomba en los últimos 5 s (más agudo en los 2 últimos), aviso y encogimiento de la zona, esprint propio, victoria y fin de ronda. Reglas: **silenciado por defecto**; el botón fijo «Sonido: sí/no» (`#btn-sound`, `aria-pressed`) está siempre visible y guarda la preferencia en `localStorage` (clave `bomba-sonido`, con `try/catch`); el `AudioContext` solo se crea tras un gesto del usuario (el botón, o la primera pulsación/tecla si ya estaba activado); volumen general bajo (`MASTER`) y sonidos de menos de 1 s. **Ningún sonido es la única señal**: cada uno acompaña a un aviso visual y a un `aria-live` que ya existían, y los sonidos nuevos no deben quitarlos. En `main.js` solo hay cinco llamadas (`Sound.init/reset/onState/onEvent/play`); `game.js` no se toca. Prueba: `test/sonido.js`.
- **Idiomas (cliente; sesión 27, ampliación 21).** Selector «Idioma» (`<select id="lang">`, con etiqueta y un `lang` en cada opción) en la portada, justo bajo el título. `i18n.js` elige el idioma al cargar con `pickLang`: el guardado en `localStorage` (clave `bomba-idioma`, siempre con `try/catch`); si no hay, el primero de `navigator.languages` que sea `ca`, `en` o `es` (por ejemplo `ca-ES` da `ca`); si no, castellano. `setLang(lang)` rechaza idiomas que no existen, guarda, vuelve a rellenar los textos con `applyI18n` (que también pone `lang` en `<html>` y el título de la pestaña) y emite el evento `langchange` en `document`. Lo que escriben `main.js` y `settings.js` (avisos de error, nota del enlace de invitación, lista de salas abiertas, teclas) se repinta en ese evento; para eso `showError` recuerda el último código de cada cartel y el aviso bajo el enlace se guarda como clave (`shareNote`), no como texto. Se anuncia el cambio por la región `aria-live`. `t()` usa el castellano si falta una clave en el idioma actual. El servidor sigue sin enviar frases. `spectator_watch_hint` usa `{move}` desde la sesión 43.
- **Repetición de la explosión final (cliente; sesión 45).** Al recibir `game_over` en Pasa la bomba, `main.js` (`playReplay`) vuelve a pasar por `Game.onState` y `Game.onEvent`, a cámara lenta (`REPLAY_SLOW` = 2), los `state` y `game_event` de los `REPLAY_BEFORE_MS` (4 s) anteriores a la última explosión, que guarda en memoria (`replayLog`, solo los últimos `REPLAY_KEEP_MS`). La cámara se fija en quien la llevaba (`Game.setFocus`) y `Game.snapPlayers` evita que el primer cuadro se deslice. Cartel `#replay` abajo con «Saltar repetición» (y Escape o Enter); `body.replaying` esconde cartel de bomba, avisos, leyenda y esprint. Después se muestran los resultados (`showResults`). Sin cambios en el servidor; son valores de presentación, no de equilibrio, así que no van en `config.js`.
- **Iconos animados en «Cómo se juega» (sesión 27, ampliación 20).** Los iconos de `#how-bomb .legend` y `#how-coin .legend` (`public/index.html`) llevan una animación CSS sutil por gadget (`@keyframes how-trap`, `how-gum`, `how-boost`, `how-lens`, `how-magnet`, `how-ice`, `how-shield`, `how-clock` en `style.css`): la trampa se cierra, el chicle se estira, el acelerador pulsa, la lupa se mueve, el imán atrae, el hielo brilla, el escudo late y el reloj gira. Solo CSS, sin librerías, solo `transform` y `filter` (sin colores propios, así que valen con las tres paletas), y todo dentro de `@media (prefers-reduced-motion: no-preference)`, así que con «reducir movimiento» quedan quietos. Siguen siendo decorativos (`alt=""`): el lector de pantalla lee lo mismo. En `main` no existe un ajuste propio de «reducir efectos»; si se añade (hay una rama que lo hace), hay que anular también estas animaciones con él. Prueba: `test/iconos-animados.js`.
- **Zona segura que se encoge (sesión 27, ampliación 14).** Solo en Pasa la bomba (`game.zone` es `null` en Coin Rush y con `SHRINK_ENABLED: false`). La zona es un rectángulo de casillas que empieza siendo todo el mapa. Empieza a encogerse cuando quedan `SHRINK_ALIVE_MAX` vivos o menos tras alguna eliminación, o a los `SHRINK_AFTER_SECONDS` de partida. Avisa `SHRINK_WARN_SECONDS` antes de cada paso (`zone_warn`; el cliente dibuja la zona siguiente con línea discontinua y rayas) y lo aplica (`zone_shrink`); hay `SHRINK_STEPS` pasos cada `SHRINK_STEP_SECONDS`, proporcionales al ancho y al alto (`zoneBounds`), hasta `SHRINK_MIN_FRACTION` del mapa, así que sirve igual en Pequeño, Normal y Grande. **Nadie muere por la zona:** lo de fuera se comporta como un muro (`blockedAt` en `server/game.js`; los bots tampoco lo cruzan) y quien queda fuera al aplicarse un paso se recoloca en la casilla libre más cercana de la zona (sin amontonarse con otro jugador); `game.reachable` pasa a ser solo lo que sigue unido al centro dentro de la zona, así que gadgets de repuesto y saltos de estanque caen dentro. Los gadgets que ya estaban fuera se quedan donde están (inalcanzables). Cliente: `drawZone` y `drawMinimapZone` (`public/js/game.js`) pintan la zona cada cuadro encima del fondo, **sin tocar la caché del fondo** (los muros no cambian, así que no hace falta `releaseBackground()`); con `prefers-reduced-motion` la línea discontinua no se anima. Accesibilidad: cartel `#zone-note` (cuenta atrás y pasos), anuncios `aria-live` de `zone_warn` y `zone_shrink` (con aviso propio si te han recolocado) y la zona se distingue por rayas y línea, no solo por color.
- **Partículas y temblor de la explosión (cliente; sesión 27, ampliación 16).** El evento `game_event` `explosion` (`onEvent` en `public/js/game.js`) añade, además del anillo, hasta 40 chispas a un grupo fijo de `Float32Array` (`part`, 96 como máximo; no se crea ningún array al dibujar) con los tres colores de `BLAST_COLORS` según `effectType` (congelante, explosiva, normal), y arranca un temblor de 260 ms y 5 px si la explosión cae en la pantalla. El temblor solo suma un desplazamiento entero a `originX/originY`, así que **la caché del fondo no se invalida** (se copia desde otro punto) y la optimización de `draw()` sigue igual. Se desactiva con `prefers-reduced-motion` y con «Reducir efectos» en los ajustes de accesibilidad (`reduceFx` en `settings.js`, `Game.setReduceEffects`): sin chispas ni temblor, solo el anillo.
- **Jugadores distinguibles (cliente; sesión 27, ampliación 22).** En `public/js/game.js`, cada jugador se dibuja con dos imágenes precreadas (las mismas `makeSprite` / `blit` de abajo, que ahora admiten una imagen rectangular): `playerSprite` (aro «tú», figura con color y contorno, y dorsal) y `labelSprite` (rótulo con el apodo). Se guardan en `playerSprites` y `labelSprites` con una clave (figura, color, tú, dorsal; apodo, bot) y se vacían en `resetSprites()`, así que **cada cuadro solo copia imágenes** y no escribe texto. Marcas: **tú** = aro amarillo (`YOU`) alrededor de la figura y flecha amarilla bajo tu rótulo, y tú te dibujas el último para que quedes encima si se amontonan; **bots** (id que empieza por «bot-»; el servidor no envía nada nuevo) = robotito delante del nombre; **dorsal** = disco blanco con el número de jugador (1 a 8, `index + 1`) sobre la figura, solo con las paletas `contrast` y `colorblind`, para distinguir a quien repite figura y a colores parecidos sin depender del color. Rótulo según la paleta: normal = texto blanco con contorno oscuro (el tuyo, amarillo); `contrast` = fondo negro con borde blanco y letra algo mayor; `colorblind` = fondo oscuro con borde del color del jugador (el tuyo, amarillo). La lógica pura es `Game.playerMarks(p, miId, paleta)` (prueba: `test/jugadores.js`). El minimapa dibuja tu marca algo mayor y con borde amarillo. No hay textos nuevos (todo son dibujos), así que no se toca `i18n.js`.
- **Dibujo del cliente (sesión 27, ampliación 13).** `draw()` en `public/js/game.js` se ejecuta en cada cuadro (60 por segundo), así que no hay que crear nada dentro de él: nada de listas literales, `[...x].map` ni `filter` (se usan constantes de módulo o bucles `for` que reutilizan arrays). Los **gadgets del suelo y las monedas solo se dibujan si caen dentro de la pantalla** (con margen para su sombra) y se pintan desde una imagen precreada por tipo (`makeSprite` / `blit`: un canvas pequeño a la resolución real, `devicePixelRatio` incluido, que se rehace al empezar la partida o al cambiar el dpr y se copia en un píxel entero para que salga nítida). Lo que se mueve o cambia de forma (bomba con mecha, iconos de efectos junto al jugador, monedas atraídas por el imán) se sigue dibujando directamente. Si cambias una función `drawTrap`, `drawGum`… no hace falta tocar nada más, pero recuerda que ese dibujo se hace **una vez en un canvas aparte**: no puede depender del estado que haya dejado antes el contexto principal (ese canvas parte con `lineCap = 'round'`, que es lo que el contexto principal heredaba de `drawFloor` al dibujar los gadgets y se ve en la franja del escudo; `drawFloor` ya restaura el `lineCap` que encontró y `makeSprite` lo pide a las claras; el fondo en caché también lo pide antes de los obstáculos). Los rectángulos de los paneles que se aclaran (`fadeOverlays`) se miden solo al cambiar el tamaño de la ventana o de un panel (`ResizeObserver`), no en cada cuadro.
- **Valida lo que llega del cliente**: tipo y longitud de apodos y códigos, y que el jugador pertenezca a la sala.

Eventos de Socket.IO (no cambies nombres ni datos sin preguntar):

| Dirección | Evento | Para qué |
|---|---|---|
| cliente → servidor | `create_room`, `join_room`, `leave_room` | entrar y salir de salas; `create_room` y `join_room` devuelven `token` en el ack |
| cliente → servidor | `resume_session` (`{ token }`), `spectate_room` (`{ code }`) | volver a la misma sala tras refrescar o perder la conexión; mirar una partida en curso sin jugar (errores: `invalid_session`, `session_expired`, `room_not_found`, `game_not_in_progress`, `spectators_full`) |
| cliente → servidor | `start_game`, `back_to_lobby`, `set_theme`, `set_map_size` (`{ size: 'small' \| 'normal' \| 'large' }`), `set_game_mode` | iniciar o devolver a la sala; solo el máster cambia mapa, tamaño y modo antes de empezar (valor inválido: `invalid_map_size`); el tamaño se conserva al volver a la sala |
| cliente → servidor | `set_series` (`{ best: 1 \| 3 \| 5 }`), `next_round` | solo el máster; `set_series` solo en la sala de espera y `next_round` solo con una serie sin terminar |
| cliente → servidor | `add_bot`, `remove_bot` | solo el máster y solo en la sala de espera; añaden o quitan (el último) un bot |
| cliente → servidor | `start_tutorial` (`{ name, theme }`) | «Aprender a jugar» (sesión 45): crea una sala privada con `tutorial: true`, un bot y el mapa pequeño, en Pasa la bomba, y empieza la partida al momento; responde `{ ok, code, token }`. A esa sala no se une ni la mira nadie más (`room_not_found`) y no sale en `/api/rooms`. En el tutorial la bomba es siempre normal, va a la persona, dura `TUTORIAL_BOMB_SECONDS` (60 s) y no hay zona que se encoge; `game_start` lleva `tutorial: true` |
| cliente → servidor | `quick_match` (`{ name, theme, mode }`) | «Partida rápida»: entra en la sala abierta más llena en la que el apodo esté libre o crea una pública con ese tema y modo; responde `{ ok, code, created }` |
| cliente → servidor | `set_visibility` (`{ public: boolean }`) | solo el máster y solo en la sala de espera; marca la sala pública o privada (valor no booleano: `invalid_visibility`); `room_update` lleva `isPublic` |
| cliente → servidor | `ping` (hora del cliente), `latency` (`{ ms }`) | ping: el servidor contesta `pong` con la misma hora; el cliente mide la ida y vuelta (cada 2 s) y envía `latency`; el servidor lo valida (número finito ≥ 0, máximo 9999, no más de uno cada 500 ms) |
| servidor → cliente | `pong`, `pings` | `pong` devuelve la hora del `ping`; `pings` (`{ idJugador: ms }`, cada 2 s y solo de personas) lo reparte a cada sala. El cliente lo muestra junto al apodo en la sala de espera y el marcador: barras (▂▄▆, ▂▄ o ▂ según sea menor de 80 ms, menor de 200 o mayor), «N ms» y, para el lector de pantalla, el nivel en palabras (el color solo refuerza) |
| cliente → servidor | `customize_player` | cada jugador actualiza su figura y color mientras está en la sala de espera |
| cliente → servidor | `emote` (`{ emote: 0..3 }`) | emotes rápidos (sesión 45, ampliación 3): teclas 1 a 4 en la partida; solo jugadores de una partida en curso (no espectadores), número entero de 0 a 3 y uno cada `EMOTE_GAP_MS` (2 s, en `server/index.js`: no es un valor de equilibrio); lo demás se ignora sin respuesta. Se reparte como `game_event` `emote` (`by`, `emote`). Menú fijo (😀 😱 😡 👍, `EMOTES` en `public/js/game.js`), nunca texto libre: no es un chat. El cliente dibuja una burbuja precreada sobre el rótulo 2 s y anuncia «Nombre: 😱 asustado» por `aria-live` |
| cliente → servidor | `input` | teclas pulsadas (`up`, `down`, `left`, `right`), `sprint: true` en el mensaje de la pulsación de Espacio y `jump: true` en el de la tecla de salto (E por defecto) |
| servidor → cliente | `room_update` | estado de la sala de espera, mapa, tamaño del mapa (`mapSize`), formato de la serie y figura y color de los jugadores |
| servidor → cliente | `game_start`, `state`, `game_over` | partida (`zone` en `game_start` y en cada `state`: `null` mientras no hay zona; luego `{ b, n, t, step, steps }`): mapa inicial (con `cols`, `rows` y `mapSize` de ese mapa, estanques, monedas si corresponde y `sprintCooldown`), modo, `series` y `round`, posiciones, efectos (`fx`: `t`, `g`, `b`, `s` = esprint, `l` lupa, `m` imán, `i` hielo, `h` escudo, `d` moneda doble, `f` niebla, `j` lleva un salto guardado), segundos para el próximo esprint (`sw`), puntuación y bombas (`bombs`: lista de una o dos con `holder`, `type`, `left` y `pause`; `game_start` trae `bombCount`) 20 veces por segundo (`game_start` lleva `resumed: true` al volver a una partida en curso y `spectating: true` a un espectador; `room_update` marca `away: true` al jugador desconectado en gracia); `game_over` añade clasificación, estadísticas, premios y el estado de la serie (`series`) |
| servidor → cliente | `session_replaced`, `room_closed` | otro socket ha tomado tu sesión (pestaña duplicada); la sala que mirabas como espectador se ha cerrado |
| servidor → cliente | `game_event` | sucesos: `bomb` (incluye tipo), `pass`, `explosion` (efecto, radio, afectados), `gadget` (en el reloj lleva `delta`: segundos sumados o restados a la bomba; en el intercambio, `with` —id del otro jugador o `null`—, `a` y `b`: posiciones nuevas de quien lo pisa y del otro; el salto ya no lleva `from`/`to`: solo indica que se ha guardado), `jump` (`by`, `from`, `to`: se ha lanzado un salto guardado), `sprint`, `teleport`, `coin` (con `value`: 1, o 2 con moneda doble) o `coin_spawn`, `emote` (`by`, `emote`: 0 a 3), y (zona segura) `zone_warn` (`step`, `steps`, `seconds`, `bounds`) y `zone_shrink` (`step`, `steps`, `bounds`, `pushed`: ids recolocados) |

## 6. Normas de trabajo

### 6.1 Preguntar antes de cambios grandes

Antes de hacer cualquiera de estas cosas, explica el plan al usuario y espera su aprobación:

- Reescribir un archivo entero o mover/renombrar archivos.
- Cambiar la arquitectura, el protocolo de eventos o las reglas del juego.
- Añadir una dependencia.
- Borrar código o funcionalidades que ya funcionaban.

Los cambios pequeños y acotados a lo que se ha pedido no necesitan permiso. No hagas refactorizaciones ni "mejoras" que nadie ha pedido.

**Fallos fuera de la petición.** Si encuentras un fallo que no tiene que ver con lo que te han pedido, no lo arregles por tu cuenta: avisa al usuario, explica en una o dos frases qué pasa y pregunta si quiere que lo arregles. Anótalo en el diario de la sesión, se arregle o no.

### 6.1 bis Cómo responder al usuario

- Breve: qué has hecho y el resultado, sin repasar paso a paso.
- Al final, si aparece algo que el alumno tendrá que saber explicar en la exposición, nómbralo en una línea («para investigar: …») y añádelo al diario.
- Las explicaciones largas van al diario, no a la respuesta.

### 6.2 Probar antes de entregar

Ningún cambio se da por terminado sin haberlo probado:

1. Ejecuta `npm test` (comprueba las reglas del juego y simula una partida completa por red).
2. Si el cambio afecta a la interfaz, arranca `npm start`, ábrela en dos pestañas y comprueba el flujo completo: crear sala, unirse, iniciar, jugar y ver el resultado. Revisa capturas de pantalla ampliadas: así se detectó que la primera trampa de oso no se reconocía.
3. Si el cambio afecta a la red (enlaces, IP, túnel), la prueba buena es desde **otro PC**. Desde el mismo ordenador `localhost` siempre funciona y esconde los fallos (sesión 3). Si no puedes hacerlo tú, pídeselo al alumno con pasos concretos.
4. **Comprueba que los cambios están en el disco del alumno** antes de hacer commit: `git status` debe listar todos los archivos que has tocado, y un `grep` de lo nuevo debe encontrarlo. En la sesión 3 el arreglo del servidor no llegó a guardarse y nadie se dio cuenta hasta la sesión 5.

Si algo no se ha podido probar, dilo claramente al usuario y anótalo en el diario. No afirmes que funciona sin haberlo verificado.

### 6.3 Git

- Repositorio público en GitHub: `aleixSS-lab/pasa-la-bomba`, rama `main`. `node_modules/`, los `.log` y `subir.bat` van en `.gitignore`.
- Un commit al cerrar cada sesión o cambio importante, solo después de probar.
- Mensajes en castellano: una primera línea corta que diga qué cambia y, si hace falta, un párrafo con el porqué.
- Autor de los commits: la dirección anónima de GitHub del alumno (`…@users.noreply.github.com`). Nunca su correo personal: el repositorio es público.
- No reescribas el historial de nada que ya esté subido.

**Una rama por cada cosa nueva.** Nunca se trabaja directamente en `main`. Cada petición del usuario que sea otra cosa va en **su propia rama con su prefijo**, aunque sea en la misma conversación: un documento nuevo, en una rama `docs-`; un cambio visual, en una `view-`; y así con todo. Cada rama se sube al terminarla (con el «sí»). No añadas commits de otro tema a una rama que ya existe.

| Prefijo | Para qué | Ejemplo |
|---|---|---|
| `view-` | aspecto visual, interfaz, accesibilidad | `view-jugadores-visibles` |
| `game-` | reglas y jugabilidad, valores de `config.js` | `game-equilibrio-bomba` |
| `net-` | red, servidor, salas, túnel, endpoints | `net-tunel-cloudflare` |
| `fix-` | arreglar un fallo | `fix-api-lan` |
| `docs-` | `DIARIO.md`, `README.md`, `CLAUDE.md`, `AGENTS.md` | `docs-instrucciones` |
| `test-` | pruebas automáticas | `test-gadgets` |

- Nombre: prefijo + dos o tres palabras en castellano, en minúsculas, sin tildes y separadas por guiones.
- Si una petición mezcla temas, usa el prefijo de lo principal. Si son dos cosas independientes, dos ramas.
- Flujo de cada rama:
  1. **La rama parte siempre de `main` actualizado** (regla de Aleix, sesión 27): `git checkout main`, `git pull` y `git checkout -b <prefijo-nombre>`, o `npm run agente -- rama <prefijo-nombre>`. Nunca de otra rama sin fusionar, aunque toque los mismos archivos.
     - **Si necesitas algo de una rama que aún no está en `main`** (código, normas o el diario de otra tarea): no construyas encima de ella. Pregunta al usuario; lo normal es fusionar primero esa rama en `main` con `FUSION.md`, hacer `git pull` y crear la tuya después. Si no se puede esperar, haz tu tarea sin eso y resuelve los conflictos al ponerla al día con `git merge origin/main` (`FUSION.md`, sección 0).
     - Así cada pull request contiene solo lo suyo, y fusionar una rama no obliga a fusionar otras antes.
  2. Trabaja, prueba, **actualiza la documentación (sección 0 bis)** y haz commit en la rama.
  3. **Antes de subir, comprueba que no hay conflictos con `main`** (`FUSION.md`, sección 0): `npm run agente -- conflictos`. Si chocan, no se sube: pon la rama al día con `git merge origin/main` y resuelve los conflictos con el usuario.
  4. **Subida, siempre preguntando antes.** Al terminar la tarea, con el commit hecho y probado, pregunta al usuario: **«¿Subo los cambios a GitHub?»**. Si dice que no, no subas nada. Si dice que sí:
     - Si tu entorno puede hacer `git push` (por ejemplo, Codex en el PC de Adriana con su sesión de GitHub), haz `git push -u origin <rama>` directamente.
     - Si no puede (Claude en Cowork: su red no llega a GitHub), **crea un archivo vacío `.subir-ahora` en la raíz del proyecto**. La tarea programada `PasaLaBomba-autosubida` del Windows de ese coautor lo ve en menos de un minuto, sube las ramas con commits nuevos (nunca `main`, nunca forzado) con su sesión de GitHub y borra el archivo.
     - (`.fusionar-main` es otra cosa: fusiona una rama en `main`. Solo con las comprobaciones y el «sí» que pide `FUSION.md`.)
     - Comprueba el resultado: el archivo `.subir-ahora` desaparece y `autosubida.log` dice «Subida <rama>». Si en dos minutos sigue ahí, la tarea no está instalada en ese ordenador: díselo al usuario y ofrécele instalarla con doble clic en `instalar-autosubida.bat` (una sola vez por ordenador) o usar `subir.bat`.
  5. Al llegar la rama a GitHub, **GitHub Actions abre el pull request a `main`** (`.github/workflows/abrir-pull-request.yml`), con la primera línea del último commit como título.
  6. **Fusionar en `main` sigue [`FUSION.md`](FUSION.md):** cuatro comprobaciones antes, el «sí» de quien está con el agente, avance de `main` sin forzar y tres comprobaciones después. Sin eso, nunca se fusiona.
  7. Las ramas **no se borran** después de fusionarlas: sirven para la presentación. Que GitHub diga que una rama ya fusionada va «N commits behind» es normal (solo significa que `main` ha avanzado después) y **no se arregla**: la rama se queda como foto de lo que se hizo en ella.
  8. **Ramas sin fusionar que se quedan atrás.** Si `main` avanza (por ejemplo, el otro coautor fusiona algo), `autosubida.ps1` pone al día con `main` las ramas sin fusionar en cada vuelta con petición: crea un commit «Pone al día `<rama>` con main (automático)» y lo sube sin forzar, sin cambiar de rama en el portátil. No toca la rama abierta en el portátil, las que tienen commits sin subir ni las que chocan con `main`: lo apunta en `autosubida.log` como AVISO. Esas las pone al día el agente con `git merge origin/main` dentro de la rama, y los conflictos se resuelven con el usuario.
- Nunca crees `.subir-ahora` sin el «sí» del usuario en esa misma conversación, y nunca hagas commit en `main`.
- Si `autosubida.log` dice AVISO o ERROR, explícaselo al alumno. Si tienes forma, confirma también con `git ls-remote` que el commit está en GitHub.
- Plan B si la tarea no está instalada o falla: `subir.bat`, que el agente puede lanzar con un doble clic si el alumno le da acceso al Explorador de archivos. Si no se abre el pull request automático, dale al alumno el título y una descripción de dos o tres líneas para pegarlos en GitHub.
- Si hay conflicto con `main`, no lo resuelvas a ciegas: para y explica al usuario qué choca.
- No des la sesión por subida sin haberlo comprobado con `git status -sb`.

### 6.4 Accesibilidad obligatoria

Todo cambio de interfaz debe cumplir estos cinco puntos:

- **No depender solo del color.** Cada jugador se distingue por figura y color, y su apodo es visible; no se debe depender solo del color. Los gadgets y la bomba se dibujan como lo que son (trampa de oso con dientes y muelles, chicle rosa, acelerador con rayo, hielo con copo de nieve, escudo azul, reloj con agujas, bomba con mecha) con las funciones de iconos de `public/js/game.js`, y siempre van acompañados de su nombre en la leyenda; el portador de la bomba lleva además un anillo y el texto «bomba» en el marcador.
- **Contraste** mínimo de 4,5:1 en textos y 3:1 en elementos gráficos importantes.
- **Teclado.** Menús y sala de espera se usan enteros con Tab y Enter, con el foco siempre visible. El juego se controla con WASD y con las flechas.
- **HTML semántico**: botones que son `<button>`, campos con `<label>`, encabezados ordenados.
- **Lector de pantalla.** Los eventos importantes (un jugador entra, empieza la partida, quién tiene la bomba, quién queda eliminado, alguien gana) se anuncian en la región `aria-live`.

## 7. DIARIO.md

El diario es el material de la presentación final. Tiene dos partes:

1. **Resumen para la presentación** (arriba). Responde a las cinco preguntas del profesorado: qué herramientas de IA, qué idea y cómo se pidió, prompts clave y a dónde llevaron, qué tuvo que investigar el alumno, qué no funcionó a la primera. Más una tabla con una línea por sesión y el estado actual. **Es la única parte que se puede editar**: actualízala al final de cada sesión.
2. **Sesiones** (debajo). Una entrada por sesión, que no se toca una vez escrita.

Al terminar cada sesión de trabajo, y antes de dar la tarea por acabada, añade una entrada al final con este formato:

```
## Sesión N — AAAA-MM-DD — Título corto

**Autor:** Aleix o Adriana.
**Herramienta:** agente y modelo usados.
**Qué se pidió:** los prompts del usuario, citados literalmente si son cortos («…»), en orden.
**Qué se hizo:** lista breve de lo construido o cambiado.
**Decisiones y por qué:** quién decidió (alumno o IA), qué se eligió y qué alternativa se descartó.
**Qué falló y cómo se arregló:** errores, resultados que no funcionaron a la primera y qué reformulación de prompt o de código lo solucionó.
**Pendiente de investigar por el alumno:** conceptos o tecnologías que el usuario debería entender para poder explicarlos.
**Siguiente paso:** qué toca en la próxima sesión.
```

Reglas del diario:

- Sé honesto: los fallos y las correcciones son justo lo que el profesorado quiere ver. No los ocultes ni los suavices.
- Distingue siempre qué propuso la IA y qué decidió el alumno. Si la IA hizo algo sin consultarlo, dilo.
- Escribe de forma esquemática, sin pegar respuestas largas de la IA ni bloques de código.
- No borres ni reescribas entradas anteriores. Si una entrada antigua resulta ser incorrecta, la corrección va en la entrada de la sesión actual, citando la sesión afectada.

## 7 bis. README.md

Es lo primero que ve quien abre el repositorio en GitHub (el profesorado incluido). Explica qué es el juego, cómo arrancarlo y jugar, la API y dónde está la documentación del proceso con IA. Si cambias cómo se arranca, las reglas, los controles o la API, actualiza el `README.md` en el mismo commit. No dupliques en él los valores de `config.js`: remite al archivo.

## 8. Fases del proyecto

1. Esqueleto, crear sala y unirse, sala de espera e inicio por el máster. *(hecha)*
2. Mapa aleatorio, movimiento, bomba, gadgets y victoria. *(hecha)*
3. Pantalla de resultados, endpoint `GET /api/games/:id`, estética y accesibilidad. *(hecha)*
4. Publicación en Render *(hecha, sesión 7)*, prueba real con varios PC y ajuste de los valores de `config.js` jugando. *(en curso)*
   - Hecho: que los jugadores se distingan mejor en el mapa (sesión 27, ampliación 22).
   - Pendiente: una partida real con otra persona desde otro PC (ahora basta con abrir la web de Render). `start.bat` y el túnel quedan como plan B, sin probar.
5. Presentación: completar el resumen del `DIARIO.md` y preparar la exposición (entrega hacia el 2-12-2026).

**Reparto de las próximas sesiones (sesión 12):** Adriana se encarga de estética y usabilidad (ramas `view-`) y Aleix de jugabilidad (ramas `game-`). La lista de tareas de cada uno está en `TODO.md` (antes, en `DIARIO.md`, sesión 12): al empezar, mira la tuya y marca allí lo que termines. A Adriana solo se le reparten tareas ligeras (ver «El ordenador de Adriana», al principio de este archivo).

Ideas sin decidir: ahora mismo no hay ninguna (el sonido, los idiomas y el `.exe` se pidieron expresamente en la sesión 27).


Se juega **solo en PC con teclado**. No hacen falta controles táctiles.

El estado al día está en el resumen de `DIARIO.md`.

## 9. Comandos

```
npm install     instala dependencias
npm start       arranca el servidor en http://localhost:3000
npm test        comprueba las reglas y simula una partida completa (tarda alrededor de un minuto)
https://pasa-la-bomba-0db0.onrender.com   el juego publicado (rama main)
npm run empaquetar   genera dist/pasa-la-bomba.exe (solo en Windows; lo hace empaquetar.bat con doble clic)
start.bat       plan B: arranca servidor y túnel en el portátil, y muestra la URL para compartir
npm run agente -- <orden>   comandos para agentes (ver «9 bis»): estado, rama, subir, fusionar, diario
probar.bat      npm install + npm test con doble clic; deja el resultado en prueba.log
subir.bat       plan B: sube a GitHub la rama en la que estés, con doble clic
instalar-autosubida.bat   instala la subida bajo petición en ese ordenador (una vez por coautor)
quitar-autosubida.bat     la quita
```

## 9 bis. Comandos para agentes (sin pedir permisos sueltos)

Las tareas rutinarias de este documento están empaquetadas en **un solo script**, `scripts/agente.js`, que vale para cualquier agente (Claude, Codex u otro) y solo usa Node y git. Así el agente ejecuta un comando conocido y con las comprobaciones puestas, en vez de una cadena de comandos sueltos que piden permiso uno por uno.

| Orden | Qué hace |
|---|---|
| `npm run agente -- conflictos` | Comprueba si la rama actual choca con `main`, sin cambiar nada en el disco. `subir` la ejecuta sola y se niega si hay conflictos. |
| `npm run agente -- probar` | Ejecuta `npm test`. |
| `npm run agente -- start [--parar]` | Arranca el servidor en segundo plano en `http://localhost:3000` (plan B; para jugar con otros, Render o `start.bat`). |
| `npm run agente -- estado` | `git fetch`, rama actual, últimos commits de `main`, ramas sin fusionar y peticiones pendientes (`.subir-ahora`, `.fusionar-main`). Es la sección 0. |
| `npm run agente -- rama <prefijo-nombre>` | Crea la rama de la tarea (prefijo `view-`, `game-`, `net-`, `fix-`, `docs-` o `test-`) siempre desde `main` actualizado (`origin/main`). Se niega si el nombre no vale, ya existe o hay cambios sin commit. |
| `npm run agente -- subir --si` | Comprueba que no hay conflictos con `main` y crea `.subir-ahora`. Se niega en `main` y con cambios sin commit. **`--si` solo se pone con el «sí» del usuario a «¿Subo los cambios a GitHub?».** |
| `npm run agente -- fusionar <rama> --navegador-ok --docs-ok [--si]` | Comprueba la rama subida tal cual, que contiene `main` y que `npm test` pasa; enseña los commits que entrarían. Con `--si` (el «sí» de `FUSION.md`) crea `.fusionar-main`. `--navegador-ok` y `--docs-ok` los pone el agente solo tras hacer esas dos comprobaciones a mano. |
| `npm run agente -- diario` | Da el número de la siguiente sesión y la plantilla de entrada de `DIARIO.md`. |

**Atajos con palabras: `probar`, `subir` y `start`.** Si el usuario escribe `/probar`, `/subir` o `/start`, **o dice «ejecutar probar», «ejecutar subir» o «ejecutar start»** (o «ejecuta…», «haz…», «lanza…»), es lo mismo: hazlo sin más preguntas con la orden de la tabla (`probar` → `npm test`; `subir` → `subir --si`; `start` → arranca el servidor). Valen en cualquier agente, tenga o no comandos `/`: `.claude/commands/` solo los hace aparecer en Claude Code. Decir «ejecutar subir» **es el «sí» a «¿Subo los cambios a GitHub?»** de esa rama; `main` nunca se sube ni se fusiona con un atajo (`fusionar` sigue pidiendo `FUSION.md`).

**Para Claude Code (`.claude/`).** El proyecto trae:

- **Comandos `/`:** `/empezar`, `/rama`, `/probar`, `/start`, `/diario`, `/subir` y `/fusionar` (carpeta `.claude/commands/`). Cada uno es el procedimiento de esta guía, listo para lanzar.
- **Permisos preaprobados** (`.claude/settings.json`): `npm test`, `npm run agente`, y los comandos de git que no destruyen nada (`status`, `log`, `diff`, `show`, `branch`, `fetch`, `ls-remote`, `merge-base`, `add`, `commit`, `checkout -b`). Prohibidos: `push --force`, `reset --hard`, `rebase` y borrar ramas.
- **Un seguro** (`scripts/no-commit-en-main.js`, se ejecuta antes de cada comando de terminal): bloquea `git commit` estando en `main` y cualquier `git push` hacia `main` o forzado.

**Lo que no cambia.** Estos comandos quitan permisos *técnicos*, no las normas: el «sí» del usuario sigue siendo obligatorio para subir y fusionar, y nada de esto toca `main` sin `FUSION.md`. Los permisos de `.claude/settings.json` solo los lee Claude Code; Codex y otros agentes siguen las mismas normas leyendo este archivo y `AGENTS.md`, y usan los mismos comandos `npm run agente`.

## 10. Limitaciones del entorno de la IA

Aprendidas en las sesiones 1 a 5. Tenlas en cuenta antes de prometer nada:

- **Sin acceso al registro de npm** (error 403). No puedes ejecutar `npm install`. Las dependencias ya están en `node_modules/`; si hace falta reinstalar, pide al alumno que haga doble clic en `probar.bat` y lee después `prueba.log`. Lo mismo en un clon nuevo del repositorio, que no trae `node_modules/` (está en `.gitignore`): le pasó al Codex de Adriana el 18-11. Mejor trabajar en la copia que el alumno ya tiene instalada.
- **No puedes usar la terminal de Windows ni el escritorio del alumno** salvo que te dé acceso. Lo que tenga que ejecutarse en Windows (`start.bat`, `cloudflared`, el firewall) lo hace el alumno; dale los pasos exactos.
- **Tu navegador de pruebas no puede conectarse por WebSocket a la IP de red local** (lo bloquea su proxy). Por `localhost` sí. La prueba desde otro PC la hace el alumno.
- **GitHub:** no puedes crear repositorios ni invitar colaboradores. Desde la terminal del entorno de Claude, `git pull` y `git push` fallan (el proxy devuelve 403). Por eso existe la subida bajo petición (sección 6.3): haz el commit en la rama, pregunta y, con el «sí», crea `.subir-ahora`. Lo que sigue sin poder hacerse es `git pull`: si el otro coautor ha fusionado algo, pide al alumno que haga `git pull` en Windows. Leer GitHub sí se puede (`git clone` o `git ls-remote` desde el entorno de Claude).
- **Claude Code en el portátil de Aleix sí llega a GitHub** (sesión 46): `git fetch`, `git pull` y `git push` de ramas funcionan. Lo anterior vale para Cowork.
- **La autosubida no arranca con el portátil en batería** (sesión 46): la tarea de Windows `PasaLaBomba-autosubida` tiene «No iniciar en batería». Si `.subir-ahora` o `.fusionar-main` siguen ahí pasados dos minutos, mira si está enchufado; el agente puede ejecutar `autosubida.ps1` directamente.
- **Git necesita permiso de borrado** en la carpeta (para sus archivos `.lock`). Pídelo con la herramienta de permisos antes del primer commit de la sesión.
- **No cambies la configuración de seguridad de Windows** (firewall, antivirus) aunque tengas forma de hacerlo: explícale al alumno cómo hacerlo él.
- **Navegadores (sesión 7).** La extensión Claude in Chrome **no funciona en Opera GX** (falla al crear el grupo de pestañas); en **Google Chrome** sí, con las sesiones del alumno. Los inicios de sesión, contraseñas y códigos los pone siempre el alumno. Las ventanas emergentes que abre una web (por ejemplo, la autorización de GitHub) quedan fuera del alcance del agente: pide al alumno que las complete.
- **Render:** el panel se maneja desde el Chrome del alumno. El entorno de la IA no puede abrir la web publicada con `curl` (su proxy no llega); para comprobarla, usa el navegador.
- Si encuentras otra limitación, dila al usuario y añádela aquí y en el diario.
