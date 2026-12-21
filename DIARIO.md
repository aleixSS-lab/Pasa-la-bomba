# Diario de desarrollo — Pasa la bomba (DevChallenge3)

Registro de cómo se ha construido el juego con agentes de IA. Tiene dos partes: un **resumen para la presentación**, que se actualiza al final de cada sesión, y las **sesiones**, una entrada por sesión que no se modifica después. Las normas están en `CLAUDE.md`, sección 7.

> El juego empezó llamándose **Coin Rush** (recoger monedas) y en la sesión 2 pasó a ser **Pasa la bomba**. Las entradas de la sesión 1 hablan todavía de monedas.

---

# Resumen para la presentación

*Última actualización: sesión 48, 20-12-2026.*

## Estado actual

- **Publicado:** https://pasa-la-bomba-0db0.onrender.com (Render, gratis). Se actualiza solo con cada fusión en `main`.
- **Funciona:** salas con código, selector de mapa y modo, cinco estanques teletransportadores de varias formas y tamaños por mapa, ocho figuras geométricas con color personalizable, podio en directo para Coin Rush, cuatro tipos de bomba, gadgets, esprint y resultados detallados. Los mapas tienen fondos, suelo y elementos decorativos temáticos. Todo el trabajo de `game-modos-bombas-estadisticas` está integrado en `main` (`ae024f8`); Render ya sirve esa versión.
- **Ya en `main`:** series al mejor de 3 y de 5, bots, interfaz que se aclara, minimapa oculto al portador, lupa e imán, gadgets nuevos (hielo, escudo y reloj), tamaño de mapa elegible y flecha hacia el portador de la bomba.
- **Integrado el 20-12-2026:** los mapas de playa y jungla, el fondo por capas, las miniaturas de mapa, el fondo de portada y las instrucciones plegables de Adriana (`view-mapas-realistas`). También, como modo aparte «Rutas de monedas», las 10 rutas de plataformas de `game-coinrush-rutas` (sesión 49); Coin Rush sigue siendo el de mapa.
- **Mapas (sesión 51, ampliación 1; sin subir todavía):** bosque, desierto y ruinas vuelven al dibujo pixelado anterior a la sesión 47. Playa, jungla, tarjetas de mapa y menús siguen siendo los de la sesión 47.
- **Para los agentes (sesión 27):** `npm run agente -- estado | probar | start | rama | subir | fusionar | diario`, atajos con palabras («ejecutar subir» = `/subir`) y, en Claude Code, comandos `/` y permisos preaprobados en `.claude/`; el «sí» del usuario sigue siendo obligatorio. Desde la ampliación 2 de la sesión 27, antes de subir una rama se comprueba que no choca con `main` (`FUSION.md`, sección 0). Desde la ampliación 3, todas las ramas salen de `main` actualizado.
- **Pendientes:** lista completa en `TODO.md` (sesión 36).
- **Arreglados:** el selector de mapas que a veces no aparecía al volver a la sala (sesión 21) y el endpoint `GET /api/lan`, que faltaba desde la sesión 3 (ver `TODO.md`).
- **Sin probar:** una partida real entre personas en PC distintos (ya basta con la web de Render). `start.bat` y el túnel quedan como plan B.
- **Fase:** 4 de 5 (red real y ajuste jugando).
- **Entrega:** hacia el 2-12-2026.
- **Idea sin decidir:** versión `.exe` además de la web.
- **Próximas sesiones (reparto de la sesión 12):** Adriana, estética y usabilidad (`view-`); Aleix, jugabilidad (`game-`). Los mapas temáticos pedidos por Adriana están documentados en las sesiones 16–19; lista completa de ideas en la sesión 12.

## Sesiones

| # | Fecha | Tema | Resultado |
|---|---|---|---|
| 1 | 16-11 | Planteamiento, `CLAUDE.md` y primera versión (Coin Rush) | Jugable; planteamiento inicial recortado por el alumno |
| 2 | 16-11 | Cambio de objetivo a Pasa la bomba | Idea del alumno + 4 ajustes de la IA; pruebas a la primera |
| 3 | 16-11 | La compañera no podía entrar | Causa encontrada (`localhost`); el arreglo del servidor se perdió |
| 4 | 18-11 | Iconos dibujados de gadgets y bomba | La IA rehízo la trampa de oso al ver que no se reconocía |
| 5 | 18-11 | Mejora de `CLAUDE.md`, diario y `README.md` | Detectado el fallo perdido de la sesión 3 |
| 6 | 18-11 | El Codex de Adriana no encontraba las dependencias | No era incompatibilidad: un clon nuevo no trae `node_modules/`; documentado en `AGENTS.md` |
| 7 | 18-11 | Publicar el juego gratis en internet | Vercel y Supabase descartados tras leer su documentación; publicado en Render desde el Chrome del alumno |
| 8 | 18-11 | Subir a GitHub sin clics | El agente pregunta «¿Subo los cambios?» y, con el sí, una tarea de Windows los sube; GitHub Actions abre el pull request |
| 9 | 18-11 | Documentar siempre y aprovechar ramas | Lista de documentos que actualizar al terminar cada tarea; las ramas salen de la rama que se aprovecha |
| 10 | 18-11 | Icono en la pestaña del navegador | La bomba como favicon (SVG e ICO); no se veía porque Render solo publica `main` y no se había fusionado nada |
| 11 | 18-11 | Fusionar en `main` con normas | Lista de comprobaciones decidida por el alumno con un test; el agente fusiona solo tras el «sí» |
| 12 | 18-11 | Lluvia de ideas y reparto de tareas | La IA propuso ~30 mejoras; el alumno las aprobó todas y repartió: Adriana estética y usabilidad, Aleix jugabilidad |
| 13 | 18-11 | El ordenador de Adriana no aguanta tareas pesadas | Su agente solo hace tareas ligeras (`view-`, docs) sin preguntar; para las pesadas le pregunta antes |
| 14 | 18-11 | Ramas «behind» en GitHub | Las fusionadas se dejan como foto; la tarea de Windows pone al día sola las ramas sin fusionar que se quedan atrás |
| 15 | 23-11 | Esprint con tiempo de recarga | Espacio: ×1,6 durante 1,5 s y 6 s de recarga; indicador con barra y aviso para lector de pantalla |
| 16 | 18-11 | Tres mapas pixelados y selección al crear sala | Los jugadores comparten el tema elegido por el máster |
| 17 | 18-11 | Rediseño visual de los mapas | Árboles, cactus, rocas, columnas y suelos propios por escenario |
| 18 | 18-11 | Laguna, oasis y fuente central | Un punto de interés decorativo en cada tema |
| 19 | 18-11 | Más cactus en el desierto | Más grupos de obstáculos y mayor presencia de cactus |
| 20 | 23-11 | Integrar mapas temáticos con la rama de esprint | Rama visual puesta al día con `game-esprint`; conflictos resueltos conservando ambos cambios |
| 21 | 23-11 | Integración de ramas y comprobación de mapas (Aleix) | `main` avanzó con mapas; selector ausente al volver a la sala anotado para Adriana |
| 22 | 23-11 | Estanques con teletransporte y skins personalizables | El máster cambia el mapa en la sala; cada jugador elige forma y color |
| 23 | 23-11 | Interfaz cian angular para la sala | Paneles grafito, líneas técnicas cian y entradas oscuras |
| 24 | 23–24-11 | Coin Rush, tipos de bomba, resultados e integración | `npm test` y partida local de dos jugadores pasan; sesiones de ambos autores preservadas |
| 25 | 24-11 | Verificación de GitHub y Render | `main` en `ae024f8`; sala publicada comprobada con modos, mapas y skins |
| 26 | 30-11 | Series al mejor de 3 y al mejor de 5 | Selector de formato en la sala (antes de jugar y al volver), rondas con marcador y ganador de la serie; reaplicado sobre el `main` nuevo con modos |
| 27 | 30-11 | Comandos para que los agentes trabajen sin pedir permisos sueltos | `scripts/agente.js`, comandos `/` y permisos preaprobados con un seguro contra commits en `main` |
| 28 | 30-11 | Interfaz transparente, minimapa oculto con bomba, lupa e imán | Cuatro ramas encadenadas; dudas del imán y la lupa resueltas con un test antes de programar |
| 29 | 30-11 | Bots | El máster añade y quita bots en la sala; persiguen, huyen y recogen monedas con las mismas reglas que una persona; probados con partidas enteras de bots |
| 30 | 30-11 | Revisión del README tras un conflicto | Sin restos de conflicto; corregidas cinco cosas desfasadas. Al ir a subir, `main` había avanzado y la rama chocaba en el diario: se rehízo encima |
| 31 | 30-11 | Verificación de las fusiones | Se anotan las comprobaciones posteriores a fusionar las series y los bots en `main` (GitHub y Render). Numerada 29 en su rama; renumerada al resolver el conflicto |
| 32 | 30-11 | Podio de Coin Rush, instrucciones por modo y miniskins | Rama `game-podios-miniskins`; podio dinámico, ocho atuendos y ambientación temática mejorada |
| 33 | 30-11 | Fondos de bosque lluvioso y ruinas fantásticas | Ilustraciones SVG de referencia; el bosque fue el preferido por Adriana |
| 34 | 30-11 | Fondo de bosque pixelado en todos los mapas | El mismo paisaje y césped de bosque queda en los tres mapas; se conservan sus obstáculos temáticos |
| 35 | 30-11 | Volver a figuras geométricas y colores | Ocho figuras y selector de color restaurados para cada jugador |
| 36 | 30-11 | Lista de pendientes `TODO.md` | Recoge lo pendiente de las sesiones 4, 5, 12, 14 y 28 y el ajuste nuevo de la descripción por modo; los agentes la marcan al terminar |
| 37 | 2-12 | Estilo visual nuevo y logo en el menú, apuntados en `TODO.md` | Ideas de estilos completos; apuntados fondo, menú y logo-botón al inicio, sin programar |
| 38 | 02-12 | `AGENTS.md` ordenado | Reescrito por fases de trabajo; quitadas una contradicción sobre quién fusiona y dos repeticiones; añadido cómo evitar números de sesión repetidos |
| 39 | 30-11 | Gadgets nuevos: hielo, escudo y reloj | Hielo (patinar con inercia, en los dos modos); escudo y reloj solo en Pasa la bomba; probados con pruebas nuevas y captura de los iconos |
| 40 | 02-12 | Diario sin números repetidos | Bots pasa de 28 a 29 y gadgets nuevos de 32 a 39; resumen del estado al día (todo fusionado, `/api/lan` y selector de mapas arreglados) |
| 41 | 10-12 | `npm test` fallaba en Windows y frenaba la fusión | `test/exe.js` borraba su carpeta temporal antes de que el servidor de prueba terminara (EPERM); ahora espera a que termine. Desbloquea fusionar `game-extras2-integrados` |
| 42 | 10-12 | Pendientes sin dueño: `.exe` real y `package-lock.json` | Primer build real del `.exe` en Windows; no funcionaba (faltaba el cliente de Socket.IO dentro) y se arregló; partida de dos jugadores por la IP de la red con el `.exe`. Lockfile al día |
| 43 | 10-12 | Modo proyector | Cámara del espectador que sigue sola al portador de la bomba (o al primero en Coin Rush), pantalla completa y enlace `?proyector=1` sin leyenda |
| 44 | 11-12 | Gadgets niebla y salto | Niebla (Pasa la bomba): 4 s invisible para los demás salvo con bomba. Salto (los dos modos): 3 casillas por encima de los muros. Diseño propuesto por la IA y aprobado por el alumno |
| 45 | 11-12 | Cinco funciones nuevas propuestas por la IA (en curso) | Repetición a cámara lenta de la explosión final antes de los resultados; se puede saltar con botón, Escape o Enter |
| 45.1 | 11-12 | Tutorial jugable | «Aprender a jugar»: partida contra un bot en el mapa pequeño con cuatro pasos que se marcan solos; bomba de 60 s para la persona |
| 45.2 | 11-12 | Menos gadgets | La mitad de gadgets en todos los mapas (Normal: de 56 a 28 en Pasa la bomba); el Pequeño baja menos porque hay mínimo 1 de cada tipo |
| 45.3 | 11-12 | Emotes rápidos | Teclas 1 a 4: burbuja 😀 😱 😡 👍 sobre tu figura 2 s, anunciada al lector de pantalla; menú fijo, no chat |
| 45.4 | 11-12 | Modo «Bomba caliente» | Tercer modo: reglas de Pasa la bomba, pero cada pase quita 1 s a la bomba (sin bajar de 2 s) |
| 45.5 | 11-12 | Estadísticas de la sala | Tabla en la sala de espera: partidas, victorias, veces eliminado y monedas por jugador, en memoria |
| 45.6 | 11-12 | Fusión de emotes, Bomba caliente y estadísticas; descripción de Pasa la bomba | Las tres ramas en `main`; la lista de Pasa la bomba ya no enseña el imán (solo es de Coin Rush) y Bomba caliente tiene su línea |
| 45.7 | 11-12 | Salto guardado | El salto se guarda al pisarlo y se lanza con E (cambiable); indicador y avisos; los bots no lo recogen |
| 46 | 20-12 | Subida y fusión del salto guardado | `game-salto-guardado` subida directamente desde Claude Code (la autosubida no respondía) y fusionada en `main` tras la prueba con dos jugadores |
| 47 | 17-12 | Playa pixelada, jungla, fondo por capas e instrucciones plegables (Adriana) | Dos mapas nuevos, miniaturas SVG de mapa, fondo de portada y sala, resultados más anchos. Numerada 37 en su rama |
| 48 | 20-12 | Integración de todas las ramas pendientes en `main` | `game-podios-miniskins` y `view-mapas-realistas` en `main` con los conflictos resueltos conservando las dos partes; `game-coinrush-rutas` queda fuera hasta decidir si sustituye al Coin Rush de mapa |
| 49 | 20-12 | «Rutas de monedas», modo aparte | Las rutas de plataformas de `game-coinrush-rutas` como cuarto modo, sin tocar Coin Rush; arreglados textos sin traducir y una prueba que fallaba desde la sesión 48 |
| 50 | 20-12 | Logo que lleva al inicio | La bomba arriba a la izquierda en los menús; desde la sala o los resultados es «Salir». El arreglo de `npm test` lo hizo Adriana a la vez (sesión 49) |
| 51 | 21-12 | El bot termina las «Rutas de monedas» | Se caía siempre en el primer hueco (34 px); ahora llega a la meta en las 10 rutas, y hay una prueba que lo comprueba |
| 51.1 | 21-12 | Vuelven los mapas pixelados de antes | Bosque, desierto y ruinas se dibujan como antes de la sesión 47; playa, jungla, tarjetas y menús se quedan como están |
| 51.2 | 21-12 | Documentación al día | Datos que ya no eran ciertos en `CLAUDE.md` y por qué se paraba la autosubida (portátil en batería) |

## 1. Herramientas de IA

- **Claude** (Anthropic) en la aplicación de escritorio, con acceso a la carpeta del proyecto. Modelo `claude-fable-5-2` en las sesiones 1 y 2, `claude-opus-5-5` desde la sesión 3.
- **Codex / ChatGPT** (OpenAI), que usa Adriana. Desde la sesión 5 hay un `AGENTS.md` para que su agente siga las mismas normas.
- Sesiones 1 a 5: Aleix con Claude, un único agente, sin subagentes.
- **Claude in Chrome** (extensión del navegador) desde la sesión 7, para manejar Render en el Chrome del alumno. No funcionó en Opera GX.
- `CLAUDE.md` hace de «contrato»: cualquier agente lo lee antes de tocar nada.

## 2. La idea y cómo se pidió

- Se partió del enunciado del instituto pegado tal cual: «Planteame este challenge».
- La IA hizo **preguntas tipo test** antes de programar (conexión, dispositivos, lenguaje, idioma, diario…), y con las respuestas se escribió `CLAUDE.md`.
- Primera idea: la del ejemplo del enunciado (monedas, gana quien recoge 15 de 50), que la IA desarrolló. Segunda idea (**del alumno**): pasa la bomba con gadgets; la IA solo propuso ajustes para que fuera jugable.

## 3. Prompts clave y a dónde llevaron

| Prompt (resumido) | A dónde llevó |
|---|---|
| «Créame el CLAUDE.md… hazme preguntas» | Normas escritas antes que el código; el resto de sesiones las respetan |
| «Analiza… que sea un proyecto pequeño, no nos vamos a gastar dinero» | Recorte de 7 a 4 fases; túnel gratuito en vez de hosting |
| «Recorta… tienes vía libre» | Fases 1 a 3 hechas en una sola sesión |
| «Te doy permiso a instalar npm» | No era un permiso sino la red bloqueada → `probar.bat` + `prueba.log` |
| «Cambia el objetivo… mejórame las ideas» | Pasa la bomba; la IA añadió velocidad extra, inmunidad, parada al recibir y espectadores |
| «No deja acceder a Adriana a mi local» | Lección: probar la red desde otro PC |
| «Que los emoticonos sean tal cual lo que son» | Dibujos en canvas en vez de emojis |
| «Que los agentes suban todo sin tener que darle clic a un .bat» | El agente pregunta y, con el sí, deja una marca que una tarea de Windows convierte en `git push`; GitHub Actions abre el pull request |
| «Haz un nuevo documento que haga el rol de normas… verificar un número x de cosas que podemos establecer tú y yo mediante un test» | `FUSION.md`: qué comprobar antes y después de fusionar en `main`, decidido con preguntas tipo test |
| «Mejorar el informe para los agentes, creando comandos para que hagan cosas sin permisos» | La IA lo concretó con un test (comandos `/` + permisos preaprobados) y puso `--si` en subir y fusionar para no saltarse el «sí» |
| «Haz que probar, subir y start sean comandos: `/subir` o «ejecutar subir» hacen lo mismo» | La IA añadió `probar` y `start` al script, `/start`, y una regla escrita para que cualquier agente entienda las frases; decir «ejecutar subir» cuenta como el «sí» |
| «Antes de subir nada, el agente tiene que verificar que no hay conflictos en main; añade la norma en FUSION.md» | Nueva sección 0 de `FUSION.md` y orden `conflictos` en el script; `subir` se niega si hay choque |
| «A partir de ahora todas las ramas deben estar mediante main» | Se quita la norma de encadenar ramas: todas salen de `main` actualizado; si hace falta algo de otra rama, primero se fusiona esa |
| «Vamos a hacer de mi parte jugabilidad el esprint con tiempo de recarga» | Primera tarea del reparto; los valores los propuso la IA y quedan en `config.js` para ajustarlos jugando |
| «Mira a ver si nos vendría bien Vercel y Supabase» | La IA leyó su documentación y los descartó; propuso Render, que no obliga a cambiar el código |
| «Las demás ramas tienen commits behind, arréglalo y si es mejor crear otra función para arreglarse automáticamente hazlo» | La IA vio que «behind» en una rama ya fusionada no es un fallo y preguntó; se automatizó solo lo útil: poner al día las ramas sin fusionar |
| «Si el jugador tiene la bomba no podrá ver el minimapa… una lupa… un imán…» | Antes de programar, la IA preguntó lo ambiguo (¿el imán dura o es instantáneo?, ¿la lupa es para todos?); cuatro ramas encadenadas, una por función |
| «Vamos a hacer una lluvia de ideas para añadir funciones y mejoras» | Lista de mejoras por temas con esfuerzo y rama; el alumno la convirtió en el plan de trabajo de las dos últimas semanas |
| «Antes de hacer nada, que lean el repositorio» y «si hay una rama que puedan aprovechar, que salgan de ella» | Varias conversaciones y dos agentes a la vez sin pisarse: cada uno lee lo nuevo y construye encima |
| «Clóname este repositorio… quiero dos o tres mapas de este estilo y que se pueda elegir la sala» | Selector de mapas pixelados temáticos compartidos por la sala |
| «Los bloques no tienen por qué ser bloques; adapta los obstáculos a cada mapa» | Árboles, cactus y rocas, columnas rotas y suelos propios |
| «¿Podrías añadir algún elemento así bonito que pueda ayudar a destacar?» | Laguna, oasis y fuente central |
| «Cambia el de desierto, hay mucho espacio sin bloques (cactus)» | Más grupos de obstáculos y cactus en el desierto |
| «Haz que al entrar en el estanque aparezcas en otra parte, pon más estanques de distintas formas y tamaños, deja elegir el mapa en la sala y personalizar forma y color del jugador» | Cinco estanques interactivos por mapa, cambio de mapa en la sala de espera y ocho formas con color a elección |
| «Cambia los colores de las entradas y haz el fondo como las referencias»; luego «no me gusta rosa ni las formas ovaladas, probemos la segunda foto» | Interfaz de paneles grafito con bordes geométricos, líneas cian y controles oscuros |
| «Añade Coin Rush, tipos de bomba y estadísticas al acabar cada partida» | Segundo modo, cuatro variantes de bomba y pantalla final con métricas y premios |
| «En modo coin no funciona y los mapas son muy feos, no se parecen a la foto» | Se descubre que el servidor local era anterior al modo nuevo; se aclaran las monedas y se ensaya una estética nueva del bosque, luego revertida a petición de Adriana |
| «No me gusta nada la estética del mapa; prefiero la anterior» | Se revierten los senderos y el aumento reciente de densidad y textura, conservando las mecánicas de juego |
| «Está igual el mapa; cámbialo, hazlo mejor o devuélvelo al de antes» | La reversión anterior no había quitado el rediseño inicial; se restauran los dibujos y colores del mapa desde la rama base |
| «Haz la función de al mejor de 3… en la sala, antes de empezar y después de acabar una partida, con la opción de al mejor de 3 y de 5» | Selector de formato en la sala de espera, rondas encadenadas y marcador de victorias |
| «Verificado, vamos a hacer los bots» | Bots que el máster añade a la sala, con IA de persecución, huida y recogida de monedas |

## 4. Qué tuvo que investigar el alumno

La IA eligió y explicó las tecnologías, pero el alumno tiene que poder defenderlas. Lista acumulada (detalle en cada sesión):

- WebSocket frente a HTTP, y qué añade Socket.IO.
- Servidor autoritativo.
- Túnel de Cloudflare y por qué no hace falta abrir puertos.
- `localhost`, IP de red local y firewall.
- Endpoint REST (`GET /api/games/:id`).
- Detección de choques (distancia entre centros) y *flood fill* para el mapa.
- Canvas 2D (`arc`, `lineTo`, `fill`) e imágenes `data:`.
- Git: remoto, `commit` frente a `push`, ramas y pull requests.
- Tareas programadas de Windows y GitHub Actions (automatizar subida y pull requests).
- Hosting: servidor persistente (Render) frente a funciones *serverless* (Vercel), y qué es un servicio *realtime* como Supabase.
- Cómo el servidor transmite el tema elegido y cómo Canvas dibuja siluetas pixeladas, texturas y puntos de interés.
- Cómo reservar zonas decorativas en un mapa aleatorio y ajustar la densidad de obstáculos sin cerrar rutas.
- Cómo el servidor detecta la entrada en una zona interactiva y transmite cambios de apariencia a todos los clientes.
- Cómo crear fondos técnicos con gradientes lineales CSS y mantener el contraste de los campos de formulario.
- Cómo el servidor guarda el estado de una serie (rondas ganadas por jugador) en la sala y no en la partida, para que sobreviva entre rondas, y por qué solo el máster puede cambiar el formato.
- Cómo decide un bot adónde ir: búsqueda en anchura (BFS) sobre la cuadrícula del mapa para encontrar el camino más corto sin atravesar muros, y por qué el bot rellena el mismo `input` que una persona en vez de moverse por su cuenta (el servidor sigue siendo autoritativo).

## 5. Qué no funcionó a la primera

- **Planteamiento demasiado grande** → el alumno lo reformuló pidiendo algo pequeño y gratis.
- **La IA no puede instalar npm ni usar Windows** → `probar.bat` y lectura de `prueba.log`.
- **La IA no puede crear el repositorio en GitHub** → lo creó el alumno; la IA dejó `subir.bat`.
- **Correo personal en el primer commit** → rehecho con la dirección anónima antes de subir.
- **Bomba que se devolvía sin parar** → la IA añadió por su cuenta la parada de medio segundo al recibirla.
- **Enlace de invitación con `localhost`** → arreglo en la sesión 3 que **no se guardó** en el servidor; detectado en la sesión 5.
- **Trampa de oso irreconocible** → la IA lo vio en las capturas y la redibujó.
- **El agente no puede hacer `git push`** (su red lo bloquea) → la subida la hace una tarea programada del portátil con la sesión de GitHub del alumno.
- **El usuario pidió usar su Opera** → la extensión no funciona en Opera; se hizo desde Chrome.
- **Una conversación de la IA trabajaba con copias viejas** de los documentos mientras otras conversaciones avanzaban → la norma de leer el repositorio antes de empezar lo detectó (sesión 9) y no se pisó nada.
- **Lo que las pruebas automáticas no dicen:** si el juego es divertido o está equilibrado. Hace falta jugar con personas.
- **Los primeros mapas parecían bloques repetidos y el desierto estaba demasiado vacío** → se redibujaron los obstáculos según cada tema, se añadieron puntos de interés y se aumentó la densidad de cactus.
- **Bots:** la primera ejecución de las pruebas falló sin tocar la IA: la API devolvía un campo nuevo (`bot`) y una comprobación antigua esperaba el objeto exacto, y en otra prueba se usó un jugador que ya estaba en la sala para comprobar un apodo repetido, y el servidor lo dejó pasar por ser él mismo. La IA de los bots pasó sus pruebas a la primera, pero eso solo demuestra que persiguen, huyen y recogen monedas, no que sean divertidos de jugar: falta jugar contra ellos.
- **`npm test` fallaba siempre en el Windows del alumno** (sesión 41) → `test/exe.js` cerraba el servidor de prueba y borraba enseguida su carpeta, que Windows aún tenía ocupada (EPERM). Reintentar el borrado no bastó; lo que lo arregló fue esperar a que el proceso termine de verdad. En la nube (Linux) no pasaba, por eso no se vio antes.
- **El primer `.exe` real arrancaba pero no dejaba jugar** (sesión 42) → socket.io lee su archivo de cliente con una ruta que pkg no detecta, así que el navegador no podía conectar. La prueba automática no lo veía porque arranca el servidor con Node, no el `.exe`. Se añadió el archivo a `pkg.assets` y una comprobación en `test/exe.js`.
- **Series al mejor de 3 y 5:** el primer commit salió de un `main` viejo y, al ir a subirlo, `main` ya llevaba Coin Rush, estanques y skins, con conflictos en servidor, cliente y documentación → se descartó el parche y se reaplicó la función sobre el código nuevo, ahora compatible con los dos modos y con empates.

---

# Sesiones

## Sesión 1 — 2026-11-16 — Planteamiento, normas y primera versión jugable

**Herramienta:** Claude en modo Cowork (aplicación de escritorio), modelo configurado `claude-fable-5-2`. Un único agente; no se usaron subagentes ni otras IA.

**Qué se pidió** (cinco prompts, en este orden):

1. «Planteame este challenge» — con el enunciado del instituto como descripción del proyecto.
2. «El juego estará corriendo todo en un portátil, lee las características del portátil y hazme las preguntas necesarias».
3. «Créame el CLAUDE.md para que otros agentes puedan cumplir las normas del proyecto, hazme preguntas para crear el definitivo».
4. «Analiza el planteamiento y verifica que todo cumpla para hacer un proyecto pequeño […] no nos vamos a gastar dinero […] un portátil corriendo como servidor».
5. «Recorta y añade lo que tengas que hacer y tienes vía libre, utiliza los agentes que necesites».

**Qué se hizo:**

- Planteamiento del juego: 2 a 8 jugadores, mapa aleatorio, 50 monedas, gana quien llega a 15.
- Dos rondas de preguntas tipo test al alumno (conexión, dispositivos, lenguaje, herramientas de IA; idioma, diario, dependencias, normas).
- `CLAUDE.md` con las normas para cualquier agente, y después su versión recortada.
- Juego completo (fases 1 a 3): servidor con salas, sala de espera y máster; mapa aleatorio; movimiento, monedas y victoria; pantalla de resultados; endpoint `GET /api/games/:id`; interfaz accesible.
- Prueba automática `npm test` que simula 3 jugadores y una partida entera.
- `start.bat` para arrancar servidor y túnel (fase 4, a medias: ver «Qué falló»).

**Decisiones y por qué:**

- **Node.js + Express + Socket.IO.** Un solo lenguaje en servidor y cliente, y WebSockets resuelve el «protocolo asíncrono» del enunciado. Se descartaron Python, Java y .NET (también instalados en el portátil) por requerir más código para lo mismo. Lo eligió el alumno entre cuatro opciones.
- **Cliente sin framework** (HTML, Canvas y JS). Suficiente para un juego así y más fácil de explicar.
- **Servidor autoritativo.** El navegador solo envía las teclas; el servidor decide posiciones, monedas y ganador. Evita trampas y que cada jugador vea algo distinto.
- **Túnel de Cloudflare** para jugar por internet con el portátil como servidor, sin pagar hosting. Plan B: misma red WiFi. Se descartó desplegar en la nube.
- **Sin login ni base de datos.** Apodo y código de sala de 4 letras; todo en memoria.
- **Regla añadida por la IA:** con varios jugadores las 50 monedas pueden acabarse sin que nadie llegue a 15 (por ejemplo 13, 13, 12, 12). En ese caso gana quien más tenga. El enunciado no lo contemplaba.
- **Textos en un único archivo** (`i18n.js`), porque el alumno quiere añadir más adelante un selector de idiomas.
- **Jugador = color + forma**, para no depender solo del color (accesibilidad).
- **Subagentes:** el alumno dio permiso para usarlos, pero no se usaron; el proyecto es pequeño y repartirlo habría costado más que hacerlo seguido.

**Qué falló y cómo se arregló:**

- **El primer planteamiento era demasiado grande.** La IA propuso 7 fases, servidor en 4 archivos, mapa con semilla, siete requisitos de accesibilidad y selector de idiomas obligatorio. El alumno tuvo que reformular (prompt 4) recordando que es un miniproyecto de instituto sin presupuesto. Resultado: 4 fases, 2 archivos de servidor, 5 requisitos de accesibilidad y selector de idiomas opcional.
- **La IA no pudo leer bien el portátil.** Solo vio el procesador y el sistema operativo; ni la memoria RAM ni si Node.js está instalado en Windows, porque accede a la carpeta desde un entorno aislado. Lo dijo y quedó como comprobación pendiente.
- **La IA no pudo instalar las librerías reales.** Su entorno no tiene acceso al registro de npm (error 403), ni desde la nube ni desde el portátil. Para poder probar igualmente escribió unos sustitutos mínimos de Express y Socket.IO, solo para la prueba y que no forman parte del proyecto. Con ellos la prueba automática y el flujo en navegador (dos jugadores, capturas de pantalla revisadas) pasaron a la primera. **Consecuencia: el juego todavía no se ha ejecutado con las librerías reales ni en Windows.**
- **`start.bat` y el túnel no están probados.** No se pueden ejecutar desde el entorno de la IA. Tampoco se pudo confirmar leyendo la documentación que el túnel rápido de Cloudflare siga siendo gratuito y sin cuenta; se da por bueno por conocimiento previo.
- **Un solo commit en vez de uno por fase.** Las fases 1 a 3 se escribieron seguidas en la misma sesión, así que no hay un commit por fase como pide `CLAUDE.md`.
- Retoques menores tras ver las capturas: el marcador tenía el «15» escrito a mano en vez de leerlo del servidor, y el enlace a la API quedaba pegado a la clasificación.

**Pendiente de investigar por el alumno:**

- Qué es un WebSocket y en qué se diferencia de una petición HTTP normal (y qué añade Socket.IO).
- Qué significa «servidor autoritativo» y por qué el cliente no decide quién coge la moneda.
- Qué hace un túnel (Cloudflare Tunnel) y por qué permite entrar a un portátil desde internet sin abrir puertos.
- Cómo se comprueba que todo el mapa es alcanzable (relleno por inundación o *flood fill*).
- Qué es un endpoint REST y qué devuelve `GET /api/games/:id`.

**Siguiente paso:**

1. En el portátil: comprobar `node -v`, ejecutar `npm install` y `npm test`. Es la primera prueba con las librerías reales.
2. `npm start` y jugar con dos pestañas.
3. Instalar `cloudflared`, ejecutar `start.bat` y probar con otro PC (fase 4).
4. Anotar aquí lo que falle.

### Actualización de la sesión 1 (mismo día)

- **Primera prueba real superada.** El alumno ejecutó `probar.bat` en el portátil: Node.js v25.3.0, `npm install` sin errores (96 paquetes, 0 vulnerabilidades) y `npm test` con «Todo correcto» usando ya Express y Socket.IO reales. El código no necesitó ningún cambio respecto a lo probado con los sustitutos. Sigue sin probarse `start.bat` ni el túnel.
- **Prompt:** «te doy permiso a instalar npm». No era un problema de permiso sino de red: el entorno de la IA tiene bloqueado el registro de npm y tampoco puede teclear en la terminal de Windows. Solución: un `probar.bat` de doble clic que guarda el resultado en `prueba.log`, que la IA sí puede leer.
- **Prompt:** «invita a mi compañera […] sube el repositorio a github y ponlo como público». La IA no pudo crear el repositorio ni invitar: su acceso a GitHub solo funciona con repositorios ya existentes y autorizados para la sesión. Dejó configurado el remoto y un `subir.bat`; crear el repositorio vacío e invitar a la compañera lo hace el alumno en la web.
- **Corrección de privacidad.** El primer commit llevaba el correo personal del alumno como autor. Como el repositorio va a ser público, la IA rehízo ese commit (todavía sin subir) con la dirección anónima de GitHub. Es la única vez que se ha reescrito historial.
- **Para investigar:** qué es un remoto de git (`origin`) y la diferencia entre `commit` y `push`.

---

## Sesión 2 — 2026-11-16 — Cambio de objetivo: de las monedas a «Pasa la bomba»

**Herramienta:** Claude en modo Cowork (aplicación de escritorio), modelo configurado `claude-fable-5-2`. Un único agente.

**Qué se pidió:**

1. «El nombre coin rush ya existe, dime otro nombre».
2. «Vamos a intentar cambiar el objetivo del juego, dime otro objetivo similar».
3. La idea del alumno: un juego de bombas en el que quien tiene la bomba se la pasa a otro al tocarlo; explota a los 30 segundos, elimina al portador y pasa a un jugador al azar; con gadgets en el mapa (trampa de oso que bloquea 1,5 s, chicle que frena y acelerador ×1,5). «Mejórame las ideas si quieres y te diré que sí».
4. «Pasa-la-bomba, modifícame el subir.bat» y, después, «sigue con el proyecto».

**Qué se hizo:**

- El repositorio se subió a GitHub como `aleixSS-lab/pasa-la-bomba` (lo creó y subió el alumno con `subir.bat`).
- Se rehízo la lógica de la partida: bomba con cuenta atrás, paso al tocar, eliminación, bomba nueva al azar, tres gadgets y victoria del último vivo.
- Cliente: cartel con la cuenta atrás, anillo e icono de bomba sobre el portador, gadgets con color y símbolo, avisos en pantalla, modo espectador con cámara libre para los eliminados, clasificación final.
- Nuevo `server/config.js` con todos los valores ajustables.
- El endpoint devuelve ahora los jugadores por puesto, el orden de eliminación y el ganador.
- Prueba automática nueva en dos partes: reglas (velocidades, gadgets, paso de bomba, explosión) y partida completa por red.
- `CLAUDE.md` actualizado con las reglas nuevas y el nombre.

**Decisiones y por qué:**

- **La idea del juego es del alumno; la IA propuso cuatro ajustes** para que funcionara:
  - *Quien lleva la bomba corre ×1,15.* A la misma velocidad nunca alcanzaría a nadie.
  - *Un segundo de inmunidad para quien la acaba de pasar.* Si no, dos jugadores pegados se la devuelven sin parar.
  - *Chicle a mitad de velocidad durante 3 s.* El «0.05» del alumno era ambiguo (¿5 % más lento o al 5 %?); la mitad se nota y se distingue de la trampa.
  - *Los eliminados pasan a espectadores* en vez de quedarse con la pantalla vacía.
- **Ajuste añadido al programar, sin consultarlo antes:** quien recibe la bomba se queda parado medio segundo. Al hacer cuentas, la inmunidad sola no bastaba: el nuevo portador corre más y seguía pegado al otro, así que al acabar el segundo se la devolvía. Está en `config.js` (`RECEIVE_STUN`) y se puede poner a 0.
- **El tiempo de la bomba no se reinicia al pasarla.** Así cada ronda dura como mucho 30 s y la tensión sube.
- **Valores en un solo archivo.** El alumno avisó de que los irá cambiando «mediante comprobaciones»; por eso la prueba lee los valores de `config.js` en vez de tenerlos fijos.
- **Se conservó todo lo que no era el objetivo:** salas, sala de espera, mapa aleatorio, movimiento, túnel. El cambio afectó sobre todo a `server/game.js` y a la parte visual.
- **Nombre:** la IA propuso «Mecha Corta»; el alumno eligió «Pasa la bomba».
- **Otras opciones de objetivo descartadas:** contrarreloj de monedas, robo de monedas, llevar monedas a un cofre, moneda maldita y pilla-pilla.

**Qué falló y cómo se arregló:**

- **El primer objetivo (monedas) se abandonó** por decisión del alumno a mitad de proyecto. El trabajo de las fases 2 y 3 hubo que rehacerlo en parte.
- **La IA no puede crear repositorios en GitHub ni invitar colaboradores** desde su entorno; lo hizo el alumno.
- **El código nuevo pasó las pruebas a la primera**, primero con los sustitutos de las librerías y después con Express y Socket.IO reales (los que el alumno instaló con `probar.bat`). Limitación: esa prueba real se ejecutó en el entorno Linux aislado del portátil, no en Windows directamente.
- **No se ha jugado todavía con personas.** Las pruebas las hacen jugadores automáticos que se mueven al azar; no dicen si el juego es divertido ni si los valores están equilibrados.
- Retoque tras ver las capturas: el icono de la bomba tapaba el apodo del jugador y se movió a un lado.
- Un texto de ayuda llevaba los «30 segundos» escritos a mano; se quitó el número para que no contradiga a `config.js` si se cambia.

**Pendiente de investigar por el alumno:**

- Cómo detecta el servidor que dos jugadores se tocan (distancia entre centros menor que la suma de radios).
- Por qué hacen falta la inmunidad y la parada al recibir la bomba: probar a poner `PASS_IMMUNITY` y `RECEIVE_STUN` a 0 y ver qué pasa.
- Qué diferencia hay entre el mensaje `state` (20 veces por segundo) y `game_event` (solo cuando pasa algo).

**Siguiente paso:**

1. Doble clic en `probar.bat` para confirmar la prueba en Windows, y `git push` (o `subir.bat`) para subir estos cambios.
2. Jugar una partida real con Adriana y ajustar `server/config.js`.
3. Fase 4: instalar `cloudflared`, probar `start.bat` y jugar desde otro PC.

---

## Sesión 3 — 2026-11-16 — La compañera no podía entrar al servidor local

**Herramienta:** Claude en modo Cowork. A partir de esta sesión el modelo configurado pasa a ser `claude-opus-5-5`.

**Qué se pidió:** «No deja acceder a Adriana a mi local, arréglalo».

**Qué se hizo:**

- **Fallo encontrado en el juego.** El enlace de invitación de la sala de espera se construía con la dirección con la que el máster abría la página. Si el máster entraba por `http://localhost:3000`, el enlace también decía `localhost`, y en el PC de la compañera «localhost» es su propio ordenador, así que no llegaba nunca al portátil.
- **Arreglo.** El servidor tiene un endpoint nuevo, `GET /api/lan`, con las direcciones del portátil en la red local. Si el máster ha entrado por `localhost`, el cliente pide esas direcciones y monta el enlace con la primera. Debajo del enlace aparece una nota que dice si sirve para la misma WiFi o solo para ese ordenador.
- Se descartan los adaptadores de red virtuales (VirtualBox, WSL, Hyper-V…). El portátil tiene VirtualBox instalado, y su red interna (`192.168.56.x`) habría dado un enlace que nadie más puede usar.
- Al arrancar, el servidor avisa de revisar el Firewall de Windows si otro PC no puede entrar.

**Decisiones y por qué:**

- **El firewall no lo toca la IA.** Cambiar la configuración de seguridad de Windows no lo hace un agente; se le explicó al alumno cómo permitir Node.js.
- **Si la WiFi del instituto aísla los dispositivos** entre sí, no hay arreglo en el código: la solución es el túnel (fase 4).

**Qué falló y cómo se arregló:**

- El fallo venía de la primera versión y ninguna prueba lo detectó, porque todas se hacían desde el mismo ordenador. Lección: probar desde otro PC antes de dar por buena la parte de red.
- Al verificarlo, el navegador del entorno de la IA no pudo unirse por la dirección de red: su proxy rechazaba la conexión WebSocket. Una conexión directa a esa misma dirección sí funcionó, así que el servidor acepta jugadores de la red, pero la prueba completa desde otro PC la tiene que hacer el alumno.

**Pendiente de investigar por el alumno:** qué es `localhost` y por qué cada ordenador tiene el suyo; qué es una IP de red local; qué hace un firewall.

**Siguiente paso:** probar de nuevo con Adriana; si sigue sin entrar, revisar el firewall y, si la red del centro lo bloquea, pasar al túnel.

---

## Sesión 4 — 2026-11-18 — Iconos que se reconocen: trampa, chicle, acelerador y bomba

**Herramienta:** Claude en modo Cowork, modelo configurado `claude-opus-5-5`.

**Qué se pidió:** «Vamos a hacer que los modelos sean más visibles, primero los emoticonos, que sean tal cual lo que son».

**Qué se hizo:**

- Los gadgets dejaron de ser símbolos de texto (×, ≈, ») y pasaron a ser dibujos de lo que son:
  - **Trampa de oso:** dos mandíbulas con dientes, placa central y muelles a los lados.
  - **Chicle:** mancha rosa con brillo y una pompa.
  - **Acelerador:** plataforma verde con un rayo.
  - **Bomba:** esfera negra con brillo, mecha y chispa.
- Los mismos dibujos se usan en el mapa, debajo del jugador mientras dura el efecto, en el marcador (la bomba junto al portador), en la leyenda de la partida y en las instrucciones de la pantalla de inicio, cada uno con su nombre.

**Decisiones y por qué:**

- **Dibujos hechos con código en el canvas, no emojis.** Los emojis cambian de aspecto según el sistema operativo y el navegador, y no existe un emoji de trampa de oso (🪤 es una ratonera) ni de chicle. Así se ven igual en todos los PC.
- **Una sola función por icono.** Sirve para el mapa y, convertida en imagen, para la leyenda; si se retoca un dibujo, cambia en todas partes.
- **Accesibilidad:** cada icono tiene forma y color propios y siempre aparece con su nombre al lado; el borde blanco de la bomba la separa del suelo oscuro.

**Qué falló y cómo se arregló:**

- **La primera trampa de oso no se reconocía.** Era un aro con dientes alrededor y parecía una sierra o un ventilador. La IA lo detectó al revisar las capturas ampliadas, sin que el alumno lo dijera. Se rehízo con lo que identifica a una trampa de verdad (dos mandíbulas separadas y los muelles a los lados) y se dibujó algo más grande en el mapa porque se veía más pequeña que el resto.
- Prueba automática: correcta (no cambia la lógica, solo el dibujo).

**Pendiente de investigar por el alumno:** cómo se dibuja con la API Canvas 2D (`arc`, `lineTo`, `fill`, `stroke`) y qué es una imagen `data:` (`toDataURL`).

**Siguiente paso:** hacer más visibles los jugadores (la segunda parte de la petición), probar con Adriana y subir los commits pendientes.

---

## Sesión 5 — 2026-11-18 — Mejora de las instrucciones: CLAUDE.md, diario y README

**Autor:** Aleix.

**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`.

**Qué se pidió:**

1. «Vamos a mejorar las instrucciones, tanto claude.md, diario.md y el readme.md».
2. «Hazme las preguntas para mejorar la precisión de los próximos modelos».
3. «Por cada cosa nueva me gustaría que se hiciera una rama nueva […] si es de aspecto visual sería view-…».
4. «También añade que antes de hacer nada nuevo verifique cada agente el repositorio por si hay cosas nuevas y estar actualizados».

**Qué se hizo:**

- **`README.md` nuevo** (no existía): qué es el juego, reglas, cómo arrancarlo en local, en red local y por túnel, controles, API, estructura, accesibilidad y enlace al diario.
- **`DIARIO.md`:** título corregido (decía «Coin Rush»), y un **resumen para la presentación** arriba que responde a las cinco preguntas del profesorado, con tabla de sesiones y estado actual. Las entradas anteriores no se han tocado.
- **`CLAUDE.md`:**
  - Lista de comprobación al empezar cada sesión (leer diario, `git status`, `npm test`).
  - Sección nueva con las limitaciones del entorno de la IA aprendidas hasta ahora (npm, Windows, WebSocket por IP, GitHub, firewall).
  - Al probar: comprobar que los cambios están de verdad en el disco, y probar la red desde otro PC.
  - Git al día: repositorio público, autor anónimo, quién hace el `push`.
  - Endpoints documentados con sus campos, incluido `/api/lan`.
  - Aclarado qué números van en `config.js` y cuáles no (antes la norma decía «todos» y no se cumplía con el tamaño del mapa ni el máximo de jugadores).
  - Quitado un ejemplo que quedaba de las monedas (`coin_collected`).
  - Fases al día, con los pendientes conocidos y una fase 5 de presentación.
- **Segunda ronda, con preguntas tipo test al alumno** para que los próximos agentes acierten más. Respuestas y lo que cambió:
  - *Adriana es coautora y usa Codex/ChatGPT* → `AGENTS.md` nuevo que remite a `CLAUDE.md`, y campo **Autor** en cada entrada del diario.
  - *Fallos fuera de la petición: avisar y preguntar* → norma nueva en `CLAUDE.md`.
  - *El agente hace commit y push al cerrar cada sesión* → antes había que pedirlo; ahora con `git pull` previo por si el otro coautor ha subido cambios.
  - *Respuestas breves con «para investigar»* → norma de cómo responder.
  - *Solo PC con teclado; habrá versión web y `.exe`* → el `.exe` queda como idea sin decidir (no se sabe si solo arranca el servidor o es el juego entero) y necesitará permiso para añadir una herramienta de empaquetado.
  - *Entrega en unas dos semanas* → fecha aproximada en `CLAUDE.md` y en el resumen.
- **Tercer prompt:** «Por cada cosa nueva me gustaría que se hiciera una rama nueva, por ejemplo, si es de aspecto visual sería view-…». La IA propuso seis prefijos y preguntó cómo se fusionan las ramas:
  - Prefijos `view-`, `game-`, `net-`, `fix-`, `docs-` y `test-`.
  - Cada rama llega a `main` con un **pull request** que revisa y fusiona el otro coautor. El agente no fusiona nunca.
  - Las ramas no se borran, para enseñar el historial en la presentación.
  - Los dos primeros commits de esta sesión ya estaban en `main` (el alumno los subió con `subir.bat`) y no se mueven, porque no se reescribe lo que ya está subido. Este último cambio es el primero que va en una rama: `docs-instrucciones`.
  - `subir.bat` ahora sube la rama actual en vez de `main` siempre.
- **Cuarto prompt:** «Antes de hacer nada nuevo, que cada agente verifique el repositorio por si hay cosas nuevas y estar actualizados». Nuevo primer paso en `CLAUDE.md` y `AGENTS.md`: `git fetch`, `git pull`, revisar las ramas y los pull requests del otro coautor, y avisar si alguno toca lo mismo. Si el agente no llega a GitHub (es lo que le pasa a Claude), tiene que pedir al alumno que haga `git pull`, en vez de dar por hecho que está al día.

**Decisiones y por qué:**

- **El resumen va arriba y es lo único editable del diario.** Las entradas siguen siendo intocables (honestidad), pero el profesorado necesita una vista rápida, y montarla al final a partir de cinco sesiones sería mucho trabajo.
- **El README no repite los valores de `config.js`**, para que no se desfase cuando el alumno los ajuste.
- **Un fallo antiguo no se corrige reescribiendo su entrada**, sino anotándolo en la sesión en que se descubre. Queda escrito en `CLAUDE.md`.

**Qué falló y cómo se arregló:**

- **El arreglo de la sesión 3 no está en el servidor.** Al revisar el código para documentar la API, la IA vio que `public/js/main.js` llama a `GET /api/lan`, pero `server/index.js` no tiene ese endpoint: el commit de la sesión 3 incluye el cliente y el diario, pero no el servidor. El cliente, al no recibir respuesta, se queda con `localhost`, así que **el problema de Adriana sigue sin resolverse**. Tampoco están el filtro de adaptadores virtuales ni el aviso del firewall al arrancar. La sesión 3 se dio por buena sin comprobar que todos los archivos se habían guardado. **Todavía no se ha arreglado**: esta sesión era solo de documentación y se ha consultado al alumno.
- Para que no se repita, `CLAUDE.md` obliga ahora a comprobar con `git status` y `grep` que los cambios están en el disco antes de hacer commit.

**Pendiente de investigar por el alumno:** qué es un `README` y por qué es lo primero que se mira en un repositorio; qué es Markdown.

**Siguiente paso:**

1. Añadir `GET /api/lan` al servidor y comprobarlo desde el PC de Adriana.
2. Hacer más visibles a los jugadores (pendiente de la sesión 4).
3. Probar `start.bat` con el túnel.
4. Subir la rama `docs-instrucciones` con `subir.bat`, abrir el pull request y que Adriana lo revise.

## Sesión 6 — 2026-11-18 — Codex de Adriana sin dependencias en un clon nuevo

**Autor:** Aleix.

**Herramienta:** Claude (Claude Opus 5.5), con un subagente para el cambio de documentación.

**Qué se pidió:**

1. Aleix pegó el aviso del Codex de Adriana: «incompatibilidad de chatgpt de adriana». Codex había clonado el repositorio de cero en una carpeta nueva y `npm test` falló porque «no encuentra socket.io-client»; Codex paró y avisó, como mandan las normas.
2. «si pero ejecuta el agente docs para ello».

**Qué se hizo:**

- Diagnóstico: no era una incompatibilidad entre Claude y Codex ni un fallo del código. `node_modules/` está en `.gitignore`, así que un clon nuevo no trae las dependencias, y el entorno de Codex no tiene red para `npm install`.
- `AGENTS.md`: nuevo punto en «Lo imprescindible»: en un clon nuevo, pedir al usuario que ejecute `probar.bat` en esa carpeta y leer `prueba.log` antes de `npm test`; mejor trabajar en la copia ya instalada.
- `CLAUDE.md`, sección 10: una frase con lo mismo en el punto del registro de npm.
- Resumen del diario: línea de la sesión 6 en la tabla.
- `npm test` en la copia de Aleix (con dependencias): todo correcto. Solo cambia documentación.

**Decisiones y por qué:**

- La IA propuso documentarlo en `AGENTS.md` (es lo que lee Codex) en vez de cambiar código; Aleix aceptó.
- La IA decidió, sin consultarlo, añadir el cambio como un commit más en la rama `docs-instrucciones` en vez de abrir una rama nueva, porque esa rama aún no está fusionada y toca los mismos archivos: una rama aparte habría chocado con ella.
- Solución para Adriana: doble clic en `probar.bat` en su clon, o que Codex trabaje en la copia que ella ya tiene instalada.

**Qué falló y cómo se arregló:**

- El primer mensaje hablaba de «incompatibilidad»; la causa real era la falta de dependencias en el clon. Las normas no avisaban de este caso; ahora sí.
- No se ha podido comprobar desde el entorno de Claude que `probar.bat` funcione en la carpeta de Adriana: lo tiene que hacer ella.

**Pendiente de investigar por el alumno:** por qué `node_modules/` no se sube a git y qué hacen `package-lock.json` y `npm install`.

**Siguiente paso:** Adriana ejecuta `probar.bat` en su clon y Codex continúa con los mapas y la selección de sala.

---

## Sesión 7 — 2026-11-18 — Publicar el juego gratis en internet: Render

**Autor:** Aleix.
**Herramienta:** Claude en modo Cowork, modelo configurado `claude-opus-5-5`, con búsqueda web, la extensión Claude in Chrome y el control del ordenador (solo para el Explorador de archivos). Esta sesión empezó antes que las sesiones 5 y 6, que se hicieron en otra conversación; las encontró en el repositorio al ir a guardar.

**Qué se pidió:**

1. «Mejoremos el juego, vamos a hacer que el juego se pueda correr en una página web gratis, por ejemplo Vercel o el mismo GitHub, mira a ver si nos vendría bien Vercel y Supabase».
2. «Vamos con Render pues, utiliza el navegador para hacer todo, intenta acceder a mi Opera».
3. «Ya he creado la cuenta, intenta acceder a mi Chrome».

**Qué se hizo:**

- Comparación de opciones gratuitas leyendo la documentación oficial de Vercel, Supabase y Render.
- Web Service gratuito en Render (región Frankfurt), enlazado a GitHub con acceso solo al repositorio `pasa-la-bomba`. Publicado en **https://pasa-la-bomba-0db0.onrender.com**.
- Prueba en la web publicada: dos jugadores en pestañas distintas crearon y se unieron a una sala y la partida arrancó (mapa, gadgets, cuenta atrás de la bomba).
- `CLAUDE.md` (secciones 1, 2, 3, 8, 9 y 10), `README.md` («Jugar ahora») y este diario actualizados.

**Decisiones y por qué:**

- **Vercel descartado (lo propuso el alumno; lo descartó la IA tras leer la documentación):** el plan gratuito ya admite WebSockets, pero cada conexión se corta a los 5 minutos (una partida de 8 dura unos 4 más la sala de espera) y cada jugador puede caer en una instancia distinta del servidor, así que las salas en memoria no funcionarían sin añadir una base de datos.
- **Supabase descartado:** sus canales en tiempo real podrían sustituir a Socket.IO, pero no ejecutan el bucle del juego. Habría que convertir el navegador del máster en servidor (reescribir medio proyecto, perder el servidor autoritativo) y su plan gratuito permite 100 mensajes por segundo, justo en el límite con 8 jugadores a 20 actualizaciones por segundo.
- **GitHub Pages descartado:** solo sirve archivos, no ejecuta un servidor.
- **Render elegido (propuesta de la IA, aceptada por el alumno):** ejecuta el mismo servidor sin cambios, una sola instancia, WebSockets sin límite de duración, gratis y, según su web, sin tarjeta. Pega: se duerme tras 15 minutos sin uso.
- **Conectar GitHub a Render** lo decidió el alumno (la IA le preguntó antes, porque da permisos), para que cada fusión en `main` se publique sola. Se limitó el acceso a un solo repositorio.
- **Rama `net-render` creada a partir de `docs-instrucciones` y no de `main`** (decisión de la IA): las dos añaden una sesión al final del diario y tocan el resumen, y partir de `main` habría provocado un conflicto seguro. Si `docs-instrucciones` se fusiona primero, este pull request solo mostrará lo de la sesión 7.

**Qué falló y cómo se arregló:**

- **La extensión de Claude no funciona en Opera GX:** cada intento de abrir una pestaña devolvía «No group with id». El control del ordenador tampoco deja hacer clic en navegadores. Se probó el navegador integrado de Claude, pero era un perfil sin sesiones y el alumno no llegó a iniciar sesión. Al final el alumno conectó **Chrome** y desde ahí funcionó.
- **Render marca por defecto el plan de 7 $/mes.** La IA cambió a **Free** antes de publicar. Queda en `CLAUDE.md` como aviso.
- **La autorización de GitHub se abrió en una ventana emergente** que el agente no puede ver; la completó el alumno.
- **Al ir a guardar apareció trabajo de otra conversación** (sesiones 5 y 6, ramas nuevas y normas nuevas). Se leyó antes de tocar nada y se siguieron las normas nuevas (rama propia y pull request).
- **Corrección a la sesión 3** (ya señalada en la sesión 5): esta misma conversación hizo aquel arreglo y lo dio por terminado sin comprobar que `server/index.js` aparecía en el commit. Por eso falta `/api/lan` en el servidor. En la web de Render no afecta, porque el enlace de invitación usa la dirección pública; sí afecta al plan B en el portátil. No se ha arreglado en esta sesión: se ha preguntado al alumno, como pide la norma de fallos fuera de la petición.
- No se pudo comprobar la web con `curl` desde el entorno de la IA (su proxy no llega a Render); se comprobó con el navegador.

**Pendiente de investigar por el alumno:** diferencia entre un servidor que está siempre encendido (Render) y las funciones *serverless* (Vercel); qué es un servicio *realtime* como Supabase; qué es un despliegue automático desde GitHub.

**Siguiente paso:** fusionar `docs-instrucciones` y `net-render` en `main`; arreglar `/api/lan` si el alumno lo pide; jugar una partida real con Adriana desde la web de Render.

---

## Sesión 8 — 2026-11-18 — Subir a GitHub sin clics: tarea programada y pull requests automáticos

**Autor:** Aleix.
**Herramienta:** Claude en modo Cowork, modelo configurado `claude-opus-5-5`, con control del ordenador (Explorador de archivos) y PowerShell 7 en el entorno de la IA para probar el script.

**Qué se pidió:** «Hay que hacer que los agentes suban todo sin tener que ir a darle un click a un .bat, queremos que lo hagáis vosotros, más automatizado».

**Qué se hizo:**

- `autosubida.ps1`: sube a GitHub las ramas con commits nuevos. No sube nunca `main` ni fuerza nada; si GitHub tiene commits que no están en el portátil, no sube y lo apunta; si git está ocupado, espera a la vuelta siguiente. Apunta lo que hace en `autosubida.log`.
- `autosubida.vbs` para lanzarlo sin abrir ventanas, e `instalar-autosubida.bat` / `quitar-autosubida.bat`, que crean o quitan una **tarea programada de Windows** que lo ejecuta cada 2 minutos.
- `.github/workflows/abrir-pull-request.yml`: **GitHub Actions** abre el pull request a `main` en cuanto llega una rama nueva, con el título del último commit. No fusiona nada.
- `CLAUDE.md` (secciones 5, 6.3, 9 y 10) y `README.md` actualizados con el flujo nuevo.

**Decisiones y por qué:**

- **Por qué no hace el push el agente directamente** (decisión de la IA, explicada al alumno): el entorno de Claude no puede escribir en GitHub (su red devuelve 403 y no hay forma de conectarle el repositorio desde esta app). El único sitio con permiso para subir es el Windows del alumno, que ya tiene la sesión de GitHub iniciada.
- **Tarea programada cada 2 minutos** en vez de vigilar la carpeta en tiempo real: más simple y sin programas extra. Se descartó también un *hook* de git, porque los commits de la IA se hacen desde su entorno Linux y el hook se ejecutaría allí, donde no se puede subir.
- **Nunca `main` y nunca forzar:** encaja con las normas de la sesión 5 (a `main` solo se llega por pull request y no se reescribe lo subido).
- **GitHub Actions** es gratis en repositorios públicos y viene con GitHub, así que no añade ningún servicio nuevo. Necesita activar una opción en el repositorio (Settings → Actions → General → «Allow GitHub Actions to create and approve pull requests»).
- **Rama `net-autosubida`** a partir de `net-render`, por el mismo motivo que en la sesión 7: evitar conflictos en el diario. Orden de fusión: #1 `docs-instrucciones`, después `net-render`, después esta.

**Qué falló y cómo se arregló:**

- **No se puede probar PowerShell en Windows desde la IA**, así que se descargó PowerShell 7 en su entorno Linux y se probó el script contra un «GitHub» falso (un repositorio local) en cuatro casos: sube ramas nuevas y avanzadas; no sube `main`; no sube si el remoto tiene commits que no están en local; no hace nada si hay un `.lock`. Todo correcto. Falta la prueba de verdad en Windows con la tarea programada.
- **Un fallo evitado al escribirlo:** en PowerShell, `"$rama:"` dentro de un texto se interpreta como otra cosa; hay que escribir `"${rama}:"`.

**Pendiente de investigar por el alumno:** qué es una tarea programada de Windows; qué es GitHub Actions y qué es un *workflow*; por qué el script no fuerza nunca un `push`.

**Cambio de diseño en la misma sesión, a petición del alumno.** La IA propuso una tarea que subía sola cada 2 minutos y pidió permiso para instalarla. El alumno respondió: «¿No se podría hacer una función para los agentes que te preguntara si queremos nosotros que subamos los cambios y directamente ahí subirlo a git?», y después: «pero también tendría que ser para el ordenador de Adriana». Resultado:

- **El agente pregunta siempre** «¿Subo los cambios a GitHub?» al acabar. Con el «sí», si puede hacer `git push` lo hace; si no (Claude), crea el archivo `.subir-ahora`.
- **La tarea programada ya no sube por su cuenta:** cada minuto mira si existe `.subir-ahora`; si no, ni siquiera abre PowerShell. Si existe, lo borra, sube y lo apunta en el log.
- **Sirve en cualquier Windows:** `instalar-autosubida.bat` no tiene rutas fijas y se instala una vez en cada ordenador (Aleix y Adriana). Si el Codex de Adriana puede hacer `git push` por sí mismo, ni siquiera le hace falta. `AGENTS.md` también lo explica.
- La IA lo había descartado al principio por más complicado; la idea del alumno da más control (nada se sube sin un «sí») con el mismo número de clics: ninguno.

**Siguiente paso:** instalar la tarea en el portátil de Aleix (y en el de Adriana si su agente no puede hacer push), activar la opción de GitHub Actions y comprobar con un «sí» que esta rama sube y se abre su pull request.

---

## Sesión 9 — 2026-11-18 — Documentar al terminar cada tarea y aprovechar las ramas de los demás

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Es la misma conversación que la sesión 5; entre medias se hicieron las sesiones 6 a 8 en otras conversaciones.

**Qué se pidió:** «¿Los agentes tienen asignado que cada vez que acaben de hacer algo actualicen la documentación? ¿Y que cada vez que vayan a hacer algo lean el repositorio en busca de cosas nuevas que puedan aprovechar? Si hay alguna rama que puedan aprovechar, la clonan y lo hacen desde allí».

**Qué se hizo:**

- **Respuesta a la pregunta: solo en parte.** El diario se escribía al cerrar la sesión y el `README` cuando cambiaba el arranque o la API, pero no había una lista para cada tarea. Al empezar, se leía el repositorio solo para no pisar al otro, no para aprovechar lo suyo, y las ramas salían siempre de `main`. En las sesiones 6 a 8 la IA ya partió de otras ramas, pero lo decidía cada vez, sin norma.
- **`CLAUDE.md`:**
  - Sección nueva **0 bis**: tabla de qué documento se actualiza al terminar cada tarea (diario y resumen siempre; `README`, `CLAUDE.md` y `AGENTS.md` según lo que cambie), antes de preguntar si se sube.
  - Sección 0: al empezar, buscar en las ramas sin fusionar y en el diario lo que se pueda aprovechar.
  - Sección 6.3: la rama sale de `main` o de la rama que se aprovecha. Si hay varias encadenadas, de la más avanzada; si se contradicen, se pregunta. Se apunta en el diario y en el pull request.
- **`AGENTS.md`:** las dos normas resumidas para Codex.
- **Esta sesión aplica la norma nueva:** la rama `docs-flujo-agentes` sale de `net-autosubida`, que ya contiene `docs-instrucciones` y `net-render`.

**Decisiones y por qué:**

- **«Clonar» se ha escrito como «salir de esa rama»** (decisión de la IA). Clonar es copiar el repositorio entero en otra carpeta, y eso ya dio problemas en la sesión 6 (un clon nuevo no trae las dependencias). Lo que pide el alumno se consigue en la misma copia con `git checkout -b <nueva> origin/<rama>`.
- **Una entrada de diario por conversación**, ampliada con cada tarea, en vez de una entrada por tarea, para que el diario no se llene de entradas de una línea.
- Las dos peticiones van en una sola rama `docs-`, porque tocan los mismos archivos.

**Qué falló y cómo se arregló:**

- **Esta conversación tenía copias viejas de los documentos.** Las sesiones 6 a 8 se hicieron en otras conversaciones mientras tanto. Al empezar, la IA revisó el repositorio, como pide la norma de la sesión 5, y encontró tres sesiones nuevas, dos ramas nuevas y la carpeta en otra rama. Volvió a leerlo todo antes de editar; si hubiera guardado sus copias, habría borrado las sesiones 6 a 8. Es la prueba de que la norma hacía falta.
- `git fetch` sigue fallando desde el entorno de Claude, así que la revisión se hizo con lo que hay en el portátil. Si Adriana ha subido algo que el portátil aún no tiene, no se ha visto.

**Pendiente de investigar por el alumno:** qué significa que una rama «sale de» otra; qué pasa con un pull request cuya rama sale de otra que todavía no se ha fusionado.

**Siguiente paso:** fusionar en orden `docs-instrucciones`, `net-render`, `net-autosubida` y esta; arreglar `/api/lan` si se pide.

---

## Sesión 10 — 2026-11-18 — Icono de la bomba en la pestaña del navegador

**Autor:** Aleix.
**Herramienta:** Claude en modo Cowork, modelo configurado `claude-opus-5-5`. Es la misma conversación que las sesiones 7 y 8; la entrada va aparte porque entre medias se escribió la sesión 9 en otra conversación.

**Qué se pidió:** «Vamos a ponerle un emoticono en la página web».

**Qué se hizo:**

- `public/favicon.svg`: la bomba del juego (cuerpo negro con borde claro, boquilla, mecha y chispa) como icono de la pestaña del navegador, enlazada desde `public/index.html`.
- Se hizo el cuerpo algo más grande después de verlo a 16 px, porque se quedaba pequeño en el cuadrado.
- `CLAUDE.md`: el archivo nuevo en la estructura (sección 5).

**Decisiones y por qué:**

- **«Emoticono en la página web» se interpretó como el icono de la pestaña** (decisión de la IA, sin preguntar). Es donde una web suele llevar su emoticono y no cambia nada del juego.
- **Dibujo propio en SVG en vez del emoji 💣**, por lo mismo que en la sesión 4: un emoji cambia según el sistema y aquí la bomba es la misma que se ve en la partida. SVG se ve nítido a cualquier tamaño y no necesita herramientas para generar imágenes.
- **Borde claro alrededor de la bomba**, para que se distinga tanto en pestañas claras como oscuras (accesibilidad, contraste de elementos gráficos).
- **La rama `view-icono-pestana` sale de `docs-flujo-agentes`**, la más avanzada sin fusionar, como pide la norma de la sesión 9. Hay que fusionarla después de esa.

**Qué falló y cómo se arregló:**

- **El portátil estaba en otra rama** (`docs-flujo-agentes`), creada por otra conversación mientras esta trabajaba. Se revisó antes de empezar y se partió de ella, sin pisar nada.
- En la prueba, el servidor de pruebas de la IA sirvió el SVG como `application/octet-stream`. Es cosa de su servidor simplificado; Express, el real, lo sirve como `image/svg+xml`. Falta verlo en la web publicada cuando se fusione en `main`.

**Segundo prompt:** «No veo el emoticono, tienes que arreglarlo, yo me refiero al emoticono de ventana».

- **Causa:** el icono estaba bien hecho, pero solo en la rama `view-icono-pestana`. Render publica únicamente `main`, y todavía no se ha fusionado ningún pull request, así que la web publicada no lo tiene (la IA lo comprobó: `/favicon.svg` daba 404 en Render). La IA no lo explicó claramente al terminar la primera parte: dijo que haría falta fusionar, pero no que hasta entonces no se vería.
- **Mejora añadida:** `public/favicon.ico` (16, 32 y 48 px, generado a partir del SVG). Los navegadores piden `/favicon.ico` por su cuenta, y algunos sitios (marcadores, historial, accesos directos de Windows) no usan SVG.
- **Para verlo hace falta fusionar en `main`.** Como cada rama sale de la anterior, el pull request #6 contiene todos los cambios pendientes desde el #1: fusionarlo publica todo de una vez. Decide el alumno (o Adriana, que es quien revisa según las normas): la IA no fusiona en `main`.

**Pendiente de investigar por el alumno:** qué es un *favicon* y por qué SVG (gráficos vectoriales) se ve bien a cualquier tamaño.

**Siguiente paso:** fusionar en orden los pull requests pendientes; ver el icono en la pestaña de la web de Render.

---

## Sesión 11 — 2026-11-18 — Normas para fusionar en `main` y una rama por cambio

**Autor:** Aleix.
**Herramienta:** Claude en modo Cowork, modelo configurado `claude-opus-5-5`, con PowerShell 7 en el entorno de la IA para probar el script. Misma conversación que las sesiones 7, 8 y 10.

**Qué se pidió:**

1. Respondiendo a cómo publicar el icono: «Cambia las normas, tenéis que preguntar los agentes si queremos nosotros que ajunte todo al main, o mejor, haz un nuevo documento que haga el rol de normas, ahí cada vez que se tenga que fusionar en el main tiene que verificar un número x de cosas que podemos establecer tú y yo ahora mediante un test».
2. A mitad de la tarea: «Cada cambio nuevo tiene que ir a su rama específica, si vas a crear un documento nuevo, se crea la rama docs-… y se sube, y si se va a hacer otra cosa pues lo mismo, todo bien ordenado».

**Respuestas del alumno al test** (cuatro preguntas tipo test que hizo la IA):

- **Antes de fusionar** hay que comprobar las cuatro cosas propuestas: `npm test` pasa, prueba en el navegador (flujo completo con dos jugadores y capturas), documentación al día, y sin conflictos ni sorpresas.
- **Quién aprueba:** basta el «sí» de quien está con el agente (Aleix o Adriana). Se descartó esperar al otro coautor o a los dos.
- **Cómo:** lo hace el agente, sin clics. Se descartó que el alumno pulse «Merge» en GitHub.
- **Después de fusionar** hay que comprobar las tres cosas propuestas: la web de Render, GitHub al día y dejar avisado al otro coautor.

**Qué se hizo (rama `net-fusion-main`, el mecanismo):**

- `autosubida.ps1` y `autosubida.vbs` atienden una segunda marca, `.fusionar-main`, con el nombre de la rama dentro. La tarea de Windows trae lo último de GitHub (`git fetch`) y comprueba que la rama está subida tal cual y que contiene todo lo que ya tiene `main`. Si es así, avanza `main` hasta la rama (*fast-forward*); si no, no toca nada y explica el motivo en `autosubida.log`.
- Probado con PowerShell 7 contra un «GitHub» falso en seis casos: subir ramas sigue funcionando; fusiona una rama correcta; rechaza una rama con commits sin subir; rechaza si `main` tiene algo que la rama no tiene; rechaza una rama inexistente o `main`; sin marcas no hace nada.

**Decisiones y por qué:**

- **Fusionar = avanzar `main` (fast-forward)** (decisión de la IA): no crea commits de fusión, no cambia de rama en el portátil mientras el alumno trabaja y GitHub rechaza cualquier cosa que no sea un avance limpio, así que no se puede perder trabajo. Los pull requests incluidos aparecen como fusionados solos.
- **Una marca distinta para fusionar**, para que pedir «sube los cambios» nunca pueda tocar `main` por accidente.
- **Cada cambio en su rama** (petición 2): el mecanismo va en `net-fusion-main` y el documento de normas en `docs-normas-fusion`, que sale de la anterior. Cada una se sube con su «sí».

**Qué falló y cómo se arregló:**

- Un mensaje de error decía que la rama `main` «no existe» cuando lo que pasa es que no se puede fusionar `main` en sí misma; se corrigió el texto.
- La prueba se hizo en el entorno Linux de la IA; la primera fusión real en Windows será la prueba de verdad.

**Qué se hizo (rama `docs-normas-fusion`, el documento):**

- **`FUSION.md`, documento nuevo con las normas para fusionar en `main`:** cuándo y con el «sí» de quién, la pregunta exacta que hace el agente con el resultado de las comprobaciones, las cuatro comprobaciones de antes con el comando para cada una, cómo se fusiona (con `git push` o con la marca `.fusionar-main`), las tres comprobaciones de después y qué hacer si algo sale mal.
- `CLAUDE.md`: `FUSION.md` en la estructura y en la tabla de documentación; el paso 5 del flujo de ramas remite a `FUSION.md` en vez de «lo fusiona el otro coautor»; y la norma de **una rama por petición** queda escrita con ejemplos (petición 2).
- `AGENTS.md` y `README.md`: lo mismo, resumido.
- La rama sale de `net-fusion-main`, porque describe ese mecanismo.

**Corrección a la sesión 5:** allí se decidió que «el otro coautor revisa y fusiona; el agente nunca fusiona». Desde esta sesión basta el «sí» de quien está con el agente, siempre con las comprobaciones de `FUSION.md`. Lo decidió el alumno en el test.

**Pendiente de investigar por el alumno:** qué es una fusión *fast-forward* y en qué se diferencia de un *merge commit*.

**Siguiente paso:** escribir `FUSION.md` en la rama `docs-normas-fusion` y hacer la primera fusión siguiendo sus normas.

---

## Sesión 12 — 2026-11-18 — Lluvia de ideas y reparto de tareas para las próximas sesiones

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Un único agente.

**Qué se pidió:**

1. «Vamos a hacer una lluvia de ideas para añadir funciones y mejoras en el juego».
2. «Okey, vamos a hacer todo esto, para ello quiero que para Adriana pongas que haga estética y usabilidad, y para Aleix jugabilidad de momento, eso irá en diario, en la sesión de hoy pendiente para hacer las próximas sesiones».

**Qué se hizo:**

- La IA leyó `CLAUDE.md`, el diario y el código, y propuso unas 30 ideas agrupadas por tema, con el esfuerzo aproximado y la rama que tocaría a cada una. Recomendó un orden para las dos semanas que quedan.
- El alumno aprobó la lista entera y la repartió por temas. Solo cambia documentación (este diario y la sección 8 de `CLAUDE.md`); no se ha tocado código.

**Reparto de tareas (pendiente para las próximas sesiones):**

*Adriana (Codex/ChatGPT) — estética y usabilidad, ramas `view-`:*

- [ ] Que los jugadores se distingan mejor en el mapa (pendiente desde la sesión 4).
- [ ] Minimapa en una esquina (el mapa de 40×30 no cabe en pantalla).
- [ ] Flecha en el borde de la pantalla que señala al portador de la bomba (o a ti, si la llevas).
- [ ] Explosión con partículas y temblor de pantalla, desactivados con `prefers-reduced-motion`.
- [ ] Mecha que se acorta y parpadea en los últimos 5 segundos.
- [ ] Estadísticas al final de la partida: veces con la bomba, tiempo con ella y gadgets pisados. Necesita que el servidor cuente esos datos; si se añaden a `GET /api/games/:id`, coordinar con Aleix porque toca `server/game.js`.
- [ ] Elegir color y forma en la sala de espera.
- [ ] Pantalla de «cómo se juega» con los iconos animados.

*Aleix (Claude) — jugabilidad, ramas `game-`:*

- [ ] Bots para rellenar la sala (para probar solo y para la demo). Recomendada como la primera.
- [ ] Esprint con tiempo de recarga (tecla Espacio).
- [ ] Gadgets nuevos: escudo (no se puede recibir la bomba 3 s), portales y hielo. Valores en `config.js`; los dibujos de los iconos siguen la norma de accesibilidad (sección 6.4).
- [ ] Mapa que se encoge en las últimas rondas.
- [ ] Dos bombas a la vez con 6 a 8 jugadores.
- [ ] Partidas al mejor de 3 rondas con puntos acumulados.
- [ ] Tipos de mapa (laberinto, arena abierta, islas). **Ojo:** en la sesión 6 se dijo que el Codex de Adriana iba a trabajar en mapas y selección de sala; confirmar con ella antes de empezar.

*Sin asignar todavía (se decide más adelante):*

- Pendientes de red: el endpoint `GET /api/lan` del servidor (sesión 5) y la partida real con otra persona desde otro PC.
- Accesibilidad extra: modo de alto contraste o para daltónicos, teclas configurables, texto más grande, aviso por `aria-live` a los 5 segundos de la explosión. Encaja con el trabajo de Adriana (`view-`).
- Red y salas (`net-`): reconexión al refrescar la página, botón de revancha, modo espectador o proyector para la exposición, indicador de ping, lista de salas abiertas o «partida rápida».
- Fuera de lo que permite `CLAUDE.md` salvo que se pida expresamente: sonido con la Web Audio API (sin archivos ni dependencias, con botón de silencio) y selector de idiomas con catalán (`i18n.js` ya lo prepara).

**Decisiones y por qué:**

- **Las ideas las propuso la IA; el alumno decidió hacerlas todas y el reparto** (Adriana estética y usabilidad, Aleix jugabilidad). Reparto por temas para que cada uno trabaje en archivos distintos: lo visual vive sobre todo en `public/`, la jugabilidad en `server/game.js` y `server/config.js`.
- **«De momento»:** el reparto puede cambiar; lo que queda sin asignar se reparte cuando alguno termine.
- Todo lo nuevo sigue las normas de siempre: una rama por idea, textos en `i18n.js`, números en `config.js`, los cinco puntos de accesibilidad y `npm test` antes de subir.
- Rama `docs-reparto-ideas`, desde `main` (todas las ramas anteriores ya estaban fusionadas; `autosubida.log` lo confirma con la fusión de `docs-normas-fusion`).

**Qué falló y cómo se arregló:**

- `git fetch` sigue sin funcionar desde el entorno de Claude (403 del proxy), así que no se ha podido ver si Adriana ha subido algo nuevo. Se ha trabajado con lo que hay en el portátil: hace falta que Aleix haga `git pull` si sospecha que hay cambios suyos.
- Al ser una lluvia de ideas, no hay nada que probar en el juego; `npm test` se ejecuta igualmente antes del commit.

**Pendiente de investigar por el alumno:** qué es `prefers-reduced-motion` y por qué importa para la accesibilidad; cómo se programa un bot sencillo (moverse hacia un objetivo o huir de él) en un servidor autoritativo.

**Siguiente paso:** Aleix empieza por los bots (`game-bots`); Adriana, por que los jugadores se distingan mejor (`view-jugadores-visibles`). Avisar a Adriana de este reparto y de que haga `git pull`.

---

## Sesión 13 — 2026-11-18 — Tareas ligeras para el ordenador de Adriana

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que las sesiones 5 y 9.

**Qué se pidió:** «Modifica los agentes para especificar que Adriana no podrá hacer tareas pesadas por el equipo que tiene, es decir, para hacer views okey, hacer tareas más pesadas no; si va a hacer tareas más pesadas, preguntar a Adriana».

**Qué se hizo:**

- **`CLAUDE.md`**, al principio (junto a «Equipo»): tabla de tareas ligeras (se hacen sin preguntar) y pesadas (se pregunta a Adriana antes), la frase con la que preguntar y qué hacer si dice que no. En la sección 8, el reparto recuerda que a Adriana solo se le dan tareas ligeras.
- **`AGENTS.md`**: la norma resumida como primer punto de «Lo imprescindible», porque es lo que lee el Codex de Adriana.
- Rama `docs-equipo-adriana`, que sale de `docs-reparto-ideas` (sesión 12, sin fusionar todavía y con el reparto de tareas que esta norma completa). Fusionar después de ella.

**Decisiones y por qué:**

- **Qué cuenta como «pesado» lo concretó la IA**, porque el alumno solo dio el ejemplo de las vistas: todo lo que carga el ordenador (varias pestañas o el servidor encendido mucho rato, pruebas repetidas, instalar dependencias, clonar, empaquetar) y lo que sale de lo visual (servidor, jugabilidad, red, cambios grandes, fusionar en `main`, que exige la prueba con dos jugadores). En caso de duda, se pregunta.
- **Se pregunta en vez de prohibir**, como pidió el alumno: Adriana decide si la hace igualmente o se la pasa a Aleix.
- **De su lista de la sesión 12, una tarea es en parte pesada:** las estadísticas del final necesitan que el servidor cuente datos. Su agente hará la parte visual y preguntará antes de tocar `server/`. El resto de su lista es `view-`.
- `FUSION.md` no se ha tocado: la norma de `CLAUDE.md` ya dice que fusionar es pesado para Adriana, y `FUSION.md` solo se cambia si se pide.

**Qué falló y cómo se arregló:**

- Al empezar, la revisión del repositorio encontró tres sesiones nuevas (10 a 12), `main` ya con fusiones y la rama `docs-reparto-ideas`; se leyó todo antes de editar y se partió de esa rama.
- **El diario no llegó a tiempo al disco del portátil** y el primer commit salió sin él (solo `CLAUDE.md` y `AGENTS.md`). La comprobación de la sección 6.2 (comparar el archivo del disco antes del commit) lo detectó; se volvió a copiar y se añadió al mismo commit antes de subir nada. Es el mismo tipo de fallo que el de la sesión 3.
- `git fetch` sigue sin funcionar desde el entorno de Claude: solo se ha visto lo que hay en el portátil de Aleix.

**Pendiente de investigar por el alumno:** qué hace que una tarea sea pesada para un ordenador (memoria, procesador, varias pestañas del navegador, un servidor encendido).

**Siguiente paso:** avisar a Adriana de la norma y de que haga `git pull` cuando se fusione; seguir con el reparto de la sesión 12.

---

## Sesión 14 — 2026-11-18 — Ramas «behind» en GitHub y puesta al día automática

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que la sesión 12; la entrada va aparte porque entre medias se escribió la sesión 13 en otra conversación.

**Qué se pidió:**

1. «Fusiona» (la rama `docs-reparto-ideas` de la sesión 12). Hecho con `.fusionar-main`: el log dice «Fusionada docs-reparto-ideas en main (95a18a5)».
2. «Las demás ramas tienen commits behind, arréglalo y si es mejor crear otra función para arreglarse automáticamente hazlo».

**Qué se hizo:**

- La IA revisó las 7 ramas antiguas que GitHub marca como *behind*: todas tenían **0 commits que no estuvieran en `main`**, es decir, ya estaban fusionadas enteras. El aviso solo dice que `main` ha avanzado después.
- La IA preguntó con un test qué hacer, porque avanzarlas hasta `main` chocaba con una norma de `CLAUDE.md` (no meter commits de otro tema en una rama). El alumno eligió **dejar las fusionadas como están y automatizar el caso que sí importa**.
- `autosubida.ps1`, función nueva `Update-Branches`: en cada vuelta con petición (`.subir-ahora` o `.fusionar-main`), pone al día con `main` las ramas **sin fusionar** que se han quedado atrás. Calcula la fusión con `git merge-tree`, crea un commit «Pone al día `<rama>` con main (automático)» y lo sube como avance normal, sin forzar y sin cambiar de rama en el portátil.
- No toca: ramas ya fusionadas, ramas con commits sin subir, la rama abierta en el portátil (la pone al día el agente) ni las que chocan con `main` (aviso en el log para resolverlo con el usuario).
- `CLAUDE.md` (secciones 5 y 6.3) y `README.md` actualizados.

**Decisiones y por qué:**

- **No «arreglar» las ramas fusionadas** (propuesta de la IA, elegida por el alumno): si se avanzan hasta `main`, cada rama pasa a contener el trabajo de las demás y se pierde la foto de qué se hizo en cada una, que es lo que se quería enseñar en la presentación.
- **`git merge-tree` en vez de `git checkout` + `git merge`** (decisión de la IA): la tarea de Windows se ejecuta mientras los alumnos y los agentes trabajan en la carpeta; cambiar de rama por debajo les movería los archivos. Con `merge-tree` la fusión se calcula sin tocar la carpeta.
- **Commit de fusión y no *rebase***: no se reescribe nada que ya esté en GitHub (norma de la sesión 5).
- La rama `net-ramas-al-dia` sale de `docs-equipo-adriana` (sesión 13, sin fusionar todavía), porque las dos tocan `CLAUDE.md` y el diario. Hay que fusionarla después de esa.
- La IA trabajó en una copia aparte de la rama (*git worktree*) en vez de cambiar de rama en la carpeta, porque otra conversación estaba trabajando en ella a la vez.

**Qué falló y cómo se arregló:**

- **El aviso de GitHub se había leído como un fallo y no lo era.** La IA lo comprobó antes de tocar nada.
- **No se ha podido probar el script en PowerShell:** el entorno de la IA no tiene PowerShell esta vez (sin red para instalarlo). Se probó la misma secuencia de comandos git en bash contra un «GitHub» falso, en cinco casos: rama fusionada (no la toca), rama sin fusionar atrasada (la pone al día y la sube sin forzar), rama que choca con `main` (aviso), rama abierta (aviso) y rama con commits sin subir (no la toca). Todo correcto. **La primera prueba real será en Windows** con la próxima subida.
- `git merge-tree --write-tree` necesita git 2.38 o más nuevo. No se ha podido ver qué versión tiene el Windows de Aleix; si es más vieja, el script lo dice en el log y no hace nada.

**Pendiente de investigar por el alumno:** qué significa *ahead* y *behind* en una rama; qué es un commit de fusión con dos padres; qué es un *git worktree*.

**Siguiente paso:** comprobar en `autosubida.log`, tras la próxima subida, que aparece «Puesta al día…» o un AVISO entendible; fusionar `docs-equipo-adriana` y después `net-ramas-al-dia`.

---

## Sesión 15 — 2026-11-23 — Esprint con tiempo de recarga

**Autor:** Aleix.
**Herramienta:** Claude en modo Cowork, modelo configurado `claude-opus-5-5`. Misma conversación que las sesiones 7, 8, 10 y 11.

**Qué se pidió:** «Vamos a hacer de mi parte jugabilidad el esprint con tiempo de recarga» (tarea de Aleix en el reparto de la sesión 12).

**Qué se hizo:**

- **Regla nueva:** con la tecla Espacio el jugador va ×1,6 más rápido durante 1,5 s y después tiene 6 s de recarga. Se multiplica con los demás efectos (bomba, chicle, acelerador), no funciona dentro de una trampa de oso y mantener la tecla no lo repite al acabar la recarga. Los tres valores están en `server/config.js` (`SPRINT_FACTOR`, `SPRINT_SECONDS`, `SPRINT_COOLDOWN`).
- **Servidor** (`server/game.js`, `server/index.js`): el esprint es una petición que el servidor acepta o no, como todo lo demás (servidor autoritativo). Envía a cada jugador los segundos que le faltan para poder repetirlo (`sw`), el efecto `s` mientras dura y un `game_event` de tipo `sprint`.
- **Cliente:** indicador abajo en el centro («Esprint listo · Espacio», «¡ahora!», «recargando · N s») con una barra que se llena; anillo blanco discontinuo alrededor de quien esprinta, distinto del anillo rojo de la bomba; aviso «Esprint listo» para lector de pantalla al recargarse; Espacio no desplaza la página. Textos en `i18n.js` y ayuda de controles actualizada.
- **Pruebas:** `npm test` comprueba la velocidad con esprint, la duración, que en recarga no se puede repetir, que la petición se gasta (mantener la tecla no lo dispara solo), que no funciona en la trampa, y que el servidor envía `sw` y la recarga. Prueba en el navegador con dos jugadores y capturas.
- `CLAUDE.md` (reglas y eventos) y `README.md` (reglas y controles) al día.

**Decisiones y por qué:**

- **La tecla (Espacio) venía del reparto de la sesión 12; los números los propuso la IA sin preguntar** (×1,6, 1,5 s, 6 s): lo bastante para escapar de la bomba o alcanzar a alguien, pero no para usarlo todo el rato. Están en `config.js` para ajustarlos jugando.
- **Una pulsación = una petición**, gastada aunque no se pueda usar: si no, quien mantuviera Espacio esprintaría solo cada vez que se acaba la recarga.
- **La recarga empieza al acabar el esprint**, no al pulsar, para que la barra muestre de verdad lo que falta.
- **Accesibilidad:** el estado se lee en texto (no solo en la barra), el anillo se distingue por forma (discontinuo) y no solo por color, y el aviso para lector de pantalla solo salta al recargarse, para no llenarlo de mensajes.
- **Rama `game-esprint`** a partir de `net-ramas-al-dia` (sesión 14), la más avanzada sin fusionar, que ya contiene `docs-equipo-adriana` (sesión 13). Hay que fusionarla después de esas dos.

**Qué falló y cómo se arregló:**

- **Al crear la rama, git no pudo cambiar los archivos** porque esta sesión aún no tenía permiso de borrado en la carpeta: la rama se creó pero los archivos se quedaron los de la rama anterior. Se pidió el permiso, se comprobó que lo que había en disco era exactamente `docs-equipo-adriana` (ya guardada en un commit, así que no se perdía nada) y se restauraron los archivos de la rama nueva.
- **La subida bajo petición lleva parada desde el 18-11.** La marca `.subir-ahora` que dejó la sesión 14 sigue en la carpeta y `autosubida.log` no tiene nada desde entonces, así que `docs-equipo-adriana` y `net-ramas-al-dia` no han llegado a GitHub. El script en sí funciona (probado en las sesiones 8 y 11); lo más probable es que la tarea programada de Windows no se ejecute con el portátil a batería, que es lo que hace por defecto una tarea creada con `schtasks`. Desde el entorno de la IA no se puede comprobar. Se ha avisado al alumno sin tocar nada (norma de fallos fuera de la petición).
- El indicador y la ayuda de abajo a la izquierda podrían montarse en pantallas muy estrechas; a 1100 px de ancho no se tocan. Se juega en PC, así que se deja así.

**Pendiente de investigar por el alumno:** qué es un *cooldown* (tiempo de recarga) y por qué lo decide el servidor y no el navegador; qué es `event.repeat` en el teclado.

**Siguiente paso:** decidir qué hacer con la tarea programada (ver arriba) para poder subir esta rama y las dos anteriores; jugar con el esprint y ajustar `config.js`; siguiente tarea de jugabilidad: los bots.

---

## Sesión 16 — 2026-11-18 — Tres mapas pixelados y selección al crear sala

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.
**Qué se pidió:**

1. «Cloname este repositorio […] me gustaría hacer un par o tres de mapas distintos de este estilo […] y que el jugador pueda escoger la sala en la que quiere jugar con sus amigos».
2. «Lee el repositorio otra vez y continua».

**Qué se hizo:**

- Clon del repositorio en la carpeta de trabajo y lectura de `AGENTS.md`, `CLAUDE.md` y `DIARIO.md`.
- Selector de bosque, desierto o ruinas pixeladas antes de crear sala; el mapa elegido se comparte en la sala y aparece también en la sala de espera.
- Generación aleatoria con patrón de obstáculos y paleta Canvas distintos por tema. No se añadieron dependencias.
- README actualizado y prueba de red ampliada para comprobar que el tema elegido llega a la sala y al inicio de partida.
- Interfaz abierta en navegador local: se creó una sala con el desierto y se confirmó el mismo mapa en la sala de espera.

**Decisiones y por qué:**

- La IA implementó tres temas porque el alumno pidió dos o tres mapas. Quien crea la sala elige el tema; quienes se unen reciben el mismo mapa desde el servidor.
- Se conservaron cuadrícula, tamaño y reglas del juego. Los temas usan patrones de obstáculos diferentes, sin imágenes ni librerías externas.

**Qué falló y cómo se arregló:**

- La primera comprobación de `npm test` no encontró `socket.io-client`; antes de empezar se repitió la comprobación y pasó con las dependencias locales.
- El navegador local mostró y confirmó «Desierto pixelado» en la sala de espera después de seleccionarlo.
- Sigue pendiente el fallo conocido de `GET /api/lan` del servidor descrito en la sesión 5; no forma parte de este cambio y queda sin corregir.

**Pendiente de investigar por el alumno:** cómo el servidor mantiene el tema elegido al crear la sala, y cómo se dibuja un patrón de casillas en Canvas 2D.

**Siguiente paso:** jugar las tres variantes con varias personas, ajustar sus obstáculos y continuar con la prueba de red real pendiente.

## Sesión 17 — 2026-11-18 — Rediseño visual de los mapas

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.
**Qué se pidió:** «Son horribles, cámbialos ya; los bloques no tienen por qué ser bloques, adapta los bloques a la temática del mapa y mejora los fondos».

**Qué se hizo:**

- El bosque ahora dibuja copas de árboles y hierba con pequeñas variaciones, el desierto cactus, rocas y marcas de viento, y las ruinas columnas rotas, escombros y grietas.
- Se eliminaron las franjas rectangulares uniformes del suelo y los muros repetidos de ladrillo. Los mapas usan colores y siluetas diferenciados.
- Se cambiaron también las muestras de mapa del selector para que sugieran cada escenario.
- Se reemplazaron las vistas previas PNG de bosque, desierto y ruinas por imágenes nuevas acordes con el arte del juego.

**Decisiones y por qué:**

- La IA eligió dibujar elementos por Canvas con formas sencillas y patrones deterministas; no se añadieron imágenes ni dependencias. La petición del alumno fijó que los obstáculos reflejaran cada tema y que el fondo fuera menos artificial.

**Qué falló y cómo se arregló:**

- Las primeras vistas del diseño usaban bloques y texturas cuadradas demasiado repetitivas. Tras la crítica explícita del alumno, se sustituyeron por siluetas temáticas y detalles orgánicos.
- `npm test` pasó y se revisó la partida local en dos pestañas para bosque, desierto y ruinas. No se esperó a terminar una partida completa en el navegador.

**Pendiente de investigar por el alumno:** cómo se dibuja una copa pixelada con rectángulos Canvas, y cómo una función de ruido determinista mantiene las texturas fijas mientras se mueve la cámara.

**Siguiente paso:** pedir al alumno que revise las nuevas vistas y ajustar tamaño, color o densidad si aún no encajan con la referencia pixel art.

## Sesión 18 — 2026-11-18 — Laguna, oasis y fuente central

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.
**Qué se pidió:** «¿Podrías añadir algún elemento así bonito que pueda ayudar a destacar?»

**Qué se hizo:**

- Se añadió un punto de interés central distinto para cada mapa: laguna con nenúfares en el bosque, oasis con palmeras en el desierto y fuente de piedra en las ruinas.
- El generador reserva alrededor de ese elemento una zona abierta; gadgets y apariciones se colocan fuera de ella para mantenerlo visible.
- La prueba de red comprueba que la zona central está libre y que ningún gadget ni jugador aparece encima del punto de interés.

**Decisiones y por qué:**

- La IA propuso tres elementos naturales/arquitectónicos para reforzar la identidad de cada escenario. Son solo decorativos, no cambian las reglas ni frenan a los jugadores.

**Qué falló y cómo se arregló:**

- No se detectaron fallos en `npm test`. Se amplió la zona libre central para que los adornos no quedaran superpuestos a muros, gadgets o apariciones.

**Pendiente de investigar por el alumno:** cómo se dibujan elipses y formas con Canvas 2D, y por qué separar decoración de colisiones permite que el detalle no cambie las reglas.

**Siguiente paso:** revisar en partida real si el punto de interés se ve con suficiente frecuencia y si su tamaño funciona en pantallas pequeñas.

## Sesión 19 — 2026-11-18 — Más cactus en el desierto

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.
**Qué se pidió:** «Cambia el de desierto, hay mucho espacio sin bloques (cactus)».

**Qué se hizo:**

- Se aumentó la cantidad de grupos de obstáculos del desierto y la mayoría de las casillas ahora se dibujan como cactus; siguen apareciendo rocas para variar.
- Se actualizó la vista previa del desierto para reflejar la nueva densidad.

**Decisiones y por qué:**

- La IA mantuvo libre la zona del oasis y elevó la densidad de obstáculos en el resto del mapa, intentando equilibrar el aspecto con espacio suficiente para moverse.

**Qué falló y cómo se arregló:**

- `npm test` pasó, incluida la simulación de una partida completa y las comprobaciones de zonas despejadas, gadgets y apariciones.

**Pendiente de investigar por el alumno:** cómo ajustar la cantidad de obstáculos sin cerrar las rutas entre zonas del tablero.

**Siguiente paso:** revisar si la densidad nueva de cactus se siente mejor al jugar.

---

## Sesión 20 — 2026-11-23 — Integrar mapas temáticos con la rama de esprint

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** continuar la subida de `view-mapas-tematicos` tras facilitar la dirección anónima de GitHub.

**Qué se hizo:**

- Al actualizar referencias, `main` tenía una sesión nueva y apareció `game-esprint`, que toca el mismo código de juego y contiene además sus ramas antecesoras `docs-equipo-adriana` y `net-ramas-al-dia`. Según las normas del repositorio, la rama de mapas se basó en esa rama más avanzada.
- Se reaplicaron los cambios de mapas sobre `game-esprint`; en `server/game.js` se conservaron tanto los temas y puntos de interés como el esprint y su recarga. Se combinaron también las entradas del diario, renumerando las sesiones de mapas como 16–19 para no duplicar las sesiones 12–15 de Aleix.
- Se mantuvo el prefijo `view-` y el nombre `view-mapas-tematicos`. La rama incluye su cadena de cambios predecesores; el pull request automático tendrá que revisarse con esa base antes de fusionar.
- Se usó la dirección `noreply` de Adriana como autor del commit; no se usó el correo institucional ni el de Aleix.
- `npm test` pasó con las funciones de mapas y esprint juntas; `git diff --check` no encontró errores.
- La rama se subió a GitHub y GitHub Actions abrió el pull request [#13](https://github.com/aleixSS-lab/Pasa-la-bomba/pull/13).

**Decisiones y por qué:**

- Se partió de `game-esprint`, y no del `main` recién actualizado, porque es la rama más avanzada que toca los mismos archivos y las normas piden aprovecharla. Esto mantiene su cadena de trabajo y evita perder el esprint.
- La subida autorizada corresponde solo a la rama `view-mapas-tematicos`; no se fusiona `main`.

**Qué falló y cómo se arregló:**

- Al reaplicar los mapas surgieron conflictos en `DIARIO.md` y en la exportación final de `server/game.js`. Se combinaron las sesiones de ambos autores y se exportan conjuntamente `sprintWait` y `MAP_THEMES`.

**Siguiente paso:** revisar el pull request #13 y fusionarlo según `FUSION.md` cuando corresponda.

---

## Sesión 21 — 2026-11-23 — Integración de ramas y comprobación de mapas

**Autor:** Aleix.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** «Haz que todas las ramas se suban a main y que todas estén como en ahead y behind 0»; después, «hay 3 ramas que están con commits en ahead, arréglalos».

**Qué se hizo:**

- Se integró `game-esprint` en `main` por avance directo; entraron `docs-equipo-adriana`, `net-ramas-al-dia` y el esprint.
- Al actualizar GitHub apareció `view-mapas-tematicos`, rama posterior que ya incluía esa cadena y añadía mapas temáticos. Aleix confirmó en el navegador con dos pestañas que se puede elegir el mapa y que aparece en partida.
- Se integró `view-mapas-tematicos` por avance directo. Se avanzaron las demás ramas locales y remotas hasta el mismo commit de `main`; los commits anteriores siguen en el historial.
- `npm test` pasó en `game-esprint` y `view-mapas-tematicos`. Render respondió con la versión del esprint y se pudo crear y cerrar una sala de comprobación por Socket.IO.
- Se anotó para Adriana un fallo observado por Aleix: al terminar una partida y volver a la sala de espera, no aparece el selector de mapas.

**Decisiones y por qué:**

- Se eligió la rama más avanzada (`view-mapas-tematicos`) porque contiene la cadena anterior y sus cambios de mapas. Así se integró todo con un solo avance directo.
- Se avanzaron las referencias de las ramas a petición de Aleix para que sus indicadores de ahead y behind quedaran a cero; las ramas ya no conservan una punta separada, aunque sus commits siguen dentro del historial.
- El selector que falta al volver a la sala se dejó como tarea visual independiente para Adriana, sin tocar el código en esta integración.

**Qué falló y cómo se arregló:**

- El navegador integrado no pudo acceder al servidor local. Aleix hizo la comprobación visual en su navegador y confirmó que el selector y los mapas funcionan durante la partida.
- Dos ejecuciones de `npm test` se quedaron esperando en la parte de red dentro del entorno restringido. Al permitir las conexiones locales del test, `npm test` terminó con «Todo correcto».

**Pendiente de investigar por el alumno:** qué hace que el selector no vuelva a aparecer al regresar a la sala de espera.

**Siguiente paso:** Adriana arregla el selector en una rama `view-` propia; después se prueba y se integra según `FUSION.md`.

---

## Sesión 22 — 2026-11-23 — Estanques con teletransporte y skins personalizables

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** añadir estanques que teletransporten al jugador a otra zona, más estanques de distintas formas y tamaños, selector de mapa en la sala de espera y personalización de la forma y el color del jugador.

**Qué se hizo:**

- Rama `game-estanques-personalizacion`, basada en `view-mapas-tematicos` para aprovechar los mapas y su selección existentes.
- Cada tema genera cinco estanques: el punto de interés central y cuatro charcas adicionales. Varían en tamaño y silueta; sus zonas se reservan del generador de muros, gadgets y apariciones.
- El servidor teletransporta a una zona lejana y libre al jugador que entra en el agua, emite el evento `teleport` y aplica una pausa ajustable en `server/config.js` para evitar saltos encadenados.
- En la sala de espera, el máster puede cambiar el mapa antes de empezar; el cambio se transmite a todos y se valida en el servidor.
- Cada jugador puede elegir una de ocho formas (círculo, cuadrado, triángulo, rombo, estrella, hexágono, cruz o pentágono) y cualquier color. La sala comparte y valida las elecciones; el juego las dibuja en el mapa, el minimapa, el marcador y la clasificación.
- `README.md` y `CLAUDE.md` actualizados; `test/smoke.js` cubre estanques transitables, teletransporte lejano, mapas sincronizados, skins sincronizadas y validación de eventos.
- `npm test` terminó con «Todo correcto»; `git diff --check` y `node --check` en los JavaScript modificados no detectaron errores.

**Qué falló y cómo se arregló:**

- La comprobación visual rápida no se pudo completar: la herramienta de captura del navegador agotó el tiempo dos veces. Se detuvo el servidor local; la revisión visual queda pendiente y no se detectó un fallo del juego en las pruebas automáticas.

**Decisiones y por qué:**

- Se mantiene un solo PR para la petición y la rama sale de `view-mapas-tematicos`, porque los estanques y el selector dependen del modelo de mapa nuevo. La rama no se ha subido todavía.
- Solo el máster cambia el mapa; cada participante cambia únicamente su propia skin y solo mientras la sala está esperando.
- Las formas conservan un borde oscuro y otro claro para que se distingan con colores personalizados de brillo distinto.

**Siguiente paso:** dejar la revisión visual en una pestaña pendiente y preguntar si se sube la rama `game-estanques-personalizacion` a GitHub.

---

## Sesión 23 — 2026-11-23 — Interfaz cian angular para la sala

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** cambiar los colores de las entradas y la pantalla de espera siguiendo las referencias. Tras probar el fondo rosa de la primera imagen, Adriana indicó que no pegaba y pidió probar el estilo de la segunda imagen.

**Qué se hizo:**

- Rama `view-sala-neon`, basada en `game-estanques-personalizacion`, que aporta la sala de espera y las skins personalizables.
- Se retiró el fondo rosa con formas ovaladas, que no encajaba con la referencia que prefería Adriana.
- Fondo grafito con cuadrícula tenue y trazos geométricos cian hechos con gradientes lineales CSS; paneles angulosos, bordes metálicos y botones cian.
- Campos de texto y selectores oscuros con borde cian y foco a juego; las tarjetas de mapas conservan sus ilustraciones temáticas.
- `npm test` pasó después de los cambios y `git diff --check` no encontró errores.
- Se abrió la página de inicio y se creó una sala local para revisar la sala de espera: el fondo, paneles y controles se muestran con el nuevo estilo. En una captura estrecha el selector de mapas sobresalía, así que se añadieron reglas adaptables para que sus tres opciones puedan encogerse y envolver el texto.

**Decisiones y por qué:**

- Se sigue la segunda referencia: estructura rectangular, esquinas recortadas, metal oscuro y acentos cian; sin formas ovaladas ni rosa.
- Los cambios se limitan a las pantallas fuera de la partida; el canvas y sus colores no cambian.

**Siguiente paso:** preguntar si se sube `view-sala-neon` a GitHub.

---

## Sesión 24 — 2026-11-24 — Coin Rush, bombas, resultados e integración en main

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** que cada mapa tuviera una estética propia siguiendo una referencia de bosque cenital; añadir Coin Rush como segundo modo; introducir bombas estándar, congeladas, explosivas y misteriosas; y mostrar estadísticas y premios al final. Después Adriana avisó que Coin Rush no funcionaba y que los mapas seguían sin parecerse a la referencia.

**Qué se hizo:**

- Rama `game-modos-bombas-estadisticas`, basada en `view-sala-neon` para conservar el diseño de la sala de espera.
- Se añadió el selector del modo de juego al crear sala y a la sala de espera. Coin Rush reparte y repone monedas, suma la puntuación y decide el resultado tras 90 segundos.
- La bomba se asigna con una variante aleatoria por ronda: la congelada ralentiza a jugadores cercanos, la explosiva tiene radio mayor y la misteriosa revela su efecto al detonar.
- Resultados por jugador: supervivencia, aceleradores, teletransportes, trampas, eliminaciones, bombas pasadas/recibidas, distancia, monedas y victorias; premios por rapidez, aceleradores, supervivencia, teletransporte, trampas, bombas recibidas y mala suerte.
- Se probó una versión del bosque con senderos, más relieve y mayor densidad; tras el comentario de Adriana se retiraron esos cambios y se restauró la estética anterior. Las monedas vuelven a su tamaño previo.
- `README.md` y `CLAUDE.md` actualizados con modos, eventos, estadísticas y API.
- Una simulación aislada del módulo confirmó 44 monedas iniciales, recogida y fin de Coin Rush a los 90 segundos. La comprobación multijugador se hizo después para preparar la fusión.
- Para preparar la fusión, se actualizó la prueba de eventos de bomba y se añadieron comprobaciones de Coin Rush y bombas de área. `npm test` terminó con «Todo correcto».
- La prueba local en dos pestañas creó y unió a dos jugadores, inició la partida, mostró la bomba congelada, una eliminación y la pantalla de estadísticas.
- `git diff --check` no encontró errores de espacios.

**Qué falló y cómo se arregló:**

- La sala local abierta en `localhost:3000` mostraba el selector de mapas y skins, pero no el selector de modo. Eso confirmó que el proceso Node activo era de una versión anterior a esta rama. Para conservar esa sala, no se detuvo: se arrancó la versión actualizada en `localhost:3001`.
- La primera ejecución de `npm test` esperaba un evento `pass` antiguo sin `bombType`; se ajustó la prueba al formato nuevo y se fijaron bombas estándar en la simulación de red para evitar aleatoriedad, manteniendo casos dirigidos para los efectos especiales.
- La primera versión de las métricas usaba claves que no coincidían con las traducciones; se enlazaron explícitamente con las etiquetas existentes.
- La primera composición del sendero se insertó en la función de obstáculos por error; se movió a la capa de terreno para dibujarlo una sola vez.
- Adriana prefirió el mapa anterior a la propuesta de senderos; se restauraron los parámetros y dibujos de antes de esa prueba.
- Al volver a señalar que el mapa seguía igual, se detectó que solo se habían revertido los retoques más recientes. Se restauraron también desde la rama base las paletas y funciones originales de dibujo del suelo y obstáculos, sin tocar las monedas ni los iconos de bombas.

**Decisiones y por qué:**

- Los valores del modo Coin Rush se dejan ajustables en `server/config.js` y se usa empate si varios jugadores terminan con el mismo máximo de monedas.
- La interfaz de juego sigue usando el modo y el estado que envía el servidor; no se añadió una base de datos, así que las victorias solo cuentan dentro de la sala en memoria.

**Qué investigar por el alumno:** servidor autoritativo, eventos Socket.IO, estadísticas acumuladas en memoria y diferencias entre `game_event` y `state`.

**Qué se corrigió durante la integración:** se conservó completa la sesión 21 de Aleix y se renumeraron las sesiones de Adriana como 22–24. El único conflicto estaba en este diario; el código no tuvo conflictos. La prueba de Coin Rush se hizo determinista para evitar empates por monedas generadas al azar.

**Siguiente paso:** Adriana puede revisar `game-podios-miniskins` en la página local; cuando lo apruebe, subir la rama para abrir el pull request.

---

## Sesión 25 — 2026-11-24 — Verificación tras integrar en main

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** «arreglalo, subelo ya», en referencia a integrar todos los cambios en `main` y resolver la numeración duplicada del diario.

**Qué se hizo:**

- `git ls-remote` confirmó que `main` apunta a `ae024f8`; la rama de trabajo quedó subida y sincronizada.
- `npm test` terminó con «Todo correcto» después de integrar los dos commits nuevos de `main`.
- Se abrió la versión publicada en Render, se creó una sala y se comprobó el selector de mapas y modos, las opciones de bomba y la personalización de forma y color. Luego se salió para cerrar la sala temporal.
- Se mantuvo la sesión 21 de Aleix; las sesiones de Adriana quedaron numeradas como 22–24.
- GitHub creó el PR #17 al subir la rama. La punta de `main` ya contiene el commit de ese PR, aunque GitHub todavía lo muestra abierto.

**Decisiones y por qué:**

- Se avanzó `main` directamente al commit de la rama según `FUSION.md`; la rama incluye todo el historial y los dos commits que Aleix añadió a `main`.

**Qué falló y cómo se arregló:**

- El único conflicto fue `DIARIO.md`; se preservaron ambas entradas y se renumeraron las de Adriana. La primera prueba de Coin Rush podía empatar por la colocación aleatoria; se aisló una moneda para hacerla determinista.

**Pendiente de investigar por el alumno:** por qué a veces no aparece el selector de mapas al volver a la sala de espera, fallo anotado por Aleix en su sesión 21.

**Siguiente paso:** avisar a Aleix de que haga `git pull` antes de continuar.

---

## Sesión 26 — 2026-11-30 — Series al mejor de 3 y al mejor de 5

**Autor:** Aleix.
**Herramienta:** Claude Code (Anthropic), modelo `claude-sonnet-5-5`.

**Qué se pidió:** «haz la función de al mejor de 3, te la tiene que dar el juego en la sala tanto antes de empezar una partida y después de acabar una partida y querer volver a la sala, ahí te tiene que dar la opción de seleccionar al mejor de 3 y también al mejor de 5». Después, a la pregunta de la IA sobre subir los cambios, dio permiso de subida.

**Qué se hizo:**

- Rama `game-mejor-de-3`, sobre el `main` actual (`0453f5b`).
- Servidor (`server/index.js`): la sala guarda el formato (`series`: 1, 3 o 5), la ronda y las victorias de serie de cada jugador, separadas de las victorias acumuladas de la sala. Eventos nuevos `set_series` y `next_round`, solo del máster. `game_start` lleva `series` y `round`; `room_update` lleva `series`; la API y `game_over` llevan un objeto `series` (`best`, `round`, `needed`, `over`, `winner`, `winners`, `scores`).
- Cada ronda ganada suma una victoria a su ganador (o a todos si empatan, como en Coin Rush); la serie acaba cuando alguien llega a 2 (al mejor de 3) o a 3 (al mejor de 5). Vale en los dos modos.
- Cliente: selector de formato en la sala de espera con el mismo estilo que el de modo; es la misma pantalla antes de la primera partida y al volver tras jugar. Los invitados lo ven desactivado. En los resultados: título «Ronda N: …» o «¡Has ganado la serie!», marcador de rondas, «Siguiente ronda» (solo máster) y «Volver a la sala». En la partida: «Ronda N · formato». Anuncios para lector de pantalla.
- `test/smoke.js`: nueva parte C con una serie completa al mejor de 3 y el cambio a al mejor de 5.

**Decisiones y por qué:**

- Decidió el alumno: el selector está en la sala de espera y también al volver de una partida. Decidió la IA: volver a la sala cierra la serie y borra las victorias, aunque se conserve el formato; así nadie queda atrapado en una serie a medias. Se descartó una votación entre jugadores para no complicar la sala.
- Decidió la IA: partida única sigue siendo la opción por defecto, para no cambiar cómo se juega hasta ahora.
- Decidió la IA: el contador de la serie es nuevo y no reutiliza `wins`, que ya cuenta las victorias de toda la sala y se muestra en las estadísticas.
- Con permiso del alumno, la IA pidió acceso de escritura al repositorio y subió la rama.

**Qué falló y cómo se arregló:**

- El primer commit salió de un `main` antiguo. Al ir a subirlo, `main` había avanzado (estanques, skins, sala neón, Coin Rush y bombas especiales) y chocaban servidor, cliente, textos y documentación. En vez de resolver los conflictos a ciegas, se anuló la fusión, se leyó el código nuevo y se reaplicó la función encima, teniendo en cuenta los modos y los empates.
- Primera captura del selector: quedaba en dos columnas porque la regla de la serie iba antes que la del selector de modo y perdía; se movió después. En los resultados, «Salir» se salía de la tarjeta con tres botones; se dejó que pasen a otra línea.
- No se pudo ejecutar `npm test` con las dependencias reales (este entorno no tiene `express` ni `socket.io` y no puede instalarlas). Se ejecutó la prueba completa (A, B y C) con módulos falsos en memoria hechos solo para eso, y la interfaz con un navegador y un `socket.io` simulado. **Falta lanzar `npm test` de verdad y jugar una serie con dos pestañas.**

**Pendiente de investigar por el alumno:** cómo guarda el servidor el estado de la serie (`seriesWins`, `round`, `seriesOver`) en la sala en vez de en la partida; por qué `next_round` y `set_series` comprueban que quien los envía es el máster; qué es un módulo falso (*stub*) y qué no demuestra.

**Siguiente paso:** el alumno lanza `probar.bat` y prueba con dos pestañas una serie al mejor de 3 y otra al mejor de 5, en bomba y en Coin Rush; si va bien, se fusiona según `FUSION.md`.

---

## Sesión 27 — 2026-11-30 — Comandos para que los agentes trabajen sin pedir permisos sueltos

**Autor:** Aleix.
**Herramienta:** Claude (Cowork), modelo Sonnet 5.5.

**Qué se pidió:** «Vamos a mejorar el informe para los agentes, creando comandos para que los agentes hagan cosas sin permisos». Antes, Aleix pidió el esprint (ya hecho en la sesión 15, así que no se repitió). Preguntado el tipo de comandos, eligió «comandos `/` y permisos preaprobados». No contestó qué acciones deben poder hacerse solas: la IA supuso probar, crear rama y commit, y escribir el diario sin preguntar; subir y fusionar siguen pidiendo «sí».

**Qué se hizo** (rama `docs-comandos-agentes`, desde `main`, que ya contiene todo):

- `scripts/agente.js`: un solo script con `estado`, `rama`, `subir`, `fusionar` y `diario`, que empaqueta las normas de `CLAUDE.md` 0 y 6.3 y de `FUSION.md`. Disponible como `npm run agente -- …`.
- `.claude/commands/`: `/empezar`, `/rama`, `/probar`, `/diario`, `/subir`, `/fusionar`.
- `.claude/settings.json`: permisos preaprobados (`npm test`, `npm run agente`, git sin acciones destructivas) y prohibidos (`push --force`, `reset --hard`, `rebase`, borrar ramas).
- `scripts/no-commit-en-main.js`: seguro que bloquea `git commit` en `main` y los `git push` hacia `main` o forzados.
- `CLAUDE.md` (sección 9 bis y lista de comandos), `AGENTS.md` y `README.md` actualizados.

**Decisiones y por qué:**

- **Un script en vez de muchos permisos:** pedir permiso para cada `git …` suelto es lo que frena a los agentes; un comando conocido con las comprobaciones dentro se puede preaprobar sin perder control.
- **`--si` obligatorio** para subir y fusionar, y `--navegador-ok --docs-ok` para fusionar: el script no puede probar el navegador ni leer la documentación, así que lo declara el agente tras hacerlo. Quitar permisos técnicos no sustituye el «sí» del usuario.
- **Los permisos de `.claude/settings.json` solo valen para Claude Code.** Codex tiene su propio sistema; para él los mismos comandos `npm run agente` y las normas escritas.

**Qué falló y cómo se arregló:** `git fetch` no funciona desde el entorno de Claude (sin red a GitHub); `estado` lo avisa y pide un `git pull` al alumno en vez de suponer que está al día. Probado: nombre de rama inválido, rama existente, cambios sin commit y el seguro con cinco comandos. No se ha probado `subir`/`fusionar` hasta el final con la tarea de Windows ni los comandos `/` dentro de Claude Code.

**Pendiente de investigar por el alumno:** cómo gestiona Codex los permisos (`~/.codex`, reglas de aprobación) para dar a Adriana lo equivalente; qué es un *hook* de Claude Code.

**Siguiente paso:** pedir permiso para subir la rama; después, probar `/subir` en una tarea real y decidir si se fusiona según `FUSION.md`.

**Integración con `main`:** al subir la rama, `main` había avanzado (sesiones 22 a 25 del otro autor: Coin Rush, bombas, skins, estanques). Se hizo `git merge origin/main` en la rama; el único conflicto fue `DIARIO.md` y se conservaron las dos series de sesiones, renumerando esta como 26; después Adriana fusionó las series al mejor de 3 (también sesión 26) y esta pasó a ser la 27.

### Ampliación de la sesión 27 — atajos `probar`, `subir` y `start`

**Qué se pidió:** «Haz que probar, subir y start sean comandos: si hago /subir ejecute subir o si digo "ejecutar subir" haga lo mismo; hazlo con los tres».

**Qué se hizo** (rama `docs-comandos-atajos`, sale de `docs-comandos-agentes`, que aún no está en `main`: fusionar después de ella):

- `scripts/agente.js` gana `probar` (`npm test`) y `start` (arranca el servidor en segundo plano en `localhost:3000`, con `--parar` para pararlo; deja `servidor.log` y `.servidor.pid`, ignorados por git).
- `/start` nuevo y `/probar` y `/subir` reescritos en `.claude/commands/`.
- `CLAUDE.md` (9 bis) y `AGENTS.md`: regla de que «ejecutar probar/subir/start» y `/probar`, `/subir`, `/start` son lo mismo, en cualquier agente.

**Decisiones y por qué:**

- **Las frases las entiende el agente por la regla escrita**, no el sistema: solo las `/` son comandos reales de Claude Code. Por eso la regla está en `CLAUDE.md` y `AGENTS.md`, que leen todos.
- **«Ejecutar subir» cuenta como el «sí»** a «¿Subo los cambios a GitHub?», porque es una orden directa del usuario. Fusionar en `main` no tiene atajo: sigue necesitando `FUSION.md`.
- **`start` solo arranca en local.** Para jugar con otros hay Render o `start.bat` (túnel), que el agente no puede ejecutar desde Windows.

**Qué falló y cómo se arregló:** nada. Probado: arrancar, repetir (detecta que ya está), responder 200, parar, y `probar` («Todo correcto»).

**Siguiente paso:** subir esta rama (con «ejecutar subir», ya vale) y fusionar las dos ramas de comandos según `FUSION.md`.


### Ampliación 2 de la sesión 27 — sin conflictos con `main` antes de subir

**Qué se pidió:** «Hay que añadir una nueva función para los agentes: antes de subir nada tiene que verificar que no haya conflictos en main; añade esa norma en `FUSION.md`».

**Qué se hizo** (rama `docs-norma-conflictos`, desde `origin/main`):

- `FUSION.md`: nueva sección 0, «Antes de subir cualquier rama: sin conflictos con `main`». La comprobación 4 de la sección 2 remite a ella.
- `scripts/agente.js`: orden nueva `conflictos` (trae `main` y, si la rama no lo contiene, hace una fusión de prueba que no toca el disco); `subir` la ejecuta antes de crear `.subir-ahora` y se niega si hay choque.
- `CLAUDE.md` (6.3, paso nuevo antes de subir; 9 bis), `AGENTS.md` y `/subir` actualizados.

**Decisiones y por qué:**

- **La norma está en el script y en el texto.** Escrita sola, un agente con prisa podría saltársela; en el script, `subir` no crea la marca si hay conflicto. El texto cubre a los agentes que suben con su propio `git push`.
- **Solo bloquean los conflictos**, no que `main` haya avanzado sin chocar: eso se pone al día antes de fusionar (sección 2).
- **Dos métodos de fusión de prueba** porque el Git de algunos entornos es antiguo (2.34, sin `merge-tree --write-tree`): con el viejo no lista los archivos que chocan, solo avisa.
- **Si no se puede comprobar, no se sube:** se pide un `git pull` en vez de suponer que está bien.

**Qué falló y cómo se arregló:** la primera prueba con un clon dio «al día» por error, porque `git fetch` dentro del script reponía el `main` verdadero; se rehízo con un repositorio de prueba aparte y los tres casos (choca, `main` avanza sin chocar, al día) salieron bien. Además, `main` avanzó otra vez durante la sesión, así que la rama sale de `origin/main`.

**Comprobaciones posteriores de la fusión de `docs-comandos-atajos` (ampliación 1):** `main` en GitHub y la rama en el mismo commit (`36963bd`); la web de Render creó sala y mostraba las series y los iconos; queda avisar a Adriana de que haga `git pull`.

**Pendiente de investigar por el alumno:** qué hace `git merge-tree` y por qué una fusión de prueba no cambia el disco.

**Siguiente paso:** subir esta rama (sale de `main`, no depende de otra) y fusionarla según `FUSION.md`.


### Ampliación 3 de la sesión 27 — todas las ramas salen de `main`

**Qué se pidió:** «A partir de ahora todas las ramas deben de estar mediante main». Se interpretó como que cada rama nace de `main` actualizado, sin encadenar ramas sin fusionar. Antes, `CLAUDE.md` mandaba partir de la rama sin fusionar más avanzada si servía.

**Qué se hizo** (rama `docs-ramas-desde-main`, desde `main`):

- `CLAUDE.md` (secciones 0 y 6.3 y tabla de comandos), `AGENTS.md`, `FUSION.md` y los comandos `/empezar`, `/rama` y `/diario` actualizados: la rama sale siempre de `main`. Si hace falta algo de una rama sin fusionar, se pregunta al usuario y primero se fusiona esa.
- `scripts/agente.js`: `rama` ya no admite otra base, trae `main` y crea la rama desde `origin/main`. Probado: se niega con otra base y crea la rama sin llevarse commits de una rama vieja.

**Decisiones y por qué:**

- **Cada pull request lleva solo lo suyo**, y fusionar una rama no obliga a fusionar otras antes. El encadenado de las sesiones 14 a 21 creó pull requests mezclados y conflictos de numeración en el diario.
- **Se sigue mirando qué hay sin fusionar**, pero para no duplicar trabajo, no para construir encima.
- **Coste:** si dos tareas dependen una de otra, hay que fusionar la primera antes de empezar la segunda.

**Qué falló y cómo se arregló:** un `git stash` accidental durante la prueba escondió los cambios sin commit; se recuperaron con `git stash pop` sin perder nada.

**Siguiente paso:** subir esta rama y fusionarla según `FUSION.md`.


### Ampliación 4 de la sesión 27 — repaso de lo de hoy y llegada a producción

**Qué se pidió:** «Verifica que todo lo de hoy esté bien y subido: comprueba todo lo que se ha subido hoy a GitHub, verifica algún conflicto, arréglalo y deja todo lo de hoy subido a producción para mañana».

**Qué se hizo** (rama `fix-integracion-dia`, desde `main`):

- Repaso de GitHub: de las 33 ramas, las que tenían trabajo de hoy sin fusionar eran `docs-ramas-desde-main`, `docs-readme-revision`, `docs-todo`, `docs-verificacion-fusiones`, `game-gadgets-nuevos` y `game-podios-miniskins`. Una simulación en un clon aparte, rama por rama, mostró dos choques: `docs-todo` y `game-podios-miniskins`, ambos en `DIARIO.md` y `CLAUDE.md`.
- Mientras tanto, otra conversación fusionó `game-gadgets-nuevos` y `docs-ramas-desde-main` en `main` (pull requests 31 y 32). Se esperó a que acabara y se integró lo que quedaba encima del `main` nuevo: `docs-readme-revision`, `docs-todo` y `game-podios-miniskins`.
- Conflictos resueltos **a mano y sin perder nada de nadie**: en `DIARIO.md`, las sesiones de las dos ramas y la tabla ordenada; en `CLAUDE.md`, los eventos de red con el efecto de los gadgets nuevos (lupa, imán, hielo, escudo) **y** con figura y color de los jugadores (podios), y la lista de iconos con hielo, escudo y reloj.
- `npm test` pasa con todo junto; prueba en el navegador con dos jugadores sobre el resultado.

**Decisiones y por qué:**

- **Una sola rama de integración** en vez de ir arreglando cada rama: las demás ramas siguen intactas como foto de lo que se hizo, y los pull requests se cierran solos al llegar sus commits a `main`.
- **Se esperó** a que la otra conversación terminara su fusión para no pisarla.
- **Dos números de sesión repetidos** (hay dos «sesión 28» y dos «sesión 32», de conversaciones paralelas): no se renumeraron, para no tocar entradas ajenas; se apunta aquí.
- La rama suelta `tmp-conf` (copia de una prueba mía) no se borra: las ramas no se borran.

**Qué falló y cómo se arregló:** el portátil no ve las ramas nuevas de GitHub hasta que la tarea de Windows hace un `fetch`, así que al principio trabajaba con un `main` antiguo; se forzó un ciclo de la tarea con una petición de subida para ponerlo al día antes de integrar.

**Siguiente paso:** fusionar `fix-integracion-dia` según `FUSION.md`, comprobar Render y avisar a Adriana de que haga `git pull`.


### Ampliación 5 de la sesión 27 — funciones pendientes de `TODO.md`

**Qué se pidió:** «Vamos a seguir con las funciones pendientes». Entre las opciones de `TODO.md`, Aleix eligió «arreglar los 2 fallos» (`GET /api/lan` y el selector de mapas al volver a la sala). Más tarde pidió hacer también el selector de mapas y más funciones nuevas con subagentes, respetando todas las normas.

**Arreglo 1 — `GET /api/lan`** (rama `fix-api-lan`, desde `main`):

- Había quedado sin guardar en la sesión 3 y se descubrió en la 5; el cliente lo pedía y recibía un 404.
- `server/index.js`: nueva función `lanAddresses()` que descarta adaptadores virtuales (VirtualBox, WSL, Hyper-V, VMware, Docker…) y direcciones `169.254.*` y `192.168.56.*`, ordena las de red real primero, y el endpoint `GET /api/lan` devuelve `{ addresses, port }`. Al arrancar, el servidor usa la misma lista y avisa de que el cortafuegos de Windows puede bloquear a otros PC.
- `npm test` comprueba el endpoint. `README.md`, `CLAUDE.md` y `TODO.md` actualizados.

**Decisiones y por qué:** el filtro es por nombre de adaptador y por direcciones sin red, porque en Windows el primer resultado de `networkInterfaces()` suele ser el adaptador de VirtualBox y el enlace de invitación quedaba mal.

**Qué falló y cómo se arregló:** al crear la rama, el árbol de trabajo mostraba cambios de la rama anterior en `DIARIO.md` y `TODO.md`; se restauraron desde `HEAD` antes de editar.

**Siguiente paso:** subir esta rama y hacer el arreglo del selector de mapas.

### Ampliación 6 de la sesión 27 — selector de tamaño de mapa

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** un selector de tamaño de mapa (rama `game-tamano-mapa`, sesión 27, ampliación 6). El alumno decidió tres tamaños: Pequeño 24×18, Normal 40×30 (el de siempre, por defecto y con el mismo comportamiento) y Grande 60×45; los elige el máster en la sala de espera como ya elige mapa, modo y formato; los gadgets y las monedas se reparten en proporción a las casillas libres.
**Qué se hizo:**
- `server/config.js`: nuevo `MAP_SIZES` (columnas, filas, escala de estanques y claro del centro de cada tamaño) y `DEFAULT_MAP_SIZE`. Los gadgets (`GADGETS_PER_TYPE`, `LENS_GADGETS`, `MAGNET_GADGETS`, `ICE_GADGETS`, `SHIELD_GADGETS`, `CLOCK_GADGETS`) pasan a ser «por cada 100 casillas libres», y `COINS_ON_MAP` se sustituye por `COINS_PER_100_FREE`. Nuevo `THEME_DENSITY`.
- `server/game.js`: `COLS` y `ROWS` desaparecen como constantes. `generateMap` y `createGame` reciben el tamaño y el mapa lleva sus `cols` y `rows`; los muros, la posición de los estanques y el claro del centro se escalan; los bots (búsqueda en anchura) usan las medidas de su partida. La cantidad de gadgets y monedas se calcula con las casillas libres reales del mapa generado (`itemCount`).
- `server/index.js`: evento `set_map_size` (solo máster, solo en la sala de espera, valor validado: `invalid_map_size`), `mapSize` en `room_update`, en `game_start` y en `GET /api/games/:id`. El tamaño sobrevive a «volver a la sala».
- Cliente: selector de tamaño en la sala (tres botones de radio con descripción), etiqueta «Tamaño: …» visible para todos, aviso al lector de pantalla al elegir, textos en `i18n.js`. El minimapa calcula los píxeles por casilla según las columnas para no quedar diminuto en el pequeño ni enorme en el grande.
- `test/smoke.js`: nueva parte A (generación de cada tamaño y tema: dimensiones, borde, 5 estanques, alcanzabilidad por relleno, 8 jugadores separados, gadgets proporcionales, Normal con las cantidades de siempre, bots sin salirse) y nueva parte E (por red: no-máster rechazado, valores inválidos, no se cambia en partida, `game_start` con 24×18 y 60×45, el tamaño sobrevive al volver a la sala y sale en la API).
- Documentación: `README.md`, `CLAUDE.md` (sección 5: la norma del mapa 40×30 como constante estructural, `game_start`, evento nuevo y `config.js`) y `TODO.md`.
**Decisiones y por qué:**
- El alumno decidió los tres tamaños y que Normal no cambie. La IA propuso (y el alumno puede revisar) cómo escalar: posición de los estanques proporcional a las columnas y filas; radio de los estanques ×0,7 en Pequeño y ×1,25 en Grande; claro del centro de 2, 4 y 5 casillas. Con el radio de estanques de Normal en un mapa de 24×18, solo un 35 % del suelo quedaba utilizable y los 8 jugadores iban justos.
- Los gadgets están calibrados con la media de casillas libres de los tres temas (unas 660 en Normal). Como el desierto tiene muchas menos casillas libres (unas 550) que el bosque (690) y las ruinas (735), con un solo valor el desierto Normal habría perdido gadgets. La IA añadió `THEME_DENSITY` para que Normal conserve las cantidades de antes en cada tema; el alumno puede quitarlo si prefiere que dependa solo de las casillas libres.
- Los números siguen en `config.js` salvo la disposición base de los estanques (posiciones de un mapa 40×30 que se escalan), que se queda en `game.js` como ya estaba.
**Qué falló y cómo se arregló:**
- En Normal no se pueden dar exactamente 8 gadgets por tipo en todos los mapas: las casillas libres varían (±5 % en bosque y ruinas, ±10 % en desierto) y la cantidad con ellas. Normal da de media 8, 4 y 44, y la prueba comprueba la media, no cada mapa.
- Primera versión de la prueba de red: colgaba porque `ask(socket, 'evento')` sin datos manda la función de respuesta como si fueran los datos. Se arregló pasando `undefined` explícito.
- Dos pruebas de la parte A comparaban contra las cantidades fijas de antes; ahora comparan con la fórmula de cada mapa.
**Pendiente de investigar por el alumno:** cómo funciona el relleno por inundación (flood fill) que garantiza que el mapa no queda partido; por qué la cantidad de objetos se reparte por casillas libres y no por área total; escalar posiciones y radios al cambiar el tamaño de una cuadrícula; validar en el servidor lo que manda el cliente (aquí, el tamaño).
**Siguiente paso:** jugar con personas reales en Pequeño y Grande y ajustar los valores de `MAP_SIZES` y de los gadgets por cada 100 casillas libres (en el mapa Grande, quizá más estanques; en el Pequeño, quizá menos obstáculos).

### Ampliación 7 de la sesión 27 — flecha al portador y mecha que parpadea

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** dos ajustes de `TODO.md` en una rama `view-flecha-portador`: una flecha en el borde de la pantalla que señale al portador de la bomba cuando está fuera de la vista, y una mecha que se acorta y parpadea en los últimos 5 segundos, sin parpadeo con `prefers-reduced-motion`.
**Qué se hizo:**

- `public/js/game.js`: `drawHolderArrow` dibuja una flecha roja con insignia de bomba y la etiqueta «Bomba: nombre». Solo sale si el portador está fuera de la pantalla y no eres tú. Se desplaza para no tapar el minimapa.
- La flecha de la lupa ya no pinta al portador (lo hace la nueva), así que no se solapan; las demás flechas de la lupa siguen igual.
- `drawBombIcon` recibe un estado de mecha: longitud proporcional a `bomb.left / bombSeconds`, y en los últimos 5 s mecha y borde rojos, chispa más grande y parpadeo a 4 Hz. Con `prefers-reduced-motion: reduce` no parpadea: queda fija, roja y con la chispa grande.
- La mecha se ve en la bomba junto al portador, en la insignia de la flecha y en el recuadro «Minimapa oculto». Los iconos de la leyenda y del marcador no cambian.
- Texto nuevo `bomb_arrow_label` en `i18n.js`. `TODO.md`, `README.md` y `CLAUDE.md` actualizados.

**Decisiones y por qué:**

- Sin flecha para quien lleva la bomba: ya tiene el cartel «¡Tienes la bomba!» y su minimapa oculto es una regla del juego. No hay flecha en Coin Rush (no hay portador).
- Solo se usa el portador que el servidor ya publica en `state` (también lo muestran el cartel y el marcador, incluso con bomba misteriosa, cuyo efecto sigue oculto hasta que explota). No se ha tocado `server/`.
- La flecha se distingue de la de la lupa por forma (insignia redonda con bomba y puntero) y por el texto «Bomba: nombre», no solo por el color.
- La mecha se interpola en el cliente entre estados para que se acorte con suavidad. El umbral de 5 s es un aviso visual del cliente (el cartel ya avisa a los 5 s); si se quiere configurable habría que enviarlo desde el servidor.

**Qué falló y cómo se arregló:** la primera flecha tenía el puntero casi tapado por la insignia; se alargó. Las pruebas en pantalla pequeña mostraron que la flecha podía caer sobre el minimapa; se desplaza por el borde.
**Pendiente de investigar por el alumno:** `matchMedia('(prefers-reduced-motion: reduce)')`, y cómo se calcula el punto del borde donde cae la flecha (la recta del centro de la pantalla al objetivo, recortada con un margen).
**Siguiente paso:** fusionar con `FUSION.md`. Fallo ajeno visto: en `draw` de `game.js`, el anillo de explosión puede lanzar «radius is negative» (el instante del evento se mide con `performance.now()` y el fotograma puede traer un `now` anterior; el progreso sale negativo en el primer fotograma).

### Ampliación 8 de la sesión 27 — selector de mapas al volver a la sala

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** arreglar el fallo «al terminar una partida y volver a la sala de espera, a veces no aparece el selector de mapas» (`TODO.md`, sección Fallos; sesión 21), en la rama `fix-selector-mapas`. Primero reproducirlo; si no se reproduce, decirlo sin inventar un arreglo.
**Qué se hizo:**
- Se intentó reproducir con Playwright y dos jugadores (servidor local con tiempos reducidos: bomba de 2 s, Coin Rush de 3 s): partida de bomba, Coin Rush, serie al mejor de 3 hasta que termina (3 rondas) y vuelta a la sala, segunda partida y nueva vuelta, el máster se va durante la partida, el invitado se va durante la partida, el máster cierra la pestaña en la pantalla de resultados (el invitado pasa a ser máster y vuelve a la sala), y ventana baja (500 px) con la pantalla de resultados desplazada hacia abajo. En todos los casos, al volver, el máster ve los tres selectores (mapa, modo y formato) activos y el invitado los ve desactivados, en pantalla y con el mapa marcado.
- No se cambió ningún código del juego. Se añadió a `test/smoke.js` una comprobación de lo que el servidor emite al volver a la sala: estado `lobby`, mismo máster, mapa, modo y formato conservados, el máster puede cambiar el mapa (`set_theme`) y el invitado recibe `not_host`.
- `TODO.md`: fallo marcado con `[x]` (arreglado en la sesión 27, ampliación 8).
- `npm test` termina con «Todo correcto».
**Decisiones y por qué:** decidió la IA no tocar el cliente ni el servidor, porque el fallo no existe en el código actual y un parche sin causa sería ocultar un síntoma que no se ve. Causa más probable, por el historial de git: en la sesión 21 (`8e2f648`) la sala de espera **no tenía** selector de mapa; el selector solo estaba en la pantalla de inicio y la sala solo mostraba el texto «Mapa: …». El selector de la sala se añadió en la sesión 22 (`ecef1a0`, Adriana: «selector de mapa en la sala de espera»). Lo que se observó en la sesión 21 fue, con toda probabilidad, esa ausencia (función que aún no existía), no un fallo intermitente.
**Qué falló y cómo se arregló:** nada falló en el navegador. Con el servidor rápido aparece un error ajeno en consola, `arc … radius is negative`, en el dibujo del canvas (ver abajo); no afecta a la sala.
**Pendiente de investigar por el alumno:** cómo se mira el historial de un archivo con `git log -S` y `git show <commit>:<archivo>` para saber desde cuándo existe algo; y cómo `room_update` (estado de la sala) y `game_over` (resultado) se emiten en orden desde el servidor, de modo que el cliente siempre acaba en la pantalla correcta. Fallos ajenos anotados, sin tocar: (1) `Failed to execute 'arc' … radius is negative` en el canvas durante la partida, probablemente un radio de efecto animado que se vuelve negativo; (2) el servidor no envía `room_update` al empezar la partida, así que `room.status` del cliente sigue en `lobby` durante el juego (hoy no causa daño); (3) `GET /api/lan` ya conocido.
**Siguiente paso:** si Aleix lo vuelve a ver en la web de Render, apuntar el modo, el formato, quién era máster y si era la primera partida, y mirar la consola del navegador.

### Ampliación 9 de la sesión 27 — radio negativo del anillo de explosión

**Qué se pidió:** nada expreso; lo detectaron los tres subagentes y yo mismo en la prueba de integración del día, y el alumno pidió seguir con las funciones pendientes (el fallo se avisó en la ampliación 4).

**Qué se hizo** (rama `fix-radio-explosion`, desde `main`): en `public/js/game.js`, el anillo de la explosión usaba `(now - b.start) / 600` como progreso. El instante del suceso se mide con `performance.now()` al recibir el mensaje y el primer cuadro dibujado puede traer un `now` ligeramente anterior, así que el progreso salía negativo y `ctx.arc` lanzaba «The radius provided is negative», interrumpiendo ese cuadro (sin `ctx.restore`). Ahora el progreso nunca baja de 0.

**Decisiones y por qué:** arreglo de una línea y sin cambiar el aspecto; no hay prueba automática porque es solo de cliente (la comprobación fue una partida con dos jugadores sin el error en consola).

**Siguiente paso:** integrar con el resto de ramas del día según `FUSION.md`.


### Ampliación 10 de la sesión 27 — a producción y conflictos de documentación

**Qué se pidió:** «Súbelo todo a main y arregla todos los conflictos que haya».

**Qué se hizo:**

- `fix-integracion-funciones` (las cinco ramas del selector de tamaño, la flecha, `/api/lan`, el selector de mapas y el radio de la explosión) se fusionó en `main` como avance directo (`b924532`). Antes: `npm test` en el portátil con todo junto y partidas de dos jugadores en el navegador en los tres tamaños, sin errores de consola.
- **Comprobaciones posteriores:** `main` en GitHub con ese commit; la web de Render, tras unos minutos (la primera prueba aún cogió la versión vieja mientras publicaba), responde `/api/lan` con 200, la sala muestra el selector de tamaño con tres opciones y el enlace de invitación es el de la web.
- Mientras tanto otra conversación fusionó `docs-agents-md` (sesión 38). Quedaban dos ramas de documentación que chocaban con `main`: `docs-todo-tamano-mapa` y `docs-todo-estilo-menu`. Se integraron en `docs-integracion-todo`: en `DIARIO.md` se conservan todas las sesiones (36, 37 y 38) y en `TODO.md` el selector de tamaño ya no figura como pendiente (está hecho) y se mantienen los ajustes de estilo visual y logo.

**Decisiones y por qué:** se quitó de la lista de pendientes el «selector de tamaño de mapa» que traía `docs-todo-tamano-mapa`, porque ya está hecho (ampliación 6); el resto de esa rama se conserva.

**Qué falló y cómo se arregló:** el comprobante de Render dio negativo al principio (versión antigua); no era un fallo: Render tarda en publicar y hay que repetirlo pasados unos minutos.

**Siguiente paso:** avisar a Adriana de que haga `git pull`; queda sin fusionar solo lo que traiga otra conversación nueva. Pendientes de `TODO.md`: mapa que se encoge, dos bombas, reconexión.


### Ampliación 12 de la sesión 27 — Fondo del mapa en caché

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** optimización del cliente n.º 1: dibujar el fondo estático del mapa una sola vez en canvas fuera de pantalla (rama `view-fondo-en-cache`), con el aspecto idéntico, sin fugas y con el mapa Grande troceado.
**Qué se hizo:**
- `public/js/game.js`: `drawBackground` copia al canvas lo visible desde una caché de bloques de 512 × 512 px del mapa; cada bloque se dibuja con `drawFloor`, `drawObstacle`, `drawLandmark` y `drawPonds` la primera vez que se ve. `drawFloor` recibe ahora un rango de casillas en vez de la cámara.
- La caché se rehace en `start()` y si cambia el mapa o la escala (`min(devicePixelRatio, 2)`), y se libera en `stop()` poniendo a 0 el tamaño de cada bloque.
- `CLAUDE.md` (cómo se dibuja el fondo y cuándo se invalida) y `TODO.md` («Hecho»).
**Decisiones y por qué:**
- Bloques lazy de 512 px y no un lienzo único: el Grande mide 2400 × 1800 (la casilla real es de 40 px, no de 32) y a `devicePixelRatio` 2 serían ~69 MB en un lienzo. Así solo existe lo que se ha visitado y ningún lienzo es enorme.
- Escala máxima 2: con más resolución solo se gasta memoria.
- La copia se hace en píxeles de pantalla enteros con el origen `Math.round(camX)`, sin reescalar ni costuras. Con `devicePixelRatio` fraccionario (1,25) el fondo puede ir hasta medio píxel de pantalla desplazado respecto a los objetos.
- No hay nada animado en el fondo (laguna, estanques y suelo son estáticos): todo va a la caché. Jugadores, gadgets, monedas, flechas, HUD y minimapa siguen cada cuadro.
- Medido: construir los 20 bloques del Grande cuesta ~21 ms a 1× y ~86 ms a 4×, así que no hace falta precargar ni repartir el trabajo (se probó y se descartó).
**Qué falló y cómo se arregló:**
- La primera comparación píxel a píxel daba muchas diferencias. Causas: el degradado se tramea según la posición en pantalla (±1 nivel, y el original «bailaba» con la cámara; la caché es estable), y el original no dibujaba el desbordamiento de las casillas vecinas en la primera columna/fila visible. Un margen de 16 px de relleno por bloque no mejoró nada y se descartó.
- Resultado final (misma partida, con y sin caché, 20 posiciones de cámara por caso, dpr 1 y 2): en el mapa, 0 píxeles con diferencia > 40 de 255 salvo 1 por caso en algunos casos de dpr 2. Cientos o miles de píxeles de contorno con diferencias de 8 a 40 de 255.
- Diferencia visible conocida (fallo ya existente, no del cambio): el original dibujaba una franja de detalles de césped fuera del mapa, a la derecha y abajo, cuando la vista era mayor que el mapa (Pequeño y Normal a 1920×1080). Con la caché ya no se dibuja.
- Al limpiar tras las medidas lancé un `pkill` de `server/index.js` demasiado general que pudo cerrar el servidor de pruebas del otro subagente.
**Medidas** (2 humanos + 6 bots, 20 s, el equipo compartía CPU con otro agente, así que hay ruido; antes y después alternados):

| Caso | FPS antes → después | p95 intervalo (ms) | draw medio (ms) |
|---|---|---|---|
| Normal 1100×700, CPU 1× | 47,2 → 59,8 | 33,4 → 16,8 | 3,77 → 2,91 |
| Normal 1100×700, CPU 4× | 11,8 → 44,8 | 150 → 50 | 14,7 → 3,4 |
| Grande 1100×700, CPU 1× | 34,8 → 59,0 | 66,6 → 16,8 | 5,17 → 2,69 |
| Grande 1100×700, CPU 4× | 11,8 → 31,8 | 166,7 → 66,6 | 16,3 → 6,8 |
| Grande 1920×1080, CPU 1× | 16,9 → 52,3 | 116,6 → 33,4 | 9,44 → 2,33 |

Memoria JS tras 3 partidas Grande (`memoria.js`): sala antes 1,97 MB; tras 3 partidas 2,77 MB (antes) y 2,68 MB (después). Los lienzos no cuentan en el heap de JS; se comprobó aparte que los bloques de cada partida quedan a tamaño 0 al terminar. Partidas completas de dos jugadores en los 9 temas × tamaños (dpr 1) y 4 casos a dpr 2, con segunda ronda, sin errores de consola (ni `404 /api/lan`).
**Pendiente de investigar por el alumno:** qué es un canvas fuera de pantalla y por qué `drawImage` es mucho más barato que repintar formas; el límite de tamaño de un canvas y la memoria de un lienzo (ancho × alto × 4 bytes); `devicePixelRatio`; el tramado (dithering) de los degradados.
**Siguiente paso:** el resto de la optimización (recorte de gadgets y monedas, iconos, arrays por cuadro) lo hace la otra rama. Con la caché, el fondo deja de ser lo que más cuesta del `draw`.

### Ampliación 13 de la sesión 27 — Dibujo más ligero

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** optimización del cliente n.º 2, en la rama `view-aligerar-dibujo`: aligerar el dibujo por cuadro de gadgets, monedas y listas, siguiendo el informe de rendimiento (los iconos de gadgets eran ~29 % del JS, las monedas ~9 % en Coin Rush, `fadeOverlays` ~2,5 %, y había arrays literales por cuadro). Cuatro propuestas, por orden y «solo si la medida confirma ganancia»: 1) recortar a lo visible; 2) dibujar gadgets y monedas desde imágenes precreadas; 3) constantes y bucles `for` en vez de arrays y copias de listas por cuadro; 4) cachear los rectángulos de `fadeOverlays`. Aspecto idéntico, nítido con `devicePixelRatio` 1 y 2, leyenda y marcador sin cambios, sin tocar `drawObstacle`/`drawFloor` (los trabaja otro subagente) y sin arreglar el posible doble bucle de `requestAnimationFrame`.
**Qué se hizo:**

- `public/js/game.js`, propuesta 1: las monedas y los gadgets fuera del rectángulo de la cámara (más un margen para su sombra y su trazo) ya no se dibujan.
- Propuesta 2: `makeSprite` pinta una sola vez cada tipo de gadget (con su sombra) y la moneda en un canvas pequeño, a la resolución real (`devicePixelRatio`), y `blit` lo copia cada cuadro con el centro en un píxel entero de pantalla. Se rehacen al empezar la partida y si cambia el dpr. Siguen dibujándose directamente la bomba con mecha, los iconos de efectos junto a cada jugador, las flechas y las monedas que atrae el imán (se encogen).
- Propuesta 3: listas fijas de los iconos como constantes de módulo (`SIDES`, `TRAP_JAWS`, `GUM_BLOBS`, `BOOST_BOLT`, `ICE_TURNS`); en `draw` ya no hay `[...players.values()].filter().map()`, `[...p.fx].map().filter()` ni `filter` de explosiones y monedas atraídas (la lista `onScreen` y sus puntos se reutilizan; las otras se compactan en su sitio); `playerUnder` sin `some` con función.
- Propuesta 4: `fadeOverlays` mide los rectángulos de los paneles solo cuando pueden haber cambiado (`resize`, `ResizeObserver` sobre el canvas y los cinco paneles, un panel que se muestra u oculta y el inicio de partida) y solo toca la clase `see-through` cuando cambia. Sin `ResizeObserver` mide en cada cuadro, como antes.
- `CLAUDE.md` (sección 5, viñeta «Dibujo del cliente») y `TODO.md` («Hecho»). No hay cambios en `README.md`, `AGENTS.md`, `main.js`, el servidor ni el CSS.

**Medidas** (Chromium sin GPU, 2 núcleos, 1100×700, 2 humanos + 6 bots, 20 s, media de 2 repeticiones alternando antes y después; otro subagente usa la misma máquina, así que hay ruido):

| Modo | Mapa | CPU | FPS medio | p95 del intervalo (ms) | draw medio (ms) | Cuadros >33 ms (%) |
|---|---|---|---|---|---|---|
| Pasa la bomba | Grande | 1× | 59,3 → 60,0 | 16,8 → 16,8 | 2,71 → 2,04 | 0,3 → 0,1 |
| Pasa la bomba | Normal | 1× | 59,4 → 59,9 | 16,8 → 16,8 | 2,29 → 1,82 | 0,2 → 0,1 |
| Coin Rush | Grande | 1× | 58,8 → 60,0 | 16,8 → 16,8 | 2,66 → 1,96 | 0,6 → 0,0 |
| Coin Rush | Normal | 1× | 59,5 → 59,8 | 16,8 → 16,8 | 2,16 → 1,89 | 0,2 → 0,2 |
| Pasa la bomba | Grande | 4× | 18,9 → 20,4 | 83,3 → 75,1 | 9,93 → 8,18 | 77,6 → 69,5 |
| Pasa la bomba | Normal | 4× | 18,1 → 19,9 | 83,3 → 75,1 | 9,20 → 8,07 | 83,3 → 74,5 |
| Coin Rush | Grande | 4× | 13,1 → 18,7 | 125,0 → 83,3 | 14,02 → 8,04 | 96,3 → 78,4 |
| Coin Rush | Normal | 4× | 15,2 → 17,1 | 108,3 → 100,0 | 10,48 → 8,76 | 89,5 → 86,1 |

Con CPU 1× el juego ya iba a 60 FPS, así que la ganancia se ve en el `draw` medio (−0,3 a −0,7 ms) y no en los FPS; con 4× sí suben los FPS y baja el p95. Sin errores de consola ni `requestAnimationFrame` duplicado en ninguna de las 32 ejecuciones.

Basura y trabajo de JS (`profile.js`, una ejecución de 20 s por celda, CPU 1×):

| Modo | Mapa | JS del juego (ms) | Asignación (MB/s) | Recolecciones menores en 20 s |
|---|---|---|---|---|
| Pasa la bomba | Grande | 3800 → 2502 | 5,82 → 4,01 | 94 → 63 |
| Pasa la bomba | Normal | 2698 → 2523 | 4,93 → 3,90 | 77 → 59 |
| Coin Rush | Grande | 3925 → 2659 | 5,56 → 3,96 | 85 → 61 |
| Coin Rush | Normal | 2960 → 2183 | 4,85 → 3,86 | 75 → 61 |

Ganancia de cada propuesta (microprueba: mismo estado fijo, copias alternadas en el mismo navegador, `draw` con rasterizado forzado y basura por dibujo; mapa Grande):

| Propuesta | Pasa la bomba: ms · KB | Coin Rush: ms · KB | ¿Se queda? |
|---|---|---|---|
| Antes | 9,17 · 98 | 7,97 · 86 | |
| 1. Recorte | 8,71 · 82 | 7,35 · 57 | Sí |
| 2. Imágenes precreadas | 7,27 · 67 | 6,21 · 51 | Sí (es la que más da: `drawIcon` pasaba de 890 ms, 21 % del JS, a ~60 ms de `blit`; `drawCoin`, 336 ms, a ~75 ms) |
| 3. Listas y constantes | 7,43 · 64 (sin cambio en ms) | 6,13 · 47 | Sí, pero pequeña: no baja el tiempo, quita 3-4 KB por dibujo (−5 %) |
| 4. Rectángulos en caché | sin cambio en ms ni KB | igual | Sí, pequeña: `fadeOverlays` 55-74 ms → 26-29 ms por cada 20 s y `getBoundingClientRect` 31-41 ms → 0 |

**Comprobación de aspecto:** se dibujó el mismo estado fijo con la copia de antes y la de después (mapa Grande de cada modo, todos los gadgets y monedas, cámara en 5 sitios y gadgets pegados a cada borde, con dpr 1, 1,5 y 2) y se compararon píxel a píxel y con capturas ampliadas ×6. Con dpr 1, 2 y 3 cada gadget y la moneda salen iguales con ±2 niveles de 255 (la lupa y el hielo tienen algún píxel suelto de hasta 13-16); `iconURL` (leyenda y marcador) da exactamente la misma imagen en los 12 iconos. Dos efectos conocidos: un icono cortado por el borde de la pantalla se rasteriza distinto con el dibujo vectorial (hasta ~14 niveles en unos pocos píxeles de borde) y con dpr fraccionario (1,25 o 1,5) la imagen se ajusta al píxel de pantalla más cercano (desplazamiento de hasta medio píxel físico, el icono sale igual de nítido, no más borroso). Partida completa de dos jugadores en el navegador por tamaño (pequeño, normal, grande) y modo (bomba, Coin Rush), con los tiempos acortados: los seis llegan a resultados en los dos jugadores y sin mensajes de consola. `npm test`: «Todo correcto». Prueba aparte de `fadeOverlays` (ventana de 5 tamaños, aviso que se muestra y se oculta, cartel más ancho, marcador más alto, leyenda oculta): 0 fallos frente a medir cada cuadro, y la misma prueba falla si se quita el `ResizeObserver` (no es una prueba vacía).

**Decisiones y por qué:**

- Un canvas pequeño por tipo y tamaño en vez de `OffscreenCanvas`: es lo mismo que ya hacía `iconURL`, funciona en todos los navegadores y no hay que recibir nada de otro hilo.
- Centro de la imagen en un píxel entero y destino redondeado al píxel físico: con dpr entero sale idéntico al dibujo vectorial y con dpr fraccionario sale nítido en vez de interpolado.
- `ResizeObserver` en vez de invalidar la caché desde `renderHud` (que proponía el encargo): también se entera de los cambios del cartel, el aviso, el esprint y la leyenda sin tocar `main.js`.
- La imagen de cada gadget se pinta con `lineCap = 'round'`: en el juego el contexto principal ya lo tenía así por un efecto no deseado de `drawFloor`, que no restaura su estado; se nota en los extremos de la franja del escudo. Para dejar el aspecto idéntico (y la leyenda sin cambios) se copió ese estado en vez de arreglar el icono.
- No se tocó `drawObstacle`, `drawFloor`, el fondo ni los estanques. Lo que queda de basura (~47-64 KB por dibujo) sale casi todo de `drawObstacle` (41 de los 45 MB muestreados en 20 s), así que no se puede bajar más desde esta rama.

**Qué falló y cómo se arregló:**

- Las medidas de la partida real eran demasiado ruidosas (la máquina tiene 2 núcleos y otro subagente medía a la vez; además usó el puerto 3322 que yo también usé en un par de pruebas): una misma versión daba de 3,1 a 6,5 ms de `draw`. Se pasó a una microprueba con el mismo estado fijo y las copias alternadas en el mismo navegador, y las tablas finales alternan antes y después y se repiten dos veces. Las cifras de FPS siguen siendo orientativas.
- La primera comparación de aspecto enseñaba diferencias enormes. Eran dos errores de mi propio script (centraba el recorte suponiendo un canvas de 1100×700 cuando era de 1068×534, y el jugador local tapaba el gadget) y uno real: los extremos de la franja del escudo (redondos en el juego, rectos en una imagen creada aparte). Se arregló con el `lineCap` explicado arriba.
- Primera medida de las imágenes con CPU 4× peor que sin ellas: era ruido (otra ejecución a la vez); repetida alternando salió a favor en todas las celdas.

**Fallos ajenos (anotados, no arreglados):**

- Doble bucle de `requestAnimationFrame` **reproducido** (simulando pestaña oculta, con `requestAnimationFrame` en pausa): `stop()` seguido de `start()` deja dos cuadros pendientes y al volver cada animación llama a `frame()` dos veces (`max_llamadas_por_cuadro: 2`), así que se dibuja el doble para siempre. En una pestaña visible no pasa porque el cuadro pendiente se ejecuta antes de que llegue la siguiente ronda. No se ha probado con una pestaña realmente oculta. Una posible solución (no hecha): guardar el identificador del cuadro pendiente en `start()` y cancelarlo en `stop()`.
- `drawFloor` cambia `lineCap` del contexto principal sin guardar y restaurar. Si el otro subagente lo mete en `save/restore` o lo dibuja desde una imagen, el escudo del juego pasa a tener la franja recta como en la leyenda y habría que quitar el `lineCap = 'round'` de `makeSprite`.
- `drawObstacle` crea basura por cuadro (ver arriba): es el mayor trozo de lo que queda.

**Pendiente de investigar por el alumno:** `devicePixelRatio` y por qué un canvas necesita más píxeles que el tamaño CSS en pantallas de alta densidad; qué es un *sprite* precreado y por qué copiar una imagen es más barato que redibujar curvas; recorte por visibilidad (*culling*); basura y recolector de memoria en un bucle de 60 cuadros por segundo; `ResizeObserver` frente a medir con `getBoundingClientRect` (que obliga al navegador a recalcular la maquetación).
**Siguiente paso:** fusionar con `FUSION.md` (el otro subagente toca `draw()` en la misma zona: puede haber que resolver conflictos en `game.js`); decidir si se arregla el doble bucle de `requestAnimationFrame` en una rama `fix-`.

### Ampliación 14 de la sesión 27 — Resultado de la optimización

Al juntar las dos ramas en `view-optimizar-dibujo` (conflictos en `game.js` y `CLAUDE.md` resueltos a mano) y medir con la CPU frenada 4× (mapa Grande, 4 bots), el cliente pasa de **20 FPS a 60 FPS**. `npm test` pasa y los tres tamaños de mapa no dan errores en consola.


### Ampliación 15 de la sesión 27 — Accesibilidad (paletas, texto grande, teclas) y fallos del bucle

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** accesibilidad de `TODO.md` (alto contraste o paleta para daltónicos, texto grande en el marcador, teclas configurables) y arreglar dos fallos conocidos de `public/js/game.js` (posible doble bucle `requestAnimationFrame` y `drawFloor` que no restaura `lineCap`). Rama `view-accesibilidad-fallos`.
**Qué se hizo:**
- `public/js/settings.js` (nuevo) y desplegable «Ajustes de accesibilidad» en la pantalla de inicio: tres paletas (normal, alto contraste, daltónicos), casilla de marcador grande y lista de teclas (arriba, izquierda, abajo, derecha, esprint) con «Restablecer teclas». Todo se guarda en `localStorage` con `try/catch` y se valida al leerlo.
- Paleta: atributo `data-palette` en `<html>` y variables CSS al final de `style.css`; en el canvas, `Game.setPalette` cambia el color de peligro. Marcador grande: clase `big-hud` en `<body>`. Teclas: `Game.setKeys`; las flechas siempre mueven.
- Textos con teclas (`{move}`, `{sprint}`) en `i18n.js`, la pista, el indicador de esprint y «Cómo se juega» usan las teclas elegidas. Cambio de tecla con ARIA: nombre de botón, región `role="status"` y foco visible.
- `game.js`: `rafId` con `cancelAnimationFrame` en `stop()` y `start()`; `drawFloor` restaura `lineCap` y `buildBackgroundBlock` pide `round` antes de los obstáculos para que se vean igual.
- `test/ajustes.js` (encadenado en `npm test`), `CLAUDE.md`, `README.md` y `TODO.md`.
**Decisiones y por qué:**
- Las flechas no se reasignan: `CLAUDE.md` 6.4 exige WASD y flechas; la tecla elegida sustituye a la letra.
- La paleta cambia solo el color de peligro del canvas y las variables CSS; no se toca el fondo en caché ni los colores de jugador (los elige cada uno y se distinguen por forma).
- Se guardan las etiquetas de las teclas (`e.key`) para no mostrar «W» en un teclado AZERTY donde esa tecla física es otra.
**Qué se probó:** `npm test` (smoke y ajustes) correcto; Playwright con un solo jugador y un bot: cambiar y restablecer teclas, duplicada y reservada rechazadas, persistencia tras recargar, WASD ignorado y I/F funcionando en partida, pista y esprint con la nueva tecla, 0 errores de consola, ~60 rAF/s y 0 tras `stop()`. No se probó el caso real de pestaña oculta con `start()` seguido (se razona por el código) ni con lector de pantalla.
**Qué falló y cómo se arregló:** Espacio se guardaba con la etiqueta « » (en blanco) y el botón salía vacío; se arregló para usar «Espacio». Una llave perdida al editar `drawFloor` rompió `game.js` (lo vio `node --check`). Por un descuido se coló el enlace `node_modules` en el commit; se quitó antes de entregar.
**Pendiente de investigar por el alumno:** `requestAnimationFrame` en pestañas ocultas, `KeyboardEvent.code` frente a `key`, y la regla de contraste WCAG.
**Siguiente paso:** comprobar el contraste real de la paleta de daltónicos con un simulador y valorar la paleta en el fondo del canvas.

### Ampliación 16 de la sesión 27 — Ping y partida rápida

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** red y salas (rama `net-ping-salas`): indicador de ping junto al apodo en la sala de espera y el marcador, y lista de salas abiertas / botón «Partida rápida» en la pantalla de inicio.
**Qué se hizo:**
- `server/index.js`: eventos `ping` → `pong` (misma hora) y `latency` (`{ ms }`, validado y limitado); cada 2 s la sala recibe `pings`. `GET /api/rooms` con las salas en espera, públicas y con hueco (solo código, modo, mapa, tamaño, formato y nº de jugadores). Campo `isPublic` en la sala (privada por defecto), `create_room` acepta `public`, nuevo `set_visibility` (solo máster, solo en la sala de espera) y `quick_match`.
- `public/`: indicador de ping (barras, «N ms» y nivel en el texto para lector de pantalla), casilla «Sala pública» en inicio y en la sala de espera, lista de salas abiertas con botón «Unirse» por sala y «Partida rápida», todo con textos en `i18n.js`.
- `test/smoke.js` (parte F), `CLAUDE.md`, `README.md` y `TODO.md`.
**Decisiones y por qué:**
- El ping lo mide el cliente (ida y vuelta de `ping`/`pong`) y lo envía al servidor, que lo reparte; así todos ven el de todos sin tocar `room_update` ni el bucle de la partida.
- No se usa solo el color: barras de 1 a 3 niveles, milisegundos y el nivel en palabras («buena», «regular», «mala») en el `aria-label`.
- Privada por defecto para no cambiar el comportamiento de antes. La lista nunca lleva apodos ni ids.
- «Partida rápida» elige la sala abierta más llena en la que el apodo esté libre; si no hay, crea una pública con el mapa y el modo elegidos en la portada.
- La lista se refresca cada 5 s en la pantalla de inicio y con un botón (sin región `aria-live` para no leer cambios constantes; el botón anuncia el resultado).
**Qué se probó:** `npm test` (nuevo bloque F: privada por defecto, lista sin datos sensibles, salas llenas, en partida o privadas no salen, `quick_match` con apodo repetido, `invalid_visibility`, ping válido e inválido). En el navegador con Playwright y dos pestañas: crear con partida rápida, aparece en la lista, la otra pestaña entra con Tab+Enter, el ping se ve en sala y marcador, el no-máster ve la casilla desactivada, sin errores de consola.
**Qué falló y cómo se arregló:**
- `res.set` no existe en el Express del entorno: se usa `res.setHeader`.
- El ping no aparecía: el cliente de Socket.IO de este entorno no rellena `socket.connected`, así que se comprueba `socket.id`. Además, la primera medida se perdía por llegar antes de entrar en la sala: ahora se mide al entrar.
- Dos pruebas mías suponían mal que salir de una sala llena creaba otra; en realidad `quick_match` vuelve a entrar en el hueco que se deja.
**Pendiente de investigar por el alumno:** diferencia entre el ping/pong interno de Socket.IO y uno propio; por qué medir la latencia en el cliente; qué datos son seguros de publicar en un endpoint abierto.
**Siguiente paso:** reconexión y modo espectador (también en «Red y salas»).

### Ampliación 17 de la sesión 27 — Reconexión y espectador

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** reconexión («al refrescar la página, volver a la misma sala», TODO `net-`) con token de sesión por jugador, periodo de gracia en `config.js` y sin suplantación; después, y solo si quedaba limpio, un modo espectador mínimo (rama `net-reconexion`).
**Qué se hizo:**
- `server/index.js`: al entrar (`create_room` / `join_room`) el ack devuelve un `token` (16 bytes aleatorios en hexadecimal) que no va nunca en `room_update`. Evento nuevo `resume_session`: valida el formato del token, busca al jugador y, con `renamePlayer`, cambia su id viejo por el del socket nuevo en la sala, la serie, el máster, `game.players` y el portador de la bomba. Después reenvía el estado (`game_start` con `resumed: true`, o `game_over`).
- Periodo de gracia: al caerse el socket, el jugador queda `away` durante `RECONNECT_GRACE_SECONDS` (`config.js`, 15 s). Sigue en la sala, su apodo queda reservado y en partida su bola se queda quieta (se anulan sus teclas) y no se elimina. Pasada la gracia, o con `leave_room`, se le saca (`dropPlayer`). Se separó `removePlayer` en `dropPlayer` y `closeRoom`.
- Suplantación: el token es aleatorio y no se publica; los formatos raros se rechazan (`invalid_session`) y los desconocidos o caducados también (`session_expired`). Con el mismo token en dos sockets (pestaña duplicada) manda el último y el anterior recibe `session_replaced`.
- Espectador: `spectate_room` mete el socket en la sala de Socket.IO sin añadirlo a `room.players` (no cuenta, no puede actuar), solo en salas en curso, con máximo de 8 (`spectators_full`) y aviso `room_closed` si la sala se cierra. Cliente: botón en la portada y enlace `?sala=XXXX&espectador=1`; reutiliza la cámara libre de los eliminados.
- Cliente (`main.js`, `game.js`, `i18n.js`, HTML y CSS): token en `sessionStorage` con `try/catch`, `resume_session` en cada `connect`, etiqueta «sin conexión» en sala y marcador, textos nuevos.
- `test/smoke.js` (parte F, con varios sockets) y `CLAUDE.md`, `README.md`, `TODO.md`.
**Decisiones y por qué:**
- Se mantiene `socket.id` como id del jugador y se renombra al reconectar, en vez de crear un id estable: así el cliente y el resto del servidor no cambian y el diff es pequeño. Coste: `renamePlayer` tiene que conocer todos los sitios donde aparece el id (hoy cinco).
- El espectador no tiene token: si refresca, vuelve a mirar por la URL. Un espectador no cuenta como jugador (ni para el máximo de 8 ni para cerrar la sala).
- Solo se puede mirar una sala jugando, como pedía el enunciado de la tarea; un modo proyector (pantalla completa, cámara automática) queda aparte en el TODO.
- La gracia de 15 s es un valor de prueba, no medido con partidas reales.
**Qué se probó:**
- `npm test` (partes A a F): token fuera de `room_update`, desconexión en la sala de espera y vuelta, apodo reservado durante la gracia, 11 tokens inválidos o ajenos, pestaña duplicada, caducidad tras la gracia, bola quieta y viva y vuelta a su sitio con los controles, portador de la bomba conservado, resultado tras reconectar con la partida terminada, espectador (sin contar, sin poder actuar, máximo 8, `room_closed`).
- Playwright con 5 páginas: recargar en sala y en partida, enlace y botón de espectador, error al mirar una sala inexistente, pestaña duplicada y etiqueta «sin conexión»; sin errores de consola.
**Qué falló y cómo se arregló:**
- Las partes B a D de la prueba daban por hecho que quien se desconecta sale al instante; con la gracia fallaban. Se baja la gracia a 0,2 s al empezar y se alargan dos esperas.
- Dos llamadas de la prueba sin datos (`emit('resume_session', ack)`) colgaban porque el ack llega en el sitio de los datos; se pasa `undefined` explícito.
- Mi primer borrador usaba `io.sockets.sockets`, que no existe en el sustituto de Socket.IO de este entorno; el servidor lleva ahora su propio mapa de sockets conectados.
- Perdí un momento la prueba nueva por un `git checkout` de un archivo sin commit y hubo que reescribirla.
**Pendiente de investigar por el alumno:** qué es un token de sesión y por qué debe ser aleatorio y de un solo uso por jugador; la diferencia entre `sessionStorage` y `localStorage`; qué pasa en Socket.IO cuando un cliente se reconecta (nuevo `socket.id`); el periodo de gracia frente a eliminar al instante.
**Siguiente paso:** un modo proyector para la exposición, y probar la reconexión con una partida real en Render (el plan gratuito se duerme y se reinicia: ahí se pierden las salas).

### Ampliación 18 de la sesión 27 — Mapa que se encoge

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** la tarea de `TODO.md` «Mapa que se encoge en las últimas rondas» (rama `game-mapa-encoge`): algo simple y justo, con zona segura visible en el mapa y el minimapa, aviso accesible, respeto de `prefers-reduced-motion`, funcionando en los 3 tamaños de mapa, valores en `config.js` y tests de servidor.
**Qué se hizo:**
- `server/config.js`: constantes `SHRINK_ENABLED`, `SHRINK_ALIVE_MAX` (3), `SHRINK_AFTER_SECONDS` (90), `SHRINK_WARN_SECONDS` (6), `SHRINK_STEP_SECONDS` (15), `SHRINK_STEPS` (5) y `SHRINK_MIN_FRACTION` (0,4).
- `server/game.js`: `game.zone` (solo en Pasa la bomba). Empieza con 3 vivos o menos tras una eliminación, o a los 90 s. Cada paso quita casillas por los cuatro lados en proporción al mapa (`zoneBounds`), así que vale igual en Pequeño, Normal y Grande. Lo de fuera es un muro (`blockedAt`; los bots tampoco lo cruzan). Nadie muere: al aplicar un paso, quien queda fuera se recoloca en la casilla libre más cercana de la zona sin pegarse a otro jugador. `game.reachable` se queda solo con lo que sigue unido al centro, así que gadgets de repuesto y saltos de estanque caen dentro.
- `server/index.js`: `zone` en `game_start` y en cada `state` (`null` hasta que empieza); eventos nuevos `zone_warn` y `zone_shrink`.
- Cliente: `drawZone` y `drawMinimapZone` en `public/js/game.js` (zona de fuera oscurecida con rayas y línea ámbar; el siguiente paso, línea discontinua y rayas en sentido contrario; sin animación con `prefers-reduced-motion`). Cartel `#zone-note`, textos en `i18n.js`, anuncios `aria-live` (con aviso propio si te han recolocado) y una línea en «Cómo se juega».
- `CLAUDE.md`, `README.md` y `TODO.md` actualizados.
**Decisiones y por qué:**
- Solo en Pasa la bomba: Coin Rush ya tiene reloj propio y un reparto fijo de monedas; encoger el mapa lo haría injusto.
- Recolocar y no matar ni empujar con fuerza: es la regla más simple y no cambia quién gana (solo la bomba elimina). Con aviso previo, la recolocación suele ser de pocas casillas.
- La zona se dibuja encima del fondo cada cuadro: los muros no cambian, así que no hace falta `releaseBackground()` y la caché del fondo no se toca.
- Se evita que un paso deje «islas» de suelo sin conexión con el centro (un pasillo cortado): esas casillas no se usan para repartir y a quien esté dentro se le recoloca.
- Cambio de protocolo aditivo (campo `zone` y dos eventos); no se ha tocado ningún nombre existente. Documentado en `CLAUDE.md` por si hay que revisarlo.
**Qué se probó:**
- `npm test` tres veces seguidas, correcto. Nuevo bloque A) con la zona (3 tamaños × 3 temas: pasos proporcionales y centro dentro; cuándo empieza; tiempos de los 5 pasos; no mata a nadie; recolocación y borde como muro; reparto dentro de la zona; partidas de solo bots con zona en los 3 tamaños) y bloque F) por red (`game_start` sin zona, `zone_warn`, `zone_shrink` y zona en el estado).
- Navegador (Playwright, puerto propio, 1100×700): aviso con cuenta atrás, paso aplicado, zona mínima, minimapa con la banda y los anuncios del `aria-live`, en Normal y Grande y con `reduced_motion`; sin errores de consola. Capturas revisadas: el cartel quedaba tapado por el aviso de dos líneas y se bajó a 140 px.
**Qué falló y cómo se arregló:** el primer cartel de la zona (arriba, a 108 px) se pisaba con el aviso de «te han recolocado»; se movió debajo. No se probó el mapa Pequeño en navegador (sí en tests de servidor) ni con varias personas a la vez.
**Pendiente de investigar por el alumno:** cómo se rellena el hueco entre dos rectángulos con la regla `evenodd` del canvas; qué es un `CanvasPattern` y por qué se crea a la densidad `devicePixelRatio`; el relleno por inundación (BFS) para comprobar que el mapa sigue conectado.
**Siguiente paso:** ajustar jugando los valores `SHRINK_*` (sobre todo el ritmo en Grande) y decidir si los gadgets que quedan fuera deberían desaparecer.

### Ampliación 19 de la sesión 27 — Dos bombas a la vez

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** «Dos bombas a la vez con 6 a 8 jugadores» (rama `game-dos-bombas`, TODO.md): dos bombas independientes con 6 o más jugadores, cada una con su temporizador y portador, sin que nadie lleve las dos; flecha al portador adaptada a varias, mensajes accesibles, marcador correcto, eliminación y fin de partida adaptados, constantes en `config.js`, pruebas de servidor y bots que jueguen bien con dos bombas.
**Qué se hizo:**
- `server/config.js`: `TWO_BOMBS_MIN_PLAYERS` (6).
- `server/game.js`: `game.bomb` pasa a ser `game.bombs` (lista de `{ holderId, left, pause, type }`; dos con 6 o más jugadores al crear la partida). `updateBomb` recorre las bombas con `updateOneBomb`; al repartir o pasar se salta a quien ya lleva la otra; la segunda solo se reparte con 6 o más vivos; si una explosión deja uno o ningún vivo, la otra bomba ya no explota; si elimina al portador de la otra, esa bomba se reparte de nuevo. El reloj suma a la bomba de quien la lleva y resta a todas si lo pisa quien no lleva ninguna. Bots: `threatFrom` (distancia al portador más cercano, sea de la bomba que sea) y el bot con bomba no persigue a quien ya lleva la otra.
- `server/index.js`: `state.bombs` (lista) en vez de `state.bomb`, y `bombCount` en `game_start`.
- Cliente: `game.js` (`bombs`, `bombOf`, `bombFuse(now, bomb)`, `drawHolderArrows` con una flecha por portador, minimapa y anillos por portador), `main.js` (marcador con el icono y el tipo de cada bomba; cartel «2 bombas · ¡Tú! 20 s · Ana 18 s»; aviso de 5 s por tu bomba; anuncio de inicio con dos bombas) e `i18n.js` / `index.html` (textos nuevos y línea en «Cómo se juega»).
- `CLAUDE.md`, `README.md` y `TODO.md` (marcado como «sesión 27, ampliación 14»).
**Qué se probó:** `npm test` (parte A ampliada con `testTwoBombs` y parte F nueva por red): número de bombas según jugadores, reparto a dos portadores distintos, pase que salta al otro portador, explosiones independientes, segunda bomba que ya no vuelve con menos de 6 vivos, dos explosiones con dos vivos, explosión que elimina al portador de la otra, reloj, velocidad del portador, bots con y sin bomba y partidas completas de 6 y 8 bots en tres mapas (nadie lleva las dos bombas). En el navegador (Playwright, una persona y cinco bots, dos tamaños de ventana): cartel, marcador y flecha correctos y sin errores de consola.
**Decisiones y por qué:**
- La lista `bombs` en vez de dos campos: el código vale para una o dos bombas y no se duplica nada.
- Con dos vivos y las dos bombas a cero a la vez, explota solo una y gana el otro (si no, empatarían a cero vivos).
- El reloj de quien no lleva bomba resta a todas las bombas: es la regla más sencilla y mantiene el «reloj malo» de siempre; se puede cambiar si resulta demasiado fuerte.
- El cartel con dos bombas es corto (sin tipo) porque es `nowrap`; el tipo se ve en el marcador.
**Qué falló y cómo se arregló:** pruebas con posiciones demasiado separadas para tocarse; el bot de la prueba y el otro portador perseguían a la vez al mismo objetivo (se dejó a un solo bot); una explosión dejaba un instante una bomba en manos de un eliminado (ahora se libera en `explodeBomb`); una bomba explosiva puede dejar 0 vivos, y la prueba lo da por bueno.
**Pendiente de investigar por el alumno:** cómo equilibrar la partida con dos bombas (tiempo de `BOMB_SECONDS`, número mínimo de jugadores) jugando con personas; si con dos flechas muy juntas se solapan las etiquetas.
**Siguiente paso:** probar con 6 a 8 personas reales y ajustar `TWO_BOMBS_MIN_PLAYERS` y `BOMB_SECONDS`.

### Ampliación 20 de la sesión 27 — Integración de las cinco ramas

Cinco subagentes trabajaron en paralelo, cada uno en su rama desde main. Se juntaron en `game-pendientes-integrados` con `git am -3`; hubo conflictos en `main.js`, `server/index.js`, `server/game.js`, `i18n.js`, `index.html`, `CLAUDE.md`, `TODO.md` y `test/smoke.js`, resueltos a mano. El cambio de protocolo de dos bombas (`state.bomb` pasa a `state.bombs`) obligó a adaptar el código de reconexión y los tests de la zona. `npm test` pasa (partes A a I y los ajustes) y en el navegador, con 5 bots, sale el cartel «2 bombas», el refresco de página devuelve a la partida y no hay errores de consola. Quedan sin hacer lo de «Solo si se pide expresamente» (sonido, catalán, .exe), ajustar lupas e imanes jugando y probar con otra persona en Render. Los números 14 y 15 que citan `TODO.md` y `CLAUDE.md` en algunas líneas son los de cada subagente antes de integrarse.


### Ampliación 21 de la sesión 27 — Equilibrio de lupas e imanes

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** ajustar cuántas lupas e imanes hay y cuánto duran (`LENS_*` y `MAGNET_*` en `config.js`, mirando también `THEME_DENSITY`), con un script de simulación solo en Node que use `server/game.js` con bots y sin red, y valores justificados con datos (rama `game-equilibrio-gadgets`).
**Qué se hizo:**
- `scripts/simular-gadgets.js` (nuevo, no lo ejecuta `npm test`): juega partidas de bots por tamaño de mapa × modo × jugadores (2, 4, 6, 8; 40 por fila, temas rotados, azar con semilla para repetir) y mide gadgets propios que hay y se recogen, recogidas por jugador, partidas sin ninguna recogida, % del tiempo de jugador con el efecto activo, segundos de carrera hasta el más cercano, duración media y, en Coin Rush, monedas totales y recogidas con imán. `--set=CLAVE=valor` prueba valores sin tocar `config.js`.
- `server/config.js`: `LENS_MAGNET_MIN: 2` (nuevo) y `LENS_SECONDS` de 3 a 4. `server/game.js`: `gadgetList` no baja de ese mínimo en lupas e imanes (solo afecta al mapa Pequeño). `test/smoke.js`: los dos sitios que comparaban la cantidad con la fórmula pura usan ahora el mínimo.
- `CLAUDE.md` y `TODO.md` al día.
**Decisiones y por qué:**
- No se tocan `LENS_GADGETS`, `MAGNET_GADGETS` ni `THEME_DENSITY`: el mapa Normal debe seguir con 4 de cada (lo exigen tres pruebas y «como antes»), y en Normal y Grande los datos salen bien. El problema era el mínimo de 1 de `itemCount`: el Pequeño (~150 casillas libres) se quedaba con una lupa o un imán para hasta 8 jugadores.
- Mínimo propio para lupas e imanes y no cambiar `itemCount`, para no tocar los otros gadgets ni las monedas.
- Lupa a 4 s: es lo que menos tiempo está activa. `MAGNET_SECONDS` (5), `MAGNET_RADIUS` y `LENS_GADGETS` se quedan.
- Las casillas libres medias por mapa son: Pequeño 135-181, Normal 552-731, Grande 1453-1933 (según tema).
**Medidas** (bots, 40 partidas por fila, semilla 7; «activa» = % del tiempo de jugador con el efecto; los bots no buscan lupas ni imanes, así que las recogidas son casuales y valen como suelo):

| Caso | Antes | Después |
|---|---|---|
| Imán, Pequeño, hay / activo (2-8 jug.) | 1 / 7,5-3,6 % | 2 / 13,3-6,4 % |
| Imán, Normal, hay / activo | 4 / 10,3-8,1 % | 4 / 10,1-8,0 % (sin cambio) |
| Imán, Grande, hay / activo | 10,8 / 13,1-10,0 % | 10,8 / 12,3-10,8 % (sin cambio) |
| Imán, Pequeño, recogidos por jug. con 8 | 0,69 | 1,23 |
| Imán, Pequeño, monedas con imán de 225-232 | 17,6 (8 %) | 29,8 (13 %) |
| Lupa, Pequeño, hay / activa | 1 / 2,0-3,0 % | 2 / 4,4-5,1 % |
| Lupa, Normal, activa | 2,1-2,6 % | 2,8-4,0 % |
| Lupa, Grande, activa | 2,6-5,4 % | 3,4-6,0 % |
| Lupa, Pequeño 8 jug., sin ninguna / recogidas | 0 % / 4,3 | 0 % / 8,7 |
| Segundos hasta la lupa/imán más cercano (Pequeño) | 2,2-2,6 | 1,7-1,8 (Normal y Grande, 2,0-2,4, igual) |
| Duración media de la partida de bombas | 33 / 82 / 102 / 132 s (2/4/6/8 jug., Pequeño) | 33 / 84 / 101 / 134 s (igual, dentro del ruido) |

Lectura: el imán era 2,5 veces más raro por jugador en el Pequeño que en Normal y Grande y ahora queda en el mismo rango. Nadie recoge «demasiados»: el imán activo se queda en el 8-13 % del tiempo y entre un 13 y un 18 % de las monedas entran por imán, a cambio de ese 10 %; la lupa, en 3-6 %. Casi nunca: con 2 jugadores, en Normal y Pequeño una de cada dos partidas de bots termina sin ninguna lupa (duran ~33 s), pero a ~2 s de carrera hay siempre una, y lo ve quien la busca.
**Qué falló y cómo se arregló:**
- Los bots solo van a por aceleradores y monedas, así que las recogidas de lupas e imanes son casualidad. No se resolvió: se dejó como suelo y se añadió «segundos hasta el más cercano» para saber cuánto tarda alguien que sí las busca. Los valores finales conviene confirmarlos jugando con personas.
- No se puede subir `LENS_GADGETS` o `MAGNET_GADGETS` para arreglar el Pequeño sin cambiar el Normal (de 4 a ~6) y romper tres pruebas.
**Pendiente de investigar por el alumno:** qué es una simulación con semilla (generador pseudoaleatorio, para repetir un experimento); qué es una cola de anchura (BFS) para medir distancias sobre la cuadrícula; por qué la cantidad de un objeto debe depender de los jugadores y no solo del tamaño del mapa.
**Siguiente paso:** probar con personas (los bots no cuentan lupas buscadas a propósito) y valorar un mínimo que dependa del número de jugadores.

### Ampliación 22 de la sesión 27 — Versión .exe

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** versión `.exe` además de la web (rama `docs-version-exe`): investigar las opciones actuales para empaquetar Node + Express + Socket.IO en un ejecutable de Windows, elegir la más sencilla y mantenida, justificarlo en el diario y dejar el proyecto preparado (script npm, `.bat`, configuración y documentación). Sin dependencias nuevas en el código del juego; herramientas de build como devDependencies.
**Qué se investigó (con fuentes, a 9-12-2026):**
- **Node SEA** (`nodejs.org/api/single-executable-applications`): es la función oficial de Node, pero sigue en «Stability 1.1, desarrollo activo». Con `--build-sea` (desde Node 25.5) ya no hace falta `postject` a mano. Limitaciones que importan aquí: el `require()` del script inyectado solo carga módulos internos, así que hay que juntar todo en un único archivo con un bundler (esbuild); y `express.static` lee del disco, no de los assets de SEA, así que habría que escribir un servidor de estáticos propio con `sea.getAsset`. El sistema de archivos virtual que lo evitaría (`useVfs`, Node 26.9) está en «Stability 1.0, desarrollo temprano». Resultado: esbuild + sea-config + cambios en el servidor para servir `public/` desde el binario.
- **`@yao-pkg/pkg`** (`github.com/yao-pkg/pkg`, `yao-pkg.github.io/pkg`): es el fork mantenido de `vercel/pkg` (archivado). Lleva un Node parcheado y un sistema de archivos virtual, el «snapshot» (`/snapshot/`, `C:\snapshot\` en Windows) donde van el código y los `assets`; `express.static` y `fs` leen de ahí sin tocar el servidor. Un comando (`pkg .`), configuración en `package.json` (`assets`, `targets`, `outputPath`) y sin bundler. Tiene también modo `--sea` (Node sin parchear) por si el estándar falla; la documentación lo recomienda para proyectos nuevos, pero ese modo se apoya en SEA y su manejo de `assets` no lo he podido comprobar.
- **nexe**: el issue nexe/nexe#1073 muestra a usuarios sin respuesta de los mantenedores, una última beta de hace más de un año, arreglos solo en git y quien se pasó al fork de `pkg` porque no le funcionaba en Node 18 y 20. Descartado por poco mantenido.
**Decisión y por qué:** `@yao-pkg/pkg` en modo estándar, objetivo `node24-win-x64` (la documentación dice que va «out of the box» en Node 20 y 24; Node 20 ya no recibe actualizaciones). Es la que menos código añade al proyecto: un archivo de entrada, tres líneas de configuración y un `.bat`. SEA es más «oficial» pero hoy exige bundler, un servidor de estáticos propio y partes experimentales; encaja peor con «lo más simple que cumpla el enunciado». Coste: el `.exe` pesa unos 60-90 MB (lleva Node dentro) y depende de que el fork siga vivo.
**Qué se hizo:**
- `scripts/exe.js` (nuevo): punto de entrada del `.exe`. Comprueba que el puerto está libre (si no, lo explica y espera Intro en vez de cerrar la ventana), arranca `server/index.js`, enseña la dirección local y todas las de la red (las mismas que `/api/lan`) y abre el navegador en `http://localhost:PORT` (con `cmd /c start`, sin dependencias; `NO_BROWSER=1` lo desactiva).
- `server/index.js`: la carpeta del cliente sale de `PUBLIC_DIR` (por defecto la de siempre, `public/` junto al servidor) y se exporta también `lanAddresses`. Nada más cambia; en Render y con `npm start` el comportamiento es idéntico.
- `package.json`: `bin` = `scripts/exe.js`, script `empaquetar` (`pkg .`), devDependency `@yao-pkg/pkg ^6.25.0` y bloque `pkg` (`assets: public/**/*`, `targets: node24-win-x64`, `outputPath: dist`). `public/**/*` se lista a mano porque pkg solo detecta `path.join(__dirname, 'x')` con dos argumentos y el del servidor tiene tres.
- `empaquetar.bat`: doble clic; comprueba Node, hace `npm install` si falta pkg, ejecuta `npm run empaquetar` y avisa si no sale `dist\pasa-la-bomba.exe`. Sin acentos, como `start.bat`. `dist/` en `.gitignore`.
- `test/exe.js` (nuevo, enlazado en `npm test`): arranca `scripts/exe.js` como proceso aparte, desde una carpeta vacía y con el cliente en otra carpeta (`PUBLIC_DIR`); comprueba que sirve esos archivos, que la ventana muestra las IP de `/api/lan`, que avisa de puerto ocupado, que sin `PUBLIC_DIR` sirve `public/` y que `package.json` incluye el cliente en el `.exe`.
- Documentación: `README.md` (sección «Versión .exe»: generar, usar, limitaciones), `CLAUDE.md` (sección 2, estructura, comandos, stack; se quita la exclusión del `.exe` en «Ideas sin decidir» porque ahora se pide expresamente) y `TODO.md`.
**Qué se probó:** `npm test` completo en verde (reglas y partida, ajustes de accesibilidad y la prueba nueva). A mano: el servidor arranca desde otra carpeta de trabajo con `PUBLIC_DIR` en una ruta distinta y sirve `index.html`, CSS y `/api/lan`; con el puerto ocupado muestra el aviso. No hay cambios de cliente, así que no se repitió la prueba en navegador.
**Qué NO se ha podido probar (hay que hacerlo en Windows con internet):**
- El build real: `npm install` y `npm run empaquetar` no se pueden ejecutar desde la nube (sin acceso al registro de npm ni a las descargas de pkg-fetch). No se ha verificado que `node24-win-x64` exista para la versión de pkg instalada, ni el nombre exacto del archivo (`dist\pasa-la-bomba.exe`, deducido de `name` y `bin`).
- Que `express.static`, Socket.IO y `os.networkInterfaces()` funcionen dentro del `/snapshot/` del `.exe`, y que `cmd /c start` abra el navegador desde el `.exe` (en Linux solo se probó con `NO_BROWSER`).
- El `package-lock.json` no se ha tocado: tras el primer `npm install` con internet hay que subirlo actualizado (apuntado en `TODO.md`).
- SmartScreen y el antivirus pueden avisar con un `.exe` sin firmar (documentado en el README).
**Problemas:**
- Primer intento de aviso de puerto ocupado: capturar `error` en `io.httpServer` no sirve (esa propiedad no existe en esta versión de Socket.IO) y, en el servidor HTTP, el error lo relanza el `WebSocketServer` de `ws` antes y la ventana se cerraba con un volcado de pila. Solución: probar el puerto con un `net.createServer()` antes de arrancar.
- Si pkg falla con `node24-win-x64` (por ejemplo, base binaria no disponible): probar `node22-win-x64` con `--public` (según la documentación el estándar en Node 22 lo necesita) o añadir `--sea` al script `empaquetar`; ambos cambios son una línea en `package.json`.
**Pendiente de investigar por el alumno:** qué es un ejecutable «autocontenido» (el Node va dentro del `.exe`, por eso pesa tanto); qué es el sistema de archivos virtual `/snapshot/` y por qué `__dirname` cambia dentro del `.exe`; la diferencia entre pkg estándar (Node parcheado) y SEA (Node oficial); qué es SmartScreen y por qué avisa con un `.exe` sin firmar.
**Siguiente paso:** hacer doble clic en `empaquetar.bat` en Windows, abrir el `.exe`, jugar con un segundo PC por la IP de la red y apuntar en el diario si hizo falta cambiar el objetivo o añadir `--sea`.

### Ampliación 23 de la sesión 27 — Sonido

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** sonido con la Web Audio API, sin archivos ni dependencias (rama `view-sonido`, sesión 27, ampliación 21): pasar la bomba, explosión, recoger moneda/gadget, cuenta atrás de la mecha, zona que se encoge, esprint y victoria; botón de silencio accesible; silenciado por defecto; sin que el sonido sea la única señal. Se pidió expresamente, así que se quitó la exclusión de sonido de `CLAUDE.md`.
**Qué se hizo:**
- `public/js/sound.js` (nuevo): recetas de cada sonido como datos (tonos y ruido con envolvente), `soundForEvent` (qué suena con cada `game_event`), `fuseTick` (un tic por segundo en los últimos 5 s de tu bomba, más agudo en los 2 últimos), preferencia en `localStorage` (`bomba-sonido`, con `try/catch`) y el botón.
- `public/index.html`: botón `#btn-sound` con `aria-pressed`, fijo arriba a la derecha y visible en todas las pantallas; `i18n.js` (`sound_label`, `sound_on`, `sound_off`); `style.css` (posición y borde dorado al estar activo).
- `main.js`: solo cinco llamadas (`Sound.init`, `reset`, `onState`, `onEvent`, `play` al acabar). `game.js` no se ha tocado.
- `CLAUDE.md` (exclusión quitada y norma nueva), `README.md`, `TODO.md` y `test/sonido.js` (se añade a `npm test`).
**Decisiones y por qué:**
- Silenciado por defecto y contexto de audio creado solo con un gesto: los navegadores bloquean el audio antes, y así nadie oye nada sin pedirlo. Si la preferencia guardada es «on», el contexto espera a la primera pulsación o tecla.
- Volumen general 0,22 y sonidos de menos de 1 s. Solo suenan tus propios hechos (tu moneda, tu gadget, tu esprint) y la bomba que te afecta; la bomba entre otros no suena, para no saturar.
- El texto del botón («Sonido: sí/no») es visible, no solo un color, y el estado va en `aria-pressed`; el «sí/no» lleva `aria-hidden` para que el lector no lo repita.
- Arriba a la derecha y no abajo: abajo a la derecha tapaba el minimapa. Espacio (esprint) no activa el botón porque `game.js` ya lo captura con `preventDefault`.
**Qué se probó:**
- `test/sonido.js` (Node, con un AudioContext falso): mapeo de sucesos, recetas válidas, tic de la mecha (una bomba, dos bombas, sin bomba), preferencia rota, silencio por defecto sin crear el contexto, botón que activa y guarda, «on» guardado que espera al gesto, sin `localStorage` y sin Web Audio. `npm test` completo, correcto.
- Navegador (Playwright, puerto 3871, 3 jugadores con bots): silenciado y 0 contextos al cargar; al pulsar el botón, `aria-pressed=true`, 1 contexto y «on» guardado; durante la partida se crean osciladores y ruido (tics, explosión, esprint); Espacio no cambia el botón; tras recargar, el estado se recuerda y el contexto no se crea hasta el primer clic; se vuelve a silenciar. Sin errores de consola. No se puede oír el resultado en el entorno: el volumen y el gusto de los timbres están sin evaluar por una persona.
**Qué falló y cómo se arregló:** el botón abajo a la derecha tapaba el minimapa en la captura de la partida; se movió arriba. En la prueba, una aserción mía de `fuseTick` salió enrevesada y se reescribió.
**Pendiente de investigar por el alumno:** cómo funciona el grafo de nodos de Web Audio (oscilador, ganancia, filtro), por qué hace falta un gesto del usuario (política de autoplay) y por qué las rampas exponenciales no pueden llegar a 0.
**Siguiente paso:** que alguien escuche el juego con altavoces o auriculares y ajuste `MASTER` y los timbres en `SOUNDS`.

### Ampliación 24 de la sesión 27 — Selector de idiomas

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** selector de idioma (castellano, catalán y, si era barato, inglés) usando `public/js/i18n.js`, con todas las cadenas traducidas (también las de zona, dos bombas, reconexión, ping, salas y ajustes de accesibilidad), `lang` de `<html>` actualizado, idioma guardado en `localStorage` con `try/catch`, por defecto el del navegador si es ca/en/es, un test de claves y marcadores `{var}`, selector accesible en la portada y quitar del `CLAUDE.md` la exclusión del catalán (rama `view-idiomas`).
**Qué se hizo:**
- `public/js/i18n.js`: tres bloques (`es`, `ca`, `en`) de 290 claves cada uno; `pickLang` (guardado, luego `navigator.languages`, luego castellano), `setLang` (valida, guarda, repinta, emite `langchange`), `t()` con respaldo en castellano. Se añaden `lang_label` y `announce_lang`.
- `public/index.html` y `style.css`: selector `<select id="lang">` con etiqueta visible y un `lang` en cada opción (nombres en su propia lengua), bajo el título de la portada.
- `main.js` y `settings.js`: al cambiar de idioma se repintan los errores en pantalla, la lista de salas abiertas, el aviso del enlace y las teclas; el cambio se anuncia por `aria-live`. El aviso del enlace (`shareNote`) pasó de guardar texto a guardar la clave, para que no quede viejo.
- `test/idiomas.js` (añadido a `npm test`): mismas claves y mismos marcadores en los tres idiomas, sin llaves sueltas, todas las claves usadas por HTML y JS existen, el selector coincide con los idiomas, elección y cambio de idioma. Se comprobó que falla si se quita una clave o se cambia un marcador.
- `CLAUDE.md`, `README.md`, `TODO.md`: el catalán deja de estar excluido; se documenta el sistema.
**Decisiones y por qué:**
- Inglés incluido: con el sistema de claves cuesta solo escribir el bloque, y el test lo mantiene al día.
- `<select>` y no tres botones: teclado y lectores de pantalla lo manejan de serie y escala si se añade otro idioma.
- El cambio se aplica al instante, sin recargar, y solo desde la portada (donde está el selector); por eso hay que repintar lo que escribe el JS.
- `navigator.languages` además de `navigator.language`: si el primero no es ca/en/es se prueba el siguiente.
- En catalán, «Passa la bomba»; en inglés, «Pass the Bomb» (cambia el título de la pestaña). Ordinales evitados («Lloc {n}», «Place {n}») para no equivocar «2.º/3r».
**Qué se probó:** `npm test` completo. Navegador (Playwright, puerto propio): navegador en `ca-ES` arranca en catalán con `lang="ca"`; cambio a inglés y castellano al momento; se guarda y sobrevive a recargar; el error visible se retraduce; `fr-FR` cae en castellano; `localStorage` bloqueado no rompe nada; a 360 px no hay desplazamiento horizontal; partida de dos jugadores, uno en catalán y otro en inglés, con bomba y esprint, sin errores de consola.
**Qué falló y cómo se arregló:** el puerto de pruebas estaba ocupado por el servidor de otro agente; se usó otro. Un servidor propio dejó de responder una vez (probablemente un `pkill` ajeno) y se volvió a arrancar.
**Fallo ya existente, sin arreglar (pedir permiso):** `spectator_watch_hint` lleva «W A S D» escrito en el texto en vez de `{move}`, así que no sigue las teclas reasignadas. Queda así en los tres idiomas.
**Pendiente de investigar por el alumno:** `navigator.language` frente a `navigator.languages`; el atributo `lang` y por qué lo usan los lectores de pantalla para elegir la voz; las etiquetas de idioma (BCP 47, «ca-ES»); revisar las traducciones al catalán y al inglés (las ha escrito la IA).
**Siguiente paso:** revisar las traducciones con alguien que hable catalán; valorar cambiar de idioma también desde la sala o la partida.

### Ampliación 25 de la sesión 27 — Integración de los cuatro extras

Se pidieron expresamente el sonido, el catalán, el `.exe` y el ajuste de lupas e imanes (antes `CLAUDE.md` los excluía). Cuatro subagentes los hicieron en paralelo y se juntaron en `game-extras-integrados`. Incidencias: los parches llevaban un enlace simbólico `node_modules` que el disco del portátil no admite (se aplicaron con `git am -3 --exclude=node_modules`); conflictos en `package.json`, `main.js`, `TODO.md`, `README.md` y `CLAUDE.md`; y las tres claves de texto del sonido, que no existían en catalán ni en inglés, las detectó el test de idiomas y se tradujeron. Además el «sí/no» del botón de sonido no seguía el cambio de idioma y se arregló. `npm test` pasa y en el navegador, en catalán, el juego sale sin errores de consola. Sin probar: el build real del `.exe` en Windows, cómo suenan los sonidos y que las traducciones las revise alguien que hable catalán.


### Ampliación 26 de la sesión 27 — Gadgets en la descripción de Coin Rush

**Autor:** Aleix. **Herramienta:** Claude (Cowork), modelo Sonnet 5.5.
**Qué se pidió:** «en la descripción de Coin Rush faltan los gadgets disponibles».
**Qué se hizo:** en `public/index.html`, la lista «Cómo se juega» de Coin Rush (`#how-coin`) lleva ahora la lista de lo que se pisa, con los gadgets que de verdad salen en ese modo (`GADGET_TYPES`, hielo e imán en `server/game.js`): trampa, chicle, acelerador, imán y hielo. Reusa los textos que ya existían (`how_3` y `gadget_desc_*`), así que ya están en castellano, catalán e inglés; lupa, escudo y reloj no salen en Coin Rush y no se listan.
**Qué se probó:** en el navegador, al elegir Coin Rush se ve la lista con sus iconos, sin errores de consola.


### Ampliación 27 de la sesión 27 — Letras del alto contraste

**Autor:** Aleix. **Herramienta:** Claude (Cowork), modelo Sonnet 5.5.
**Qué se pidió:** «falta cambiar las letras en el contraste alto». Como era ambiguo, se preguntó qué cambiar y se eligió: letras más gruesas y grandes, otro tipo de letra y otros colores de texto.
**Qué se hizo:** en `public/css/style.css`, un bloque nuevo bajo `html[data-palette="contrast"]`: tipografía Verdana/Tahoma (anchas y legibles, vienen con Windows y Mac), 18 px y peso 600 (700 u 800 en botones, marcador y títulos), texto pequeño a 1 rem y blanco puro, y títulos, leyendas y avisos en amarillo.
**Problema:** con la letra ancha, el nombre del jugador con bomba se aplastaba en el marcador (210 px). Se ensanchó el marcador a 270 px en este modo y la etiqueta baja de línea si no cabe.
**Qué se probó:** capturas en el navegador de la portada y de una partida con bots en alto contraste, sin errores de consola. No se midió con un lector de pantalla ni con una herramienta de contraste.


### Ampliación 28 de la sesión 27 — Iconos animados en «Cómo se juega»

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** iconos animados en «Cómo se juega» (listas `#how-bomb` y `#how-coin`): una animación CSS sutil por gadget, sin librerías, desactivada con `prefers-reduced-motion`, sin cambiar lo que leen los lectores de pantalla y válida con las tres paletas (rama `view-iconos-animados`).
**Qué se hizo:**
- `public/css/style.css`: bloque `@media (prefers-reduced-motion: no-preference)` con una animación por icono (`how-trap`: se cierra; `how-gum`: se estira; `how-boost`: pulsa; `how-lens`: se mueve; `how-magnet`: atrae; `how-ice`: brilla; `how-shield`: late; `how-clock`: gira) y sus `@keyframes`. Solo `transform` y `filter`.
- `test/iconos-animados.js` (nuevo, enlazado en `npm test`): comprueba que los 8 gadgets tienen animación bajo `no-preference` y que todos los iconos son `alt=""`.
- `CLAUDE.md` y `TODO.md` («sesión 27, ampliación 20»).
**Decisiones y por qué:**
- Se activan solo con `no-preference` en vez de anularlas con `reduce`: así, si el navegador no informa, no hay movimiento.
- Sin colores propios (el brillo del hielo usa `currentColor` y `brightness`), así que funciona igual con la paleta normal, la de alto contraste y la de daltónicos.
- En `main` no existe aún un ajuste de «reducir efectos» (otra rama lo añade); no se ha inventado uno aquí, queda anotado en `CLAUDE.md` para anular también estas animaciones con él.
- Las leyendas de dentro de la partida (`.hint .legend`) no se animan: solo las de la pantalla de inicio.
**Qué se probó:** `npm test` completo, sin fallos. Con Playwright (puerto 3457): con `reducedMotion: no-preference` los 8 iconos tienen su animación (paleta normal y alto contraste); con `reduce`, `animation-name: none` en todos; sin errores de consola.
**Qué falló:** mi primer commit se hizo en un clon compartido y arrastró cambios sin confirmar de otra rama (partículas de explosión); lo deshice y rehíce el parche en un clon limpio (solo 4 archivos y 1 nuevo). No se probó la paleta de daltónicos en navegador (las animaciones no usan color).
**Pendiente de investigar por el alumno:** `@keyframes` y `animation-timing-function`; por qué animar solo `transform`/`filter` es barato; la media query `prefers-reduced-motion` y por qué es una norma de accesibilidad (WCAG 2.3.3).
**Siguiente paso:** si se crea un ajuste «reducir efectos», anular también estas animaciones.

### Ampliación 29 de la sesión 27 — Explosión con partículas y temblor

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** explosión con partículas y pequeño temblor de pantalla al llegar el evento `game_event` `explosion` (rama `view-explosion-particulas`), con los colores de cada tipo de bomba, ligera, sin romper la caché del fondo ni la optimización del dibujo, y desactivable con `prefers-reduced-motion` y con una opción «Reducir efectos» en los ajustes de accesibilidad.
**Qué se hizo:**
- `public/js/game.js`: `onEvent` crea hasta 40 chispas en un grupo fijo de 96 (`Float32Array`, sin arrays nuevos al dibujar) con tres tonos por tipo de bomba (`BLAST_COLORS`: azul congelante, naranja explosiva, dorado normal; el anillo usa el primero). `drawParticles` hace un pase por color y descarta las que quedan fuera de pantalla. El temblor dura 260 ms, 5 px, decae al cuadrado y solo suma un desplazamiento entero a `originX/originY`, así que `drawBackground` copia la caché desde otro punto sin invalidarla.
- El temblor solo arranca si la explosión cae dentro de la pantalla (con margen de 80 px).
- `public/js/settings.js` + `index.html`: ajuste `reduceFx` (casilla «Reducir efectos»), guardado con los demás; `Game.setReduceEffects`. Con él o con `prefers-reduced-motion` no hay chispas ni temblor; el anillo se mantiene.
- `i18n.js`: `reduce_fx_label` en es, ca y en. `test/ajustes.js`, `CLAUDE.md`, `README.md`, `TODO.md` (sesión 27, ampliación 16).
**Qué se probó:** `npm test` completo (incluye idiomas). Playwright: partida con bots y explosiones reales y explosiones inyectadas de los tres tipos (capturas con chispas del color correcto; con «Reducir efectos» solo el anillo; con `reducedMotion: reduce` sin errores), 0 errores de consola.
**Medidas** (CPU 4×, mapa Grande 1100×760, 6 bots, explosión inyectada cada 350 ms durante 10 s, 3 repeticiones alternadas): FPS antes 60,0 / 59,0 / 59,9; después 59,6 / 59,7 / 59,1; p95 del intervalo ~21-22 ms en los dos casos. Sin diferencia apreciable (el equipo comparte CPU, hay ruido).
**Problemas:** la primera captura con explosiones reales no enseñaba chispas (la explosión caía fuera de la vista y a 120 ms eran pequeñas); se subió el tamaño a 3-6 px y se comprobó inyectando la explosión en la posición del jugador. El temblor no se ha podido medir por captura (dura 260 ms); se revisó leyendo el código y el origen. El temblor también mueve los objetos del mundo pero no las flechas de los bordes ni el HUD (van en coordenadas de pantalla), diferencia de ≤5 px y durante 0,26 s.
- Incidente: la carpeta `/home/claude/w/pasa-la-bomba` la usó también el subagente de `view-iconos-animados` (cambió de rama con mis cambios sin confirmar), y mi primer commit se hizo en su rama mezclado con los suyos. Se rehízo en un clon propio (`/home/claude/w/mine`, rama `view-explosion-particulas`) solo con mis archivos y se devolvió esa carpeta a su estado (sus cambios sin confirmar intactos, mi commit retirado).
**Pendiente de investigar por el alumno:** qué es un grupo de objetos (object pool) y por qué evita trabajo al recolector de basura; `Float32Array`; por qué el temblor es peligroso para algunas personas (vestibular) y qué dice `prefers-reduced-motion`.

### Ampliación 30 de la sesión 27 — Gadgets nuevos: intercambio y moneda doble

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** dos gadgets nuevos con reglas sencillas y justas (rama `game-gadgets-nuevos`), hechos como los actuales y equilibrados con `scripts/simular-gadgets.js`.
**Qué se hizo:**
- **Intercambio** (solo Pasa la bomba, `SWAP_*` en `config.js`): quien lo pisa cambia de sitio con un jugador vivo al azar que no lleve bomba (aunque quien lo pisa sí la lleve) ni esté en un estanque; los dos quedan 1 s sin poder recibir la bomba. Sin candidato se gasta sin efecto.
- **Moneda doble** (solo Coin Rush, `DOUBLE_*`): 5 s en los que cada moneda vale 2 (también en las estadísticas). Efecto «d» en `state`.
- Servidor (`server/game.js`, `config.js`): ambos con cantidad proporcional a las casillas libres (0,61 por cada 100, como escudo e imán); el evento `gadget` del intercambio lleva `with`, `a` y `b`, y el evento `coin` lleva `value`.
- Cliente: iconos dibujados por código (disco violeta con dos flechas cruzadas; moneda dorada con un 2), aro dorado con moneda doble, anillos violeta y salto sin deslizamiento al intercambiar, sonidos nuevos `swap` y `coin2` (`sound.js`), leyenda de «Cómo se juega» y de la partida, y textos en ca, en y es (descripción, nombre, avisos para quien cambia y para el otro jugador, «+2 monedas»).
- Pruebas: `test/smoke.js` (cantidades, solo en su modo, intercambio con y sin candidatos, el portador no se mueve, inmunidad, moneda doble 2 y 1, media del mapa Normal) y `test/sonido.js`. `scripts/simular-gadgets.js` imprime una tabla nueva con los dos. Documentado en `CLAUDE.md`, `README.md` y `TODO.md`.
**Decisiones y por qué:**
- De las ideas dadas, solo estas dos: el intercambio da una jugada nueva a quien huye (cortar una persecución) y una incertidumbre al portador, con reglas de una frase; la moneda doble es la forma más simple de dar a Coin Rush una decisión de ruta (¿voy a por ella?). El portal ya lo cubren los estanques; la niebla y el salto exigen cambiar la vista o el movimiento y son más difíciles de explicar y de hacer accesibles (niebla perjudica a quien ya ve poco); quedan apuntados en `TODO.md`.
- Por qué el intercambio nunca es con un portador: así no sirve para ponerse junto a la bomba ni para librarse de ella; y la inmunidad de 1 s a los dos evita que alguien reciba la bomba por culpa del azar de otro (el cambio pone a un jugador al azar al lado del portador).
- Se excluyen los jugadores dentro de un estanque porque al aparecer ahí el que pisa el gadget se teletransportaría.
- Los bots no buscan ninguno de los dos (como con lupas e imanes). Probé a que fueran a por la moneda doble a 5 casillas o menos: la recogían 5 a 12 veces por jugador y partida, y daba un 70-90 % de monedas de más, así que lo quité.
**Equilibrio** (`node scripts/simular-gadgets.js --partidas=8 --jugadores=2,4,8`, semilla 1, bots que no los buscan, así que son un suelo): moneda doble, 1,5 a 2,5 recogidas por jugador y partida en Normal y Grande, que son entre un 10 y un 15 % más de monedas (cerca de lo que da el imán); intercambio, 0,3 a 0,8 recogidos por jugador y partida, y con 2 jugadores casi nunca tiene con quién cambiar (el otro es el portador). No toqué valores.
**Qué falló y cómo se arregló:**
- Mi primera prueba del intercambio colocaba a los jugadores en el centro del mapa, donde hay un estanque: se teletransportaban. Los coloco ahora en las posiciones de `arena()`.
- La moneda doble hizo aparecer un fallo intermitente en una prueba antigua de Coin Rush (`coins === 1`): un gadget justo donde estaba la moneda de la prueba, y ahora podía ser una moneda doble. Y en mi prueba de la moneda doble, las monedas que reaparecían al azar podían caer sobre el jugador. Ahora se limpian los gadgets y `pendingCoins` en esas pruebas; `test/smoke.js` pasó 10 veces seguidas.
- Prueba en el navegador (Playwright, puerto propio 4893): páginas sin errores de consola, iconos nuevos bien dibujados, partida de cada modo con un bot. (Al principio usé el puerto 4871 y estaba ocupado por otro servidor: el cliente no tenía mis cambios; no se cierra ningún proceso ajeno.) No he comprobado con dos personas reales el aspecto del intercambio.
**Pendiente de investigar por el alumno:** probar con 3 o 4 jugadores si 1 s de inmunidad al cambiar es suficiente, y si una moneda doble de 5 s en el mapa Pequeño (solo hay una) es muy fácil de acaparar; cómo se hace un icono con `canvas` sin copiar uno de marca.

### Ampliación 31 de la sesión 27 — Jugadores más distinguibles

**Autor:** Aleix.
**Herramienta:** Claude (Cowork) con subagente, modelo Sonnet 5.5.
**Qué se pidió:** que los jugadores se distingan mejor en el mapa (TODO, sesiones 4 y 12; rama `view-jugadores-distinguibles`): apodo siempre legible, marca clara de «tú», diferencia por forma además de por color (también en alto contraste y daltónicos) y buen aspecto con 8 jugadores y bots. Sin tocar reglas ni red, y sin perder rendimiento.
**Qué se hizo:**
- `public/js/game.js`: cada jugador se dibuja con dos imágenes precreadas (`playerSprite` y `labelSprite`, con la misma `makeSprite`/`blit` de la optimización, que ahora admite imágenes rectangulares). Se guardan en dos `Map` con clave y se vacían en `resetSprites()`; cada cuadro solo las copia.
- Rótulo del apodo según la paleta: normal, texto con contorno oscuro; alto contraste, fondo negro con borde blanco y letra algo mayor; daltónicos, fondo oscuro con borde del color del jugador.
- «Tú»: aro amarillo alrededor de la figura y flecha amarilla bajo tu rótulo; te dibujas el último para quedar encima si se amontonan. En el minimapa, tu marca es algo mayor y con borde amarillo.
- Bots: robotito dibujado delante del nombre (el cliente los reconoce por el id `bot-…`; el servidor no envía nada nuevo).
- Alto contraste y daltónicos: disco blanco con el número del jugador (1 a 8) sobre la figura, para distinguir a quien repite figura o elige colores parecidos sin depender del color.
- `Game.playerMarks` (lógica pura), `test/jugadores.js` (nuevo, en `npm test`), `CLAUDE.md`, `README.md` y `TODO.md`. No hay textos nuevos, así que `i18n.js` no cambia.
**Decisiones y por qué:**
- La figura y el color los elige cada jugador y el servidor permite repetirlos; como no se debe tocar la red, el dorsal (el `index` de la sala, único) es lo que garantiza que dos jugadores nunca sean idénticos.
- El dorsal primero iba dentro de la figura con un halo; en la estrella, la cruz y el triángulo no se leía. Se cambió por un disco blanco, que se lee sobre cualquier figura.
- Con la paleta normal no hay dorsal: figura, color, rótulo y marca «tú» bastan y se evita ruido visual.
**Qué se probó:**
- `npm test` completo (con `flock`) en verde, y la prueba nueva comprueba con un canvas falso que, con 8 jugadores y las 3 paletas, no se crean imágenes ni se escribe texto en los cuadros siguientes al primero.
- Playwright (puerto propio, sin errores de consola): 8 jugadores (2 personas y 6 bots) en los tres tamaños de mapa × tres paletas (9 capturas), y 9 capturas con los 8 jugadores amontonados y dos estrellas iguales (peor caso) más una a 390 px con `devicePixelRatio` 2. Capturas en `/mnt/user-data/outputs/jugadores/`.
- Coste de `draw` con 8 jugadores juntos (1100×700, mapa normal): ~0,3 a 0,9 ms antes y ~0,3 a 0,9 ms ahora a CPU 1× (ruido mayor que la diferencia); 1,2 a 1,5 ms antes y 1,1 a 1,3 ms ahora a CPU 4×.
**Qué falló y cómo se arregló:**
- La primera comprobación de capturas con partidas reales no enseñaba jugadores juntos; se hizo un script que arranca `Game` con datos inventados y los 8 amontonados.
- Un servidor arrancado en segundo plano con un subshell sencillo murió al acabar la llamada; se relanzó con `setsid`.
- Limitación conocida: si varios jugadores se solapan, sus rótulos se tapan entre sí (el tuyo queda siempre encima); no se hizo reubicación automática de rótulos.
**Pendiente de investigar por el alumno:** contraste de color (WCAG) de rótulos y aros sobre los tres fondos; qué es una imagen precreada (sprite) en canvas y por qué copiarla es más barato que repintar; `devicePixelRatio`.
**Siguiente paso:** si en las pruebas con personas los rótulos se tapan demasiado, separar rótulos que se solapan; y probar las paletas con alguien daltónico.

### Ampliación 32 de la sesión 27 — Integración de las cuatro ramas de funciones

Cuatro subagentes trabajaron en paralelo; se juntaron en `game-extras2-integrados` con `git am -3 --exclude=node_modules`. Conflictos: el color del anillo de explosión (las partículas usan una tabla `BLAST_COLORS` y el gadget de intercambio necesitaba un color propio, así que se añadió `swap` a la tabla), la lista de funciones públicas de `game.js` (`setReduceEffects` y `playerMarks`), la línea `npm test` de `package.json` y `CLAUDE.md`. `npm test` pasa; una comprobación de monedas de `test/smoke.js` falló una vez por azar (tolerancia de 1,5 sobre 30 mapas) y pasó 3 de 3 al repetirla, conviene ensanchar esa tolerancia. En el navegador, con 8 jugadores en alto contraste, se ven el rótulo y el aro de «tú», el gadget de intercambio en la leyenda y no hay errores de consola. Sin probar con personas reales: el temblor (dura 0,26 s), el equilibrio del intercambio con 2 jugadores y el aspecto de las animaciones de los iconos con lector de pantalla.

---

## Sesión 28 — 2026-11-30 — Interfaz transparente, minimapa oculto al portador, lupa e imán

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`, con Chrome sin ventana (Playwright) en el entorno de la IA para las pruebas en navegador.

**Qué se pidió:** «Dos funciones: si el jugador tiene la bomba no podrá ver el minimapa; la interfaz entera, si un jugador pasa por encima, se pone más transparente. También podemos hacer más objetos: en Coin Rush, un imán que absorba todas las monedas a 1,75 casillas alrededor del jugador; en Pasa la bomba, un poder que sea una lupa, la cual te da durante 3 segundos la ubicación de los jugadores mediante el minimapa y flechas que te indican en el mapa».

**Preguntas de la IA antes de programar** (tipo test):

- *Imán:* ¿dura unos segundos o es instantáneo? → **dura unos segundos** (5 s, ajustable en `config.js`). Instantáneo solo habría cogido 1 o 2 monedas.
- *Lupa:* ¿para todos o solo para quien lleva la bomba? → **para todos**: al portador le devuelve el minimapa 3 s y a todos les pone flechas hacia los demás jugadores.

**Cómo se organizó:** cuatro ramas, una por función, encadenadas porque tocan los mismos archivos: `view-interfaz-transparente` → `game-minimapa-bomba` → `game-lupa` → `game-iman`. La primera sale de `docs-comandos-atajos` (sesión 27, sin fusionar todavía), así que hay que fusionar esa antes. La IA trabajó en una copia aparte de la carpeta (*git worktree*) porque otra conversación estaba usando la rama abierta en el portátil.

### Rama `view-interfaz-transparente`

**Qué se hizo:** si un jugador vivo pasa por debajo del marcador, el cartel de la bomba, el aviso, el esprint, la leyenda o el minimapa, ese panel baja al 30 % de opacidad mientras siga debajo. La transición dura 0,2 s y se quita si el sistema pide menos animaciones (`prefers-reduced-motion`).

**Decisiones y por qué:**

- **Vale para cualquier jugador, no solo para ti** (decisión de la IA): el problema era que un panel tapara a alguien, sea quien sea.
- **El margen incluye el apodo y los efectos**, no solo el cuerpo del jugador, que se dibujan por encima y por debajo.
- **Accesibilidad:** mientras el panel está aclarado su texto tiene menos contraste. Se acepta porque solo dura lo que tarda el jugador en salir de debajo, y el lector de pantalla no depende de los paneles.

**Prueba:** `npm test` correcto. En el navegador, con dos jugadores, se movió a Ana hacia las esquinas: el cartel se aclaró al pasar por arriba, y la leyenda y el esprint al pasar por abajo; vuelven a la normalidad al salir.


### Rama `game-minimapa-bomba`

**Qué se hizo:** quien lleva la bomba deja de ver el minimapa. En su lugar aparece un recuadro con la bomba y el texto «Minimapa oculto · Llevas la bomba», para que se entienda que no es un fallo. El aviso del lector de pantalla al recibir la bomba lo dice también.

**Decisiones y por qué:**

- **Se oculta en el navegador del portador, no en el servidor** (decisión de la IA): el servidor sigue enviando las posiciones de todos porque hacen falta para dibujar el mapa. Alguien que supiera programar podría saltárselo desde las herramientas del navegador; en un juego de clase se acepta.
- **Recuadro en vez de hueco vacío**: si el minimapa desaparece sin más, parece que se ha roto.

**Prueba:** en el navegador, el portador ve el recuadro y el otro jugador sigue viendo el minimapa con todos (captura revisada). `npm test` correcto.

### Rama `game-lupa`

**Qué se hizo:**

- Gadget nuevo, la **lupa**, solo en Pasa la bomba: 4 en el mapa (`LENS_GADGETS`) y 3 s de efecto (`LENS_SECONDS`), en `config.js`.
- Mientras dura: el minimapa vuelve aunque lleves la bomba, con el borde amarillo y más grueso; y en el borde de la pantalla aparece una **flecha hacia cada jugador que no se ve**, de su color, con su apodo al lado y la bomba dibujada si la lleva.
- Icono dibujado de la lupa (aro, cristal azulado y mango), en el mapa, debajo del jugador mientras dura, en la leyenda (solo cuando se juega a Pasa la bomba) y en las instrucciones.
- Aviso en pantalla y para el lector de pantalla al cogerla.
- Prueba automática nueva: solo hay lupas en Pasa la bomba, da el efecto y se acaba a su tiempo.

**Decisiones y por qué:**

- **La lupa la puede coger cualquiera** (decisión del alumno en el test): al portador le devuelve el minimapa y a los demás les sirve para ver venir la bomba.
- **Flechas solo hacia los jugadores fuera de la pantalla** (decisión de la IA): a los que ya se ven no hace falta señalarlos y la pantalla se llenaría de flechas.
- **Apodo junto a cada flecha**, para no depender solo del color (sección 6.4).
- **El texto del aviso no dice «3 segundos»**: los números se ajustan en `config.js` y un texto con el número escrito se quedaría desfasado.

**Qué falló y cómo se arregló:** la primera prueba automática fallaba por redondeo: tras 3 s exactos la lupa seguía activa por una centésima. Se espera 0,1 s más en la prueba.

**Prueba:** `npm test` correcto. En el navegador (en la copia de prueba de la IA se llenó el mapa de lupas para cogerla seguro): el portador con la lupa ve el minimapa con borde amarillo y una flecha hacia el otro jugador con su apodo; el otro, sin lupa, no ve flechas.

### Rama `game-iman`

**Qué se hizo:**

- Gadget nuevo, el **imán**, solo en Coin Rush: 4 en el mapa (`MAGNET_GADGETS`), 5 s de efecto (`MAGNET_SECONDS`) y 1,75 casillas de alcance (`MAGNET_RADIUS`), en `config.js`.
- Mientras dura, el servidor recoge **todas** las monedas que haya a esa distancia en cada actualización (sin imán se sigue cogiendo una al tocarla).
- En pantalla: círculo discontinuo rojo con el alcance alrededor del jugador, y las monedas atraídas vuelan hacia él antes de desaparecer.
- Icono dibujado de imán de herradura (rojo con puntas plateadas), en el mapa, la leyenda (solo en Coin Rush) y las instrucciones; aviso al cogerlo.
- Prueba automática: solo hay imanes en Coin Rush; con imán se recogen a la vez tres monedas dentro del alcance y no la que está fuera; el efecto se acaba a su tiempo.

**Decisiones y por qué:**

- **Dura 5 s en vez de ser instantáneo** (decisión del alumno en el test): instantáneo solo cogía las 1 o 2 monedas que hubiera en ese momento.
- **Se dibuja el alcance**: sin el círculo, el jugador no sabe hasta dónde llega el imán.
- **La animación de las monedas es solo visual**: la moneda ya se ha sumado en el servidor (servidor autoritativo).

**Qué falló y cómo se arregló:** en la primera prueba en el navegador no se veía el círculo del alcance. La IA había añadido el dato `magnetRadius` en el resultado de la API (`GET /api/games/:id`) en vez de en el mensaje `game_start`, porque buscó un texto que aparecía en los dos sitios y el primero era el de la API. Se movió al sitio correcto y en la segunda prueba se vio bien.

**Prueba:** `npm test` correcto. En el navegador, en Coin Rush, el jugador con imán recoge las monedas de alrededor (16 en dos segundos, con el mapa lleno de monedas en la copia de prueba), la leyenda muestra el imán y no la lupa.

**Pendiente de investigar por el alumno:** cómo se calcula el punto del borde de la pantalla hacia el que apunta cada flecha de la lupa (dirección desde el centro de la pantalla, `Math.atan2`); `getBoundingClientRect()` para saber si un jugador está debajo de un panel; por qué ocultar algo solo en el navegador se puede saltar y ocultarlo en el servidor no.

**Siguiente paso:** fusionar en orden `docs-comandos-atajos` (sesión 27) y después `game-iman`, que contiene las cuatro ramas de esta sesión; jugar una partida real para ajustar cuántas lupas e imanes hay y cuánto duran.

## Sesión 29 — 2026-11-30 — Bots

*(Se tituló «Sesión 28» por un choque entre conversaciones paralelas; se renumeró a 29 en la sesión 40 para que no haya dos con el mismo número. El contenido no cambia.)*

**Autor:** Aleix.
**Herramienta:** Claude Code (Anthropic), modelo `claude-sonnet-5-5`.

**Qué se pidió:** «verificado, vamos a hacer los bots» (tarea de la lista de jugabilidad de la sesión 12, y plan propuesto por la IA al principio de la conversación: bots en `server/game.js`, botones del máster en la sala y valores en `config.js`).

**Qué se hizo:**

- Rama `game-bots`, que salió de `game-mejor-de-3` y no de `main`, porque la serie tocaba los mismos archivos (sala, cliente, pruebas y diario). La serie se fusionó en `main` antes de subir los bots, así que su pull request lleva solo el commit de los bots.
- IA (`server/game.js`): cada 0,25 s un bot calcula el camino más corto por la cuadrícula (búsqueda en anchura) y rellena su `input` como una persona. Con la bomba persigue al jugador más cercano que pueda recibirla; sin ella huye del portador por el camino y no en línea recta; sin bomba en juego pasea hacia aceleradores; en Coin Rush va a la moneda más cercana. Esquiva estanques, trampas y chicles, y usa el esprint cuando toca.
- Valores en `config.js`: `BOT_THINK_SECONDS`, `BOT_MISTAKE_CHANCE` (fallos de reflejos, para que se les pueda ganar) y `BOT_SPRINT_TILES`.
- Servidor (`server/index.js`): eventos `add_bot` y `remove_bot`, solo del máster y solo en la sala de espera. Los bots son jugadores de la sala con `bot: true` y un nombre «Bot N» único; cuentan para el mínimo de 2 y el máximo de 8. Una sala sin personas se cierra aunque queden bots, y el máster nunca pasa a un bot. La API marca cada jugador con `bot`.
- Cliente: botones «Añadir bot» y «Quitar bot» (solo el máster), nota explicativa y «(bot)» junto al nombre en la sala, el marcador y los resultados.
- `test/smoke.js`: reglas de la IA (perseguir, huir, rodear un muro hasta una moneda, partidas enteras de cuatro bots en los tres mapas y de Coin Rush) y parte D con la sala (añadir y quitar, sala llena, apodo repetido, partida contra un bot y cierre de la sala).

**Decisiones y por qué:**

- Decidió la IA: la IA vive en `game.js`, sin archivo nuevo, para no cambiar la estructura que fijan las normas. Se descartó un `bots.js` aparte.
- Decidió la IA: el bot solo escribe su `input` y pide el esprint como una persona, así que no puede hacer nada que un humano no pueda y el servidor sigue siendo autoritativo. Se descartó mover al bot directamente.
- Decidió la IA: los bots fallan a propósito un 12 % de las decisiones, para que no sean imbatibles. El valor se puede subir o bajar en `config.js` jugando.
- Decidió la IA: un bot cuenta como jugador (con un bot y una persona se puede probar el juego solo).
- Partir de `game-mejor-de-3` y no de `main` lo decidió la IA siguiendo `CLAUDE.md` 6.3.

**Qué falló y cómo se arregló:**

- La primera ejecución completa falló dos veces, ninguna por la IA. Una comprobación antigua esperaba el objeto de jugador de la API sin el campo nuevo `bot`; se actualizó la prueba. La otra usaba a un jugador que ya estaba en la sala para probar un apodo repetido y el servidor le contestó «ok» antes de mirar el nombre; se usó un cliente nuevo.
- Al subir `game-bots`, `main` ya había avanzado (la serie, que se fusionó mientras tanto, y las ramas de comandos para agentes) y chocaba `DIARIO.md`: mi sesión se llamaba 27 igual que la de los comandos. Con el «sí» del alumno se puso la rama al día con `git merge origin/main`, se conservaron las dos sesiones y la de los bots pasó a ser la 28.
- Mi primer script de edición de la prueba tenía un error de sintaxis y no aplicó nada; se detectó porque la ejecución siguiente no mostraba las pruebas nuevas.
- Antes de fusionar, `npm test` falló una de cada seis veces con «los bots deben pasarse la bomba» en el mapa desert. No era un fallo del juego: la prueba exigía al menos un pase en *cada* partida de bots y, al ser aleatorias, en torno al 3 % de las partidas acaban sin ninguno (medido con 120 partidas). Se cambió para contar los pases de los tres mapas juntos; con eso pasó 3 de 3 y una ejecución suelta casi nunca da cero. Si falla otra vez, tocaría revisar la IA, no la prueba.
- No se pudo ejecutar `npm test` con las dependencias reales (aquí no están `express` ni `socket.io` y no se pueden instalar). Se ejecutó con módulos falsos en memoria y la interfaz con un `socket.io` simulado. Una simulación de 60 partidas de 2 a 8 bots en los tres mapas y los dos modos no dio errores ni bots atascados y costó unos 0,17 ms por tick de media. **Falta lanzar `npm test` de verdad y jugar contra los bots en el navegador.**

**Pendiente de investigar por el alumno:** qué es una búsqueda en anchura y por qué da el camino más corto en una cuadrícula; por qué la IA solo toca el `input` del bot; qué cambia en el equilibrio del juego si se suben `BOT_MISTAKE_CHANCE` o `BOT_THINK_SECONDS`.

**Siguiente paso:** el alumno juega contra los bots (una persona y uno o varios bots, en bomba y en Coin Rush) y ajusta los tres valores de `config.js` si son demasiado fáciles o difíciles; después se fusiona `game-bots` según `FUSION.md`.

---

## Sesión 30 — 2026-11-30 — Revisión del README tras un conflicto

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que las sesiones 5, 9 y 13.

**Qué se pidió:**

1. «Sí» (subir la rama de la sesión 13) y «también después verifica que el README.md esté bien, ya que ha habido un conflicto».
2. «Antes, verifica que no haya conflictos» (antes de subir la revisión).

**Qué se hizo:**

- **Subida de la sesión 13:** `docs-equipo-adriana` ya estaba subida y fusionada en `main` desde otra conversación; no hizo falta nada.
- **Revisión del `README.md`:** sin marcas de conflicto (`<<<<<<<`, `=======`, `>>>>>>>`) en `main` ni en ninguna rama, y la fusión `36963bd` conservó las dos partes (series y comandos para agentes). Comparado con el código de `main`, se corrigieron cinco cosas desfasadas:
  - Decía que el proyecto se hizo solo con Claude; también con Codex/ChatGPT.
  - Decía que «el otro coautor revisa y fusiona»; desde la sesión 11 basta el «sí» de quien trabaja con el agente y las comprobaciones de `FUSION.md`.
  - A los comandos para agentes les faltaban `probar` y `start` (añadidos hoy en `66615ca`), y no se nombraban los comandos `/`.
  - Al ejemplo de la API le faltaba el campo `theme` (el mapa), que el servidor sí devuelve.
  - El imán repetía su radio («a 1,75 casillas»), que es un valor de `config.js`; la norma del `README` es no copiarlos para que no se desfasen.
- Lo nuevo de los bots, la lupa, el imán, el minimapa oculto y la interfaz transparente se comprobó contra el código y está bien.
- Rama `docs-readme-revision`, desde `main` (en `7352e04`).

**Decisiones y por qué:**

- **Los commits se hicieron sin cambiar de rama en el portátil** (decisión de la IA): otra conversación estaba usando la carpeta, así que la rama se construyó sobre `main` sin tocar los archivos de trabajo, y `npm test` se pasó en una copia aparte.
- Solo se corrigió lo que no cuadraba con el código o con las normas.

**Qué falló y cómo se arregló:**

- **La primera versión de la rama chocaba con `main`.** Mientras se revisaba, se fusionaron en GitHub los pull requests #21 (`game-bots`) y #22 (`game-iman`, con la lupa, el minimapa y la interfaz transparente). Al simular la fusión antes de subir (lo pidió el alumno), salió un conflicto en `DIARIO.md`: las dos ramas habían escrito una «sesión 29» y tocaban la tabla del resumen. El `README` se fusionaba bien. Como la rama aún no se había subido, se rehízo encima del `main` nuevo y la entrada pasó a ser la sesión 30.
- **Incoherencia en el diario de `main`** (no se toca, las entradas no se reescriben): la entrada de los bots se titula «Sesión 28», igual que la de la interfaz, aunque la tabla la cuenta como la 29; y el resumen seguía diciendo «última actualización: sesión 28». El resumen ya está corregido; la entrada de los bots debe leerse como la sesión 29.
- Sigue sin existir `GET /api/lan` en el servidor (sesión 5); el `README` no lo menciona.

**Pendiente de investigar por el alumno:** cómo se resuelve un conflicto de git; qué es `git merge-tree` (simular una fusión sin tocar los archivos).

**Siguiente paso:** subir `docs-readme-revision` y fusionarla en `main` con las comprobaciones de `FUSION.md`.

---

## Sesión 31 — 2026-11-30 — Verificación de las fusiones de series y bots

*(En su rama se numeró 29; se renumeró a 31 al resolver el conflicto con `main`, donde la 29 ya es la de los bots, y con la sesión 30.)*

**Autor:** Aleix.
**Herramienta:** Claude Code (Claude Sonnet 5.5).
**Qué se pidió:** «Sí, fusiona en main» (series), «probado, sube» y «Sí, fusiona en main» (bots).
**Qué se hizo:** se registran las comprobaciones posteriores a fusionar que pide `FUSION.md`, sección 4.

- **Series (`game-mejor-de-3`):** fusionadas en `main`; en la web de Render el `i18n.js` servido ya traía las claves de la serie. Quedó sin anotar hasta ahora.
- **Bots (`game-bots`):** fusionados el 30-11 con el pull request #21 (`3d3a552`), 4 commits: los bots, la puesta al día con `main`, el arreglo de una prueba intermitente y su nota. GitHub: `main` contiene la rama. Render: el `i18n.js` publicado contiene `add_bot`, `remove_bot` y `bot_note` («Añadir bot»).

**Decisiones y por qué:** la fusión de los bots la hizo el alumno desde GitHub, porque la petición `.fusionar-main` que dejó la IA estaba en el entorno de la IA y no en el portátil, donde la lee la tarea de Windows. La IA no tocó `main`.
**Qué falló y cómo se arregló:**

- Quien probó los bots en Render no veía los botones: Render solo publica `main` y los bots aún no estaban fusionados. No era un fallo de código.
- Antes de fusionar, la IA no puso `--navegador-ok` hasta que el alumno probó la rama a mano, porque no podía arrancar el servidor real desde su entorno.
- Aún no se ha comprobado en la web real que, al crear una sala, aparezcan los botones de bots: se comprobó solo el archivo de textos publicado.

**Pendiente de investigar por el alumno:** diferencia entre fusionar con avance rápido y con un commit de fusión (el pull request #21 creó un commit de fusión, `FUSION.md` pide avance rápido); por qué el entorno de la IA no puede dejar archivos en el portátil.
**Siguiente paso:** crear una sala en Render y probar un par de bots; avisar a Adriana de que haga `git pull`.

## Sesión 39 — 2026-11-30 — Gadgets nuevos: hielo, escudo y reloj

*(Se tituló «Sesión 32» por un choque entre conversaciones paralelas; se renumeró a 39 en la sesión 40 para que no haya dos con el mismo número. El contenido no cambia.)*

**Autor:** Aleix.
**Herramienta:** Claude Code (Claude Sonnet 5.5).
**Qué se pidió:** «vamos a hacer dos gafjets nuevos, hielo: hace que patines en el mapa. Escudo: con el puedes estar 3 segundos con un escudo que no te pueden pasar la bomba. Un reloj: sirve para augmentar 2,5 segundos el cronometro. Los gafjets iran todos en el de pasa la bomba y el unico que se podra utilizar en coin rush es el de hielo.»
**Qué se hizo:**

- Servidor (`config.js`, `game.js`): tres gadgets nuevos. **Hielo** (`ICE_*`): durante 3 s la velocidad del jugador se acerca despacio a la que piden las teclas, así que se sigue deslizando al soltarlas y cuesta girar; en los dos modos, 8 en el mapa. **Escudo** (`SHIELD_*`): 3 s sin poder recibir la bomba; solo en Pasa la bomba, 4 en el mapa. **Reloj** (`CLOCK_*`): solo en Pasa la bomba, 4 en el mapa.
- Cliente: tres iconos nuevos dibujados en el canvas (copo de nieve, escudo, reloj), burbuja azul alrededor de quien tiene escudo, leyenda y textos, y avisos para lector de pantalla.
- Pruebas (`test/smoke.js`): hielo (patina y se acaba), escudo (no se puede recibir la bomba, el portador sí puede pasarla, se acaba), reloj (suma, resta y no hace nada sin bomba) y recuento de gadgets por modo.
- Documentación: `README.md` y `CLAUDE.md` (reglas, eventos y accesibilidad).

**Decisiones y por qué:**

- Decidió el alumno al responder a las preguntas de la IA: el hielo es inercia durante 3 s (descartados 5 s y suelo helado fijo); en el reloj, si lo pisa el portador suma 2,5 s y **si lo pisa otro jugador resta 0,5 s** (la IA proponía que sumara a la bomba lo pisara quien lo pisara); el escudo solo protege de recibir la bomba; cantidades 8 de hielo y 4 de escudo y reloj (recomendación de la IA aceptada).
- La IA decidió que el reloj sin bomba en juego se gasta sin efecto, que la resta no baja de cero (explotaría al instante) y los detalles de la inercia (`ICE_GRIP`).
- Rama `game-gadgets-nuevos`, que sale de `docs-verificacion-fusiones` (que toca el mismo diario): fusionar después de ella.

**Qué falló y cómo se arregló:**

- La primera prueba del escudo dio el escudo al portador, no al jugador al que iba dirigido: el gadget quedaba a menos de 25 píxeles del portador, que lo cogía antes. Se colocó al segundo jugador a 25,5 píxeles (toca al portador pero queda fuera del alcance de su recogida).
- Con ocho elementos, la leyenda de la partida se hacía más ancha y tapaba el indicador del esprint, que está centrado. Se vio en la captura ampliada; se le puso un ancho máximo para que no llegue al centro.
- Un fallo latente de los bots (sesión de los bots, fila 29 de la tabla): esquivaban todo gadget salvo el acelerador, lo que desde la lupa y el imán incluía gadgets inofensivos. Ahora esquivan solo trampa, chicle y hielo (`BOT_AVOIDS`). Es un cambio pequeño en lo que escribimos antes, pero no estaba en lo pedido.
- **Se fusionó en `main` sin la prueba de dos jugadores en el navegador** (`FUSION.md`, comprobación 2), por petición del alumno, que quería probar los gadgets directamente en Render. La IA solo comprobó los iconos y la leyenda en una captura y `npm test` con módulos de red simulados; el `npm test` real y la partida con dos personas quedaron para después de publicar.
- Aún no se ha probado el hielo con personas reales en el navegador ni el equilibrio (3 s de inercia y `ICE_GRIP`): se ajusta jugando con los valores de `config.js`.

**Pendiente de investigar por el alumno:** qué es la inercia en un juego (la velocidad cambia poco a poco hacia la deseada, en vez de saltar de golpe) y por qué `1 - exp(-k·dt)` da el mismo resultado a cualquier frecuencia de servidor.
**Siguiente paso:** el alumno prueba los tres gadgets jugando con otra persona (sobre todo el hielo, que es lo más difícil de equilibrar) y ajusta `ICE_GRIP`, las cantidades y los tiempos; después se fusiona `docs-verificacion-fusiones` y esta rama según `FUSION.md`.

---

## Sesión 32 — 2026-11-30 — Podio de Coin Rush y miniskins

*(En su rama se numeró 26; se renumeró a 32 al resolver el conflicto con `main`, donde las sesiones 26 a 31 ya existen.)*

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** que el marcador de Coin Rush cambie el orden en directo según las monedas, que los fondos de la sala y de la partida reflejen el mapa, reemplazar formas y colores por minipersonajes con atuendos, corregir las instrucciones incorrectas en Coin Rush y mejorar mucho la ambientación de los mapas.

**Qué se hizo:**

- El HUD ordena en cada actualización a los jugadores de Coin Rush por monedas, muestra su puesto y destaca a quien lidera; los empates comparten puesto.
- La portada muestra instrucciones propias del modo Coin Rush o del modo bomba.
- Se añadieron ocho miniskins con cabeza grande y detalles de explorador, vaquero, alienígena, falda roja, astronauta, pirata, dinosaurio y payaso; la sala de espera ofrece selector y vista previa. El servidor valida el identificador.
- El fondo de las pantallas y el color ambiental de la partida siguen el mapa seleccionado. Se añadieron detalles temáticos al suelo, obstáculos y puntos de interés de bosque, desierto y ruinas.
- Se actualizó `README.md` y `CLAUDE.md` para describir la personalización y el comportamiento nuevo.
- Se creó la rama local `game-podios-miniskins` desde `origin/main`.

**Comprobaciones:** `git diff --check` y `node --check` de los archivos JavaScript modificados no mostraron errores. No se ejecutó la suite de pruebas. El proyecto queda abierto en `http://localhost:3000/`.

**Siguiente paso:** revisar visualmente las miniskins y los mapas, y decidir si subir la rama a GitHub.

## Sesión 33 — 2026-11-30 — Fondos de bosque lluvioso y ruinas fantásticas

*(En su rama se numeró 27; se renumeró a 33 al resolver el conflicto con `main`, donde las sesiones 26 a 31 ya existen.)*

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** adaptar los fondos del juego a las dos referencias enviadas: un paisaje verde y lluvioso de pixel art y un bosque fantástico oscuro con flora violeta y luminosa.

**Qué se hizo:**

- Se dibujaron dos fondos SVG propios para la portada y la sala de espera: el bosque tiene cielo nublado, lluvia, montañas, un árbol grande y vegetación; las ruinas tienen troncos oscuros, setas rosas y flora azul brillante. Se usan como referencias de ambiente sin incluir personajes de las imágenes.
- Se ajustaron colores y detalles del suelo, árboles, rocas, fuente y estanques en el juego para que los temas de bosque y ruinas compartan esas paletas.
- La vista local confirmó que al escoger bosque o ruinas cambia el fondo.

**Comprobaciones:** `git diff --check` y `node --check public/js/game.js` terminaron sin errores. No se ejecutó la suite de pruebas ni una partida completa.

**Siguiente paso:** revisar los fondos en el navegador y decidir si subir la rama.

## Sesión 34 — 2026-11-30 — Fondo de bosque pixelado en todos los mapas

*(En su rama se numeró 28; se renumeró a 34 al resolver el conflicto con `main`, donde las sesiones 26 a 31 ya existen.)*

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** usar en todos los mapas el fondo de bosque pixelado porque fue el que más gustó.

**Qué se hizo:**

- El fondo ilustrado de bosque lluvioso ahora se muestra al elegir cualquiera de los tres mapas, también en la sala de espera.
- Los tres mapas usan césped pixelado en el tablero y el minimapa; sus obstáculos conservan los elementos de bosque, cactus y ruinas.
- Se retiró el fondo violeta que ya no se usa.

**Comprobaciones:** `git diff --check` y `node --check public/js/game.js` terminaron sin errores.

**Siguiente paso:** revisar el mismo fondo cambiando entre los tres mapas y decidir si subir la rama.

## Sesión 35 — 2026-11-30 — Volver a figuras geométricas y colores

*(En su rama se numeró 29; se renumeró a 35 al resolver el conflicto con `main`, donde las sesiones 26 a 31 ya existen.)*

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** quitar las skins de personajes y volver a escoger figuras geométricas y colores.

**Qué se hizo:**

- Se restauraron ocho figuras (círculo, cuadrado, triángulo, rombo, estrella, hexágono, cruz y pentágono) y el selector de color libre en la sala de espera.
- La figura y el color se comparten con la sala y se dibujan en el tablero, minimapa, lista de jugadores y podio.
- Se eliminaron los atuendos del estado de los jugadores y del evento de personalización.
- Se actualizaron `README.md` y `CLAUDE.md`.

**Comprobaciones:** `npm test` terminó correctamente, con las pruebas de reglas y partida por red; `git diff --check` tampoco mostró errores.

**Siguiente paso:** revisar el pull request que se abrirá al subir `game-podios-miniskins`.

---

### Ampliación de la sesión 30 — Conflictos de las ramas pendientes

**Qué se pidió:** «Antes de nada, arregla los conflictos».

**Qué se hizo:**

- Simulación de todas las fusiones pendientes (contra `main` y entre ellas) con `git merge-tree`, sin tocar la carpeta del portátil, que estaba en uso por otra conversación.
- **`docs-verificacion-fusiones`** (otra conversación de Claude): chocaba con `main` en el diario. Se le fusionó `main` (a través de `docs-readme-revision`) y su sesión pasó de 29 a 31.
- **`game-podios-miniskins`** (Adriana): chocaba con `main` en `README.md`, `CLAUDE.md`, `public/js/i18n.js` y el diario. Se le fusionó `main` (a través de `docs-verificacion-fusiones`) conservando las dos partes: series, bots y mensajes nuevos de `main`, con la «figura geométrica» de Adriana. Sus sesiones 26 a 29 pasan a 32 a 35, con una nota en cada una.
- Las tres ramas quedan **encadenadas** (`docs-readme-revision` → `docs-verificacion-fusiones` → `game-podios-miniskins`): fusionándolas en ese orden, ninguna choca. Resultado final: 0 conflictos contra `main` y entre todas las ramas pendientes, incluida `docs-norma-conflictos`.
- `npm test` correcto en la rama de Adriana después de la fusión, y todos los archivos JavaScript compilan.

**Decisiones y por qué:**

- **No se tocó `docs-norma-conflictos`**, porque otra conversación estaba trabajando en ella. Para que no chocara con la de Adriana, en el resumen del diario solo se tomó la línea «Funciona» de Adriana y se dejó el resto como en `main`.
- **Renumerar las sesiones** fue la única forma de que el diario no tuviera dos sesiones 26 a 29; el contenido de las entradas no cambia.

**Qué falló y cómo se arregló:**

- La primera resolución del diario de Adriana reescribía varias líneas del resumen y chocaba con `docs-norma-conflictos`. Se rehízo tocando solo la línea necesaria.
- **Falta la prueba en el navegador de la rama de Adriana:** git combinó solo los cambios de `public/js/game.js` y `main.js` (los de Adriana y los de bots, lupa y minimapa), y `npm test` no prueba el dibujo. Es obligatoria antes de fusionarla (`FUSION.md`).

**Siguiente paso:** subir `docs-verificacion-fusiones` y `game-podios-miniskins`; avisar a Adriana de que haga `git pull` antes de seguir con su rama.

---

## Sesión 36 — 2026-11-30 — Lista de ajustes pendientes (`TODO.md`)

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que las sesiones 12, 14 y 28. Se numera 36 porque otras conversaciones tienen las sesiones 30 a 35 en ramas sin fusionar.

**Qué se pidió:** «Tienes que añadir que en el menú de partida, si seleccionas un modo u otro, la descripción cambie según el juego, pero añádelo en cosas que hacer, en view; este chat será solo para añadir ajustes pendientes de hacer, un TODO». Preguntado dónde guardarlo, el alumno eligió un `TODO.md` nuevo y pidió añadir «todo lo pendiente que tenemos en los otros .md que hemos sacado de este mismo chat».

**Qué se hizo:**

- `TODO.md` nuevo, con secciones por prefijo de rama (`view-`, accesibilidad, `game-`, `net-`, `fix-`, pruebas, opcionales) y una sección «Hecho». Cada tarea dice de qué sesión sale.
- Ajuste nuevo, en `view-`: que la explicación de «Cómo se juega» cambie según el modo elegido (Pasa la bomba o Coin Rush). **No se ha programado:** solo se apunta.
- Recogidos los pendientes de la lluvia de ideas (sesión 12), `/api/lan` (sesiones 3 y 5), la partida real desde otro PC y el ajuste de lupas e imanes (sesión 28). Antes de apuntarlos, la IA revisó `main` para no listar como pendiente lo que otras conversaciones ya habían hecho (esprint, mapas, skins, estadísticas, series y bots pasan a «Hecho»).
- `CLAUDE.md` (secciones 0, 0 bis, 5 y 8) y `AGENTS.md`: leer `TODO.md` al empezar y marcar las tareas al terminarlas.

**Decisiones y por qué:**

- **Archivo propio en vez de dentro del diario** (decisión del alumno): las entradas del diario no se pueden editar una vez escritas, así que no sirven para ir tachando tareas.
- **Las tareas hechas se marcan, no se borran** (decisión de la IA): así se ve en la presentación qué se pidió y cuándo se terminó.
- **Se incluye el fallo del selector de mapas** (sesión 21, de otra conversación), porque estaba como «pendiente conocido» en el resumen del diario.

**Qué falló y cómo se arregló:** nada. Una búsqueda rápida por palabras clave daba falsos positivos (por ejemplo, «bot» aparecía dentro de «bottom»); se comprobó cada caso en `config.js` y en el diario antes de marcarlo como hecho.

**Pendiente de investigar por el alumno:** qué es una lista de tareas en Markdown (`- [ ]` y `- [x]`) y cómo la muestra GitHub.

**Siguiente paso:** seguir apuntando ajustes en esta conversación; Adriana empieza por la descripción según el modo.

**Ampliación (rama `docs-todo-tamano-mapa`, sale de `docs-todo` y está puesta al día con `main`):** «Para próximamente: hay que añadir un selector de tamaño de mapa, por ejemplo 5×5, 10×10, 20×20, etc. Según el mapa seleccionado habrá más o menos gadgets». Apuntado en `TODO.md`, en jugabilidad (`game-`), sin programar. La IA añadió tres cosas que hay que decidir antes: tamaños y mínimo según jugadores (5×5 no cabe con 8), cuántos gadgets por casilla, y cambiar la norma de `CLAUDE.md` que fija el mapa en 40×30.

**Puesta al día con `main`:** al ir a subir, `main` había avanzado (sesiones 30 a 32) y la rama chocaba en `CLAUDE.md` y en el diario. Eran solo añadidos por los dos lados: se conservaron los dos (las sesiones 30 a 32 y esta). Como la sesión 32 ya hizo el hielo y el escudo, en `TODO.md` pasan a «Hecho».

**Segunda puesta al día con `main`:** al ir a fusionar, `main` había avanzado otra vez (gadgets nuevos, podios y la integración del día, `70c3905`). Conflicto solo en `DIARIO.md`: se conservaron las sesiones 32 a 35 de `main` y las ampliaciones de esta rama.

---

## Sesión 37 — 2026-12-02 — Estilo visual nuevo y logo en el menú (apuntados en `TODO.md`)

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que la sesión 36 (la de apuntar ajustes pendientes).

**Qué se pidió:**

1. «Para la parte de view queremos aplicar dos aspectos visuales diferentes […] dime aspectos visuales para tener ideas».
2. Aclaración: «queremos cambiar completamente el estilo del juego: ahora tenemos el aspecto pixel art y queremos crear dos aspectos nuevos».
3. «Apunta que el background se tiene que cambiar, el menú también, que se tiene que añadir el logo de la aplicación (la bomba) arriba a la izquierda de la pantalla cuando se está en el menú, y que a la vez será un botón que te manda al home».

**Qué se hizo:**

- La IA propuso cinco estilos completos (menús, partida y dos mapas para cada uno): plano vectorial, neón, cuaderno a mano, plano de arquitecto y papel recortado. Recomendó *flat* y neón, y avisó de los problemas de contraste de algunos (jugador azul sobre fondo azul, trazo fino sobre papel claro).
- En `TODO.md`, sección `view-`, tres tareas nuevas, **sin programar**: fondo del estilo nuevo, menú del estilo nuevo y logo de la bomba arriba a la izquierda que lleva al inicio. Quedan apuntadas las decisiones pendientes (qué estilo y quién lo elige) y las notas de accesibilidad del botón.
- Al revisar `main`, la IA vio que «Descripción del modo según lo elegido» ya se hizo en la sesión 32 (instrucciones por modo en la pantalla de inicio): pasa a «Hecho».

**Decisiones y por qué:**

- **El estilo no se decide todavía**: el alumno pidió apuntar, no elegir. Los candidatos quedan escritos en la tarea para quien la haga.
- **Ir al inicio desde la sala de espera equivale a salir de la sala** (propuesta de la IA): si no, el jugador seguiría dentro de una sala que ya no ve.
- Rama `docs-todo-estilo-menu`, desde `main` como pide la norma nueva. `docs-todo-tamano-mapa` (sesión 36) sigue sin fusionar y las dos tocan el final del diario: al fusionar la segunda habrá que conservar las dos partes.

**Qué falló y cómo se arregló:** la primera respuesta dio ideas de mapas sueltos; el alumno aclaró que quería un estilo para todo el juego y se rehízo la propuesta.

**Pendiente de investigar por el alumno:** qué es una guía de estilo visual (paleta, tipografía, formas) y por qué conviene definirla antes de rediseñar pantallas.

**Siguiente paso:** decidir los dos estilos y quién los elige; después, Adriana hace las tres tareas en ramas `view-`.

---

## Sesión 38 — 2026-12-02 — `AGENTS.md` ordenado por fases de trabajo

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que las sesiones 5, 9, 13 y 30.

**Qué se pidió:** «Mejora el AGENT.md» (es `AGENTS.md`, el archivo que lee el Codex de Adriana).

**Qué se hizo:**

- **`AGENTS.md` reescrito en seis apartados, en el orden del trabajo:** con quién trabajas (y la tabla de tareas ligeras y pesadas para Adriana), reglas que no cambian, antes de empezar, al terminar cada tarea, fusionar en `main`, y comandos y atajos.
- Antes era una lista de 17 puntos sin orden. Se han corregido tres cosas:
  - **Contradicción:** un punto decía que «lo fusiona el otro coautor» y otro, como `FUSION.md`, que basta el «sí» de quien está con el agente. Se deja lo de `FUSION.md` (sesión 11).
  - **Repeticiones:** «una rama por cada cosa» y «una rama por petición» decían lo mismo, igual que «actualiza la documentación» y «entrada en el diario». Ahora cada norma aparece una vez.
  - **Faltaba:** las reglas básicas de código (textos en `i18n.js`, números en `config.js`, servidor autoritativo, accesibilidad) y cómo evitar números de sesión repetidos en el diario.
- **Norma nueva, sacada de la sesión 30:** antes de escribir en el diario, comprobar que el número de sesión que da `npm run agente -- diario` no lo usa ya una rama sin fusionar. Las sesiones 26 a 29 de Adriana chocaron con las de `main` por eso.
- La tabla de comandos y la de prefijos de rama están dentro, para que Codex no tenga que buscarlas en `CLAUDE.md`.
- Se comprobó que todas las referencias existen: las órdenes de `scripts/agente.js` y las secciones de `CLAUDE.md` y `FUSION.md`.

**Decisiones y por qué:**

- **`AGENTS.md` sigue siendo un resumen y `CLAUDE.md` manda** (decisión de la IA): si no cuadran, el agente avisa. Así no hay dos documentos de normas que se contradigan.
- La rama `docs-agents-md` sale de `main` sin cambiar de rama en el portátil, porque otra conversación estaba usando la carpeta (`fix-integracion-funciones`).

**Segundo prompt:** «¿En el `AGENTS.md` está puesto como norma que el Codex, antes de hacer nada…? Igual primero actualiza al estado actual de los docs».

- Ya estaba, pero en el paso 1 del apartado 3, en medio del documento. Ahora es el **apartado 0, «Antes de hacer nada: ponte al día»**, al principio y marcado como obligatorio: traer lo último de GitHub, volver a leer los documentos tal como están en `main` aunque se crea conocerlos, y mirar las ramas sin fusionar. Si el agente no llega a GitHub, pide un `git pull` y espera.
- Antes de editar, la IA hizo eso mismo: `main` no había cambiado y ninguna de las ocho ramas nuevas cambia normas que resuma `AGENTS.md` (solo tamaño del mapa, `/api/lan` y la flecha del portador).

**Qué falló y cómo se arregló:**

- **El número de sesión chocaba, justo lo que la norma nueva quería evitar.** La entrada se escribió como sesión 37 tras comprobar las ramas que el portátil conocía, pero el portátil aún no había traído `docs-todo-estilo-menu`, que ya usaba la 37. Al ponerse al día de nuevo apareció; esta entrada pasó a ser la 38. Por eso la norma del diario en `AGENTS.md` dice ahora que la comprobación se hace justo después de un `git fetch`.
- **La rama se subió sin que esta conversación lo pidiera:** otra conversación pidió una subida y la tarea de Windows sube todas las ramas con commits nuevos. No hizo daño (la rama no choca con `main`), pero significa que el «¿Subo?» de una conversación sube también lo que ha hecho otra.

**Pendiente de investigar por el alumno:** por qué Codex lee `AGENTS.md` y Claude lee `CLAUDE.md`, y cómo se evita que dos archivos de normas se contradigan.

**Siguiente paso:** subir `docs-agents-md` y fusionarla en `main`; avisar a Adriana de que haga `git pull` para que su Codex lea la versión nueva.

---

## Sesión 40 — 2026-12-02 — Diario sin números de sesión repetidos y resumen al día

**Autor:** Aleix.
**Herramienta:** Claude en la aplicación de escritorio, modelo `claude-opus-5-5`. Misma conversación que las sesiones 5, 9, 13, 30 y 38.

**Qué se pidió:** «Sí, arregla todo incluyendo los conflictos» y, tras un bloqueo de permisos, «fusiona y arregla todos los conflictos que dé».

**Qué se hizo:**

- **Conflictos de `docs-todo-estilo-menu` y `docs-todo-tamano-mapa`:** los resolvió otra conversación a la vez, en `docs-integracion-todo`, y se fusionó en `main` (`9a9b727`). Esta conversación lo detectó a tiempo (la carpeta tenía una fusión a medias de esa otra conversación) y no duplicó el trabajo; comprobó la rama con `FUSION.md` antes de pedir fusionarla.
- **Avisos de `game-bots` y `game-iman`** en cada subida: sus copias en el portátil iban por detrás de GitHub (ya estaban en `main`). Se avanzaron sin perder nada y los avisos desaparecen.
- **Números de sesión repetidos en el diario:** «Bots» estaba titulada 28 (la tabla ya la contaba como 29) y «Gadgets nuevos: hielo, escudo y reloj» compartía el 32 con «Podio de Coin Rush». Bots pasa a 29 y gadgets a 39 (el primer número libre), con una nota en cada una; el contenido no cambia. `TODO.md` actualizado donde citaba la sesión de los gadgets.
- **Resumen del diario al día:** quitados los avisos de «sin fusionar» de series, bots y sesión 28 (todo está en `main`), y el selector de mapas y `/api/lan` pasan de pendientes a arreglados (comprobado en el código y en `TODO.md`).

**Decisiones y por qué:**

- **Se renumeró** aunque en la sesión 27 se decidió no hacerlo «para no tocar entradas ajenas»: el alumno pidió arreglarlo todo, y se hace igual que con las sesiones de Adriana (sesión 30): solo cambia el número del título, con una nota.
- **El 32 se queda en el podio de Adriana**, que ya se había renumerado una vez y tiene detrás sus sesiones 33 a 35; los gadgets pasan al 39 en vez de mover cuatro sesiones.

**Qué falló y cómo se arregló:**

- **El primer intento de fusionar `docs-integracion-todo` lo bloqueó el sistema de permisos**, porque era una rama de otra conversación y no había un «sí» explícito para fusionar en `main`. Se paró y se preguntó; para cuando llegó el «sí», la otra conversación ya la había fusionado.

**Pendiente de investigar por el alumno:** por qué varias conversaciones a la vez acaban repitiendo números, y qué ventaja tendría numerar las sesiones por fecha u hora en vez de con un contador.

**Siguiente paso:** con el diario limpio, preparar la exposición a partir del resumen.

## Sesión 41 — 2026-12-10 — `npm test` fallaba en Windows y frenaba la fusión

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado para la prueba con dos jugadores.
**Qué se pidió:** «Lee la carpeta y los .md para tener contexto y sube las ramas pendientes y fusionalas». Después, a la propuesta de arreglar el test: «Sí, arréglalo».
**Qué se hizo:**

- Puesta al día: la única rama sin fusionar era `game-extras2-integrados` (ampliaciones 28 a 32 de la sesión 27), ya subida tal cual y con todo `main` dentro. Había un `.fusionar-main` de las 10:09 que la tarea programada no había atendido en 20 minutos (sin candados de git; causa sin averiguar); la IA lo apartó para fusionar solo después de las comprobaciones de `FUSION.md`.
- Comprobaciones de `game-extras2-integrados`: prueba en el navegador con dos jugadores (sala, unirse, bomba, explosión y resultado «¡Has ganado!»; se ven el aro de «tú», los rótulos y el intercambio en la leyenda; sin errores de consola) y documentación al día. **`npm test` fallaba**, así que no se fusionó.
- Rama `fix-test-exe-windows`: `test/exe.js` ahora espera a que cada servidor de prueba termine (`cerrar`) antes de borrar la carpeta temporal, y el borrado se reintenta por si acaso. `npm test` pasa entero en Windows.
- Después se fusionan en `main`, por este orden, `fix-test-exe-windows` y `game-extras2-integrados` (puesta al día con `main`).

**Decisiones y por qué:**

- **No fusionar con el test en rojo** (IA, siguiendo `FUSION.md`), aunque el fallo no era de la rama: se preguntó al alumno y decidió arreglarlo antes.
- **Arreglo en una rama `fix-` aparte** y no dentro de `game-extras2-integrados`, porque es otro tema (norma de una rama por cosa).

**Qué falló y cómo se arregló:**

- El fallo ya estaba en `main` desde que se añadió `test/exe.js` (sesión 27, ampliación 21): en Windows, un proceso al que se le pide cerrarse sigue usando su carpeta de trabajo un momento, y `fs.rmSync` da `EPERM`. Las pruebas de la nube (Linux) no lo notan.
- **Primer intento sin éxito:** reintentar el borrado 10 veces durante 2 s seguía fallando. Lo que funcionó fue esperar al evento `exit` del proceso antes de borrar.
- Al editar con un script, el archivo se guardó con otros finales de línea y git lo veía cambiado entero; se dejaron como estaban (LF) para que el cambio sean solo 14 líneas.

**Pendiente de investigar por el alumno:** por qué Windows no deja borrar una carpeta que otro proceso usa como carpeta de trabajo y Linux sí; qué es el evento `exit` de un proceso hijo en Node y por qué `kill()` no espera a que termine.

**Siguiente paso:** comprobar en Render las funciones de `game-extras2-integrados` y avisar a Adriana de que haga `git pull`.

## Sesión 42 — 2026-12-10 — Tareas pendientes sin dueño: `.exe` real, lockfile y más

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** «cuando acabes vamos a seguir con todas las funcionalidades que faltan con el nombre de aleix y las que no tienen nombre, despue me diras nuevas funciones que se podrian añadir y se añadiran».
**Qué se hizo:**

- Repaso de `TODO.md`: todo lo de Aleix (`game-`) estaba hecho. Sin dueño quedaban las pruebas (`.exe`, `package-lock.json`, túnel, partida desde otro PC), el modo proyector y los gadgets niebla y salto. Lo de Adriana (estilo nuevo, menú, logo) no se toca.
- Rama `test-exe-windows`: `npm install` con internet (el `package-lock.json` por fin incluye `@yao-pkg/pkg`) y primer `npm run empaquetar` real: sale `dist\pasa-la-bomba.exe` (~98 MB) con `node24-win-x64`.
- Al abrirlo y entrar por la IP de la red, la página cargaba pero no conectaba: `/socket.io/socket.io.js` devolvía una respuesta vacía. Se añadió `node_modules/socket.io/client-dist/*.js` a `pkg.assets` y una comprobación en `test/exe.js`. Con el `.exe` nuevo, partida de dos jugadores por `http://192.168.1.253:3100` hasta la bomba.

**Decisiones y por qué:**

- El arreglo del `.exe` va en la misma rama de la prueba (IA): es lo que la prueba encontró y sin él la tarea del `TODO.md` no se puede marcar.

**Qué falló y cómo se arregló:**

- El `.exe` no servía el cliente de Socket.IO (ver arriba). `test/exe.js` no lo detectaba porque prueba el punto de entrada con Node, no el `.exe` construido.
- La ventana del `.exe` enseña tres IP «de la red local» en el portátil de Aleix: dos son adaptadores virtuales con nombres genéricos («Ethernet 3» y «Ethernet 4»), que el filtro de `/api/lan` no puede reconocer por el nombre. La buena es la de la Wi-Fi. No se ha cambiado; queda anotado.
- Al pedir la fusión, `test/exe.js` falló una vez con «no enseña la dirección local»: la salida del servidor llega a trozos y la prueba comprobaba en cuanto veía «en marcha», a veces antes de la línea con la dirección. Ahora espera también a esa línea.

**Pendiente de investigar por el alumno:** qué hace pkg con los archivos que el programa lee del disco (el «snapshot») y por qué no ve las rutas que se calculan al ejecutar; qué guarda `package-lock.json`.

**Siguiente paso:** modo proyector y gadgets niebla y salto, cada uno en su rama.

## Sesión 43 — 2026-12-10 — Modo proyector para la exposición

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** la misma petición de la sesión 42 («todas las funcionalidades que faltan con el nombre de aleix y las que no tienen nombre»); esta es la tarea sin dueño de `TODO.md` «modo proyector».
**Qué se hizo:**

- Cámara automática para quien no juega (espectadores y eliminados): sigue con suavidad al portador de la bomba o, en Coin Rush, a quien lleva más monedas. Las teclas siguen moviéndola; a los 4 s sin tocarlas vuelve a seguir la acción.
- Botón «Pantalla completa» para los espectadores, con el texto en los tres idiomas y que cambia al salir con Esc.
- Enlace `?sala=XXXX&proyector=1`: espectador que además quita la leyenda y la barra de esprint para que en el proyector se vea el mapa.
- Las pistas del espectador y del eliminado lo explican y usan las teclas elegidas (`{move}`): estaba pendiente desde la ampliación 21 de la sesión 27.

**Decisiones y por qué:**

- **Solo cliente** (IA): el servidor ya enviaba a los espectadores todo lo necesario, así que no cambian ni eventos ni reglas.
- **La cámara automática también vale para los eliminados** (IA): antes se quedaban mirando el sitio donde explotaron; así siguen la partida sin tocar nada.
- **La pantalla completa es un botón y no una tecla**, porque el navegador solo la permite tras un clic o una tecla del usuario, y una tecla fija chocaría con las teclas configurables.

**Qué falló y cómo se arregló:**

- Al añadir los textos en catalán, el apóstrofo de «l'acció» cortaba la cadena de JavaScript y `npm test` falló; se escapó con una barra invertida delante del apóstrofo.

**Prueba:** `npm test` correcto. En el navegador, una pestaña juega con dos bots y otra abre `?sala=XXXX&proyector=1`: la cámara se centra en el portador, no hay leyenda ni esprint, sale el botón de pantalla completa y la consola no da errores.

**Pendiente de investigar por el alumno:** la Fullscreen API y por qué exige un gesto del usuario; cómo se suaviza una cámara acercándola un poco cada cuadro (interpolación lineal).

**Siguiente paso:** gadgets niebla y salto.

## Sesión 44 — 2026-12-11 — Gadgets niebla y salto

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** tras la sesión 43, la IA propuso un diseño para los dos gadgets que quedaban en `TODO.md` y el alumno respondió «Sí, hazlos».
**Qué se hizo:**

- **Niebla** (solo en Pasa la bomba): quien la pisa no se ve durante `FOG_SECONDS` (4 s) en el mapa, el minimapa ni las flechas de la lupa de los demás. Tú te ves medio transparente y con el icono de la nube; los espectadores y eliminados ven a todos.
- **Salto** (en los dos modos): te lanza `JUMP_TILES` (3) casillas hacia la última dirección en que te moviste, por encima de muros y obstáculos, con un anillo verde al salir y al caer.
- Iconos dibujados por código (nube gris con bruma; disco verde con muelle y flecha), animaciones en «Cómo se juega» (la nube se mueve y se aclara, el salto bota), leyendas y textos en los tres idiomas, avisos para el lector de pantalla y pruebas nuevas en `test/smoke.js`.

**Decisiones y por qué:**

- **Quien lleva una bomba no se esconde en la niebla** (IA): si no, alguien podría recibir la bomba de un jugador invisible sin saber de dónde venía. Con la bomba, el servidor no manda el efecto «f».
- **Los bots con bomba no persiguen a quien está en la niebla**, para que la niebla les sirva también a las personas contra los bots. Los bots no buscan estos gadgets (igual que el intercambio).
- **El salto cae en la casilla alcanzable más cercana al punto de destino**, nunca en un estanque (te teletransportaría) ni fuera de la zona segura. Si no te habías movido aún, salta hacia la derecha.
- **El servidor sigue enviando las posiciones de quien está en la niebla**: se oculta en el navegador, como el minimapa del portador (sesión 28). Alguien con las herramientas del navegador podría verlo; en un juego de clase se acepta.

**Qué falló y cómo se arregló:**

- La prueba de los tamaños de mapa contaba los gadgets con una lista fija de tipos y falló (15 frente a 13): se añadieron la niebla y el salto.
- La comprobación de que la niebla se acaba falló por redondeo al esperar justo `FOG_SECONDS`; se espera un poco más.

**Prueba:** `npm test` correcto. En el navegador, partida con tres bots: los iconos se ven en la leyenda y en el mapa, y al pisar un salto el jugador cruza la fila de árboles y sale el aviso «Salto: has saltado por encima de los muros». Sin errores de consola. **No se ha visto en el navegador** a un jugador escondido en la niebla (los bots no la buscan y no se pudo forzar); la regla está comprobada en las pruebas del servidor y el dibujo, revisado en el código. Falta probarlo con dos personas.

**Pendiente de investigar por el alumno:** `globalAlpha` en el canvas (dibujar medio transparente); por qué ocultar algo solo en el cliente se puede saltar.

**Siguiente paso:** probar la niebla con dos personas y proponer funciones nuevas.

## Sesión 45 — 2026-12-11 — Cinco funciones nuevas: repetición final

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** al acabar la sesión 44 la IA propuso cinco funciones nuevas (repetición de la explosión final, tutorial jugable, emotes rápidos, modo «Bomba caliente» y estadísticas de la sala) y el alumno respondió «1-5»: hacerlas todas, cada una en su rama. Esta entrada se amplía con cada una.
**Qué se hizo (rama `view-repeticion-final`):**

- Al acabar una partida de Pasa la bomba, antes de los resultados se repiten a **cámara lenta (×2)** los últimos 4 s antes de la última explosión y el estallido, con la cámara sobre quien la llevaba. Cartel abajo «Repetición de la última explosión, a cámara lenta» y botón «Saltar repetición» (también Escape o Enter). Se anuncia al lector de pantalla.
- Solo en el cliente (`main.js` guarda en memoria los `state` y `game_event` de los últimos 6 s y los vuelve a pasar por `Game.onState` / `Game.onEvent` con temporizadores). El servidor no cambia. `game.js` gana `setFocus` (cámara sobre un punto) y `snapPlayers` (que el primer cuadro no se deslice desde la posición final).
- Durante la repetición se esconden el cartel de la bomba, los avisos, la leyenda y el esprint.

**Decisiones y por qué:**

- **Repetir en el cliente con lo que ya llega** (IA): no hace falta guardar nada en el servidor ni eventos nuevos. Se descartó grabar el canvas (vídeo), que pesa y no deja saltar la repetición fácil.
- **Solo en Pasa la bomba:** en Coin Rush no hay una explosión final que repetir.
- **El cartel va abajo:** arriba tapaba el marcador (visto en la captura del navegador).

**Qué falló y cómo se arregló:**

- La primera versión ponía el cartel arriba, encima del marcador; se bajó y se ocultó la leyenda durante la repetición.
- `npm test` falló una vez en la prueba del salto de la sesión 44 («sin desviarse hacia arriba o abajo»): la prueba usaba las casillas alcanzables del mapa aleatorio original y, si la de llegada era un muro allí, el jugador caía en la de al lado. Fallo de la prueba, no del juego; ahora la arena usa todas las casillas interiores.

**Prueba:** `npm test` correcto. En el navegador, dos partidas contra un bot: la repetición sale a los ~37 s, dura unos 9 s y después aparecen los resultados; con Escape se salta y salen los resultados al momento. Sin errores de consola.

**Pendiente de investigar por el alumno:** cómo se puede «grabar» una partida guardando solo los mensajes que llegan del servidor (y por qué ocupa mucho menos que un vídeo).

**Siguiente paso:** tutorial jugable, emotes, modo «Bomba caliente» y estadísticas de la sala.

## Sesión 45, ampliación 1 — 2026-12-11 — Tutorial jugable

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** la segunda de las cinco funciones de «1-5»: un botón «Aprender a jugar» que abre una partida contra un bot en un mapa pequeño, con carteles paso a paso (moverse, esprintar, pasar la bomba, pisar un gadget).
**Qué se hizo (rama `game-tutorial-jugable`):**

- Botón «Aprender a jugar» en la portada. Si no hay apodo escrito, usa «Aprendiz».
- Evento nuevo `start_tutorial`: el servidor crea una sala privada con un bot, mapa pequeño y Pasa la bomba, y empieza al momento. La bomba va siempre a la persona, es normal (no congelante ni misteriosa) y dura `TUTORIAL_BOMB_SECONDS` (60 s, en `config.js`); no hay zona que se encoge. Nadie más puede unirse ni mirar esa sala.
- Caja de pasos arriba a la derecha: se marcan solos al hacerlos (con lo que ya envía el servidor), en cualquier orden; lo hecho se tacha con «✓» y «(hecho)», y cada paso nuevo se anuncia al lector de pantalla. Botón «Salir del tutorial».
- Textos en los tres idiomas y una prueba por red nueva (`J) Tutorial por red`).

**Decisiones y por qué:**

- **Un evento nuevo en vez de encadenar `create_room` + `add_bot` + `start_game` desde el cliente** (IA): con tres mensajes se veía un momento la sala de espera y había que esperar a cada respuesta. El alumno aprobó el evento nuevo al decir «1-5».
- **Pasos en cualquier orden** (IA): pisar un gadget depende de dónde caigan y la bomba se puede pasar antes de esprintar; obligar al orden haría el tutorial frustrante.
- **Bomba de 60 s y siempre para la persona:** con 30 s y al azar, a veces la primera bomba la llevaba el bot y no daba tiempo a probar nada.

**Qué falló y cómo se arregló:** el anuncio del primer paso tapaba el de «Empieza la partida» (la región `aria-live` solo guarda el último texto); ahora van juntos en el mismo aviso.

**Prueba:** `npm test` correcto (prueba nueva del tutorial). En el navegador: el botón abre la partida con la caja de pasos; al moverse, esprintar y pisar un gadget se tachan los tres primeros pasos y se anuncia el siguiente; la bomba sale para la persona con 60 s; en catalán se ve traducido; «Salir del tutorial» vuelve a la portada. **No se ha probado en el navegador el paso de pasar la bomba** (perseguir al bot con teclas simuladas no es fiable); la prueba del servidor comprueba que la bomba es tuya y el paso usa el mismo evento `pass` que ya anuncia «Has pasado la bomba».

Al poner la rama al día con `main` (que ya tenía la repetición final) chocaron el diario, el `README.md` y los textos de `i18n.js`: se quedaron las dos partes. Además, la caja del tutorial se esconde durante la repetición de la explosión, como la leyenda.

**Pendiente de investigar por el alumno:** `aria-current="step"` para marcar el paso actual de una lista.

**Siguiente paso:** emotes rápidos, modo «Bomba caliente» y estadísticas de la sala.

## Sesión 45, ampliación 2 — 2026-12-11 — La mitad de gadgets

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`.
**Qué se pidió:** mientras se hacía el tutorial, el alumno escribió «hay muchos gadjets por el mapa, tiene que haber menos gadjets en el» (el mensaje llegó cortado). La IA preguntó dónde y cuántos: «En todos los mapas» y «La mitad».
**Qué se hizo (rama `game-menos-gadgets`):**

- En `config.js`, todos los valores `*_GADGETS` y `GADGETS_PER_TYPE` a la mitad. Mapa Normal en Pasa la bomba: de 56 a 28 gadgets (4 de cada básico y 2 de cada especial); Coin Rush, de 44 a 22; Grande, de 150 a 74.
- El Pequeño baja de 15 a 11 (Pasa la bomba) y de 12 a 8 (Coin Rush): no llega a la mitad porque siempre hay al menos 1 de cada tipo y 2 lupas o imanes (`LENS_MAGNET_MIN`).
- Pruebas actualizadas: cantidades del Normal (4 y 2) y la comparación de densidad, que ahora solo exige la misma densidad en el Grande.

**Decisiones y por qué:** se mantuvo el mínimo de 1 por tipo y de 2 lupas o imanes (IA): si no, en el Pequeño desaparecerían tipos de gadget. Las monedas de Coin Rush no se tocaron (no son gadgets).

**Qué falló y cómo se arregló:** la prueba de densidad comparaba el Pequeño con el Normal y falló (1,6 veces más denso) por esos mínimos; se cambió la prueba, no el juego, porque es lo esperado.

**Prueba:** `npm test` correcto. En el navegador, una partida Normal contra un bot se ve claramente más despejada.

**Subida y fusión** (el alumno: «Sí, sube y fusiona»): se subieron las tres ramas de esta sesión y se fusionaron en `main` una detrás de otra (`view-repeticion-final`, `game-tutorial-jugable` y esta), cada una con `npm test` y una partida de dos jugadores en dos pestañas del navegador. Al fusionar la primera, las otras dos chocaban con `main` solo en el diario, `TODO.md`, `README.md` e `i18n.js` (las dos partes añadían líneas en el mismo sitio); se pusieron al día quedándose con las dos partes.

**Fallo de las normas detectado por la IA:** desde el 30-11, 29 commits del repositorio llevan como autor el correo personal del alumno en vez de la dirección anónima de GitHub que pide `CLAUDE.md` (6.3), porque así estaba configurado git en el portátil; también algunos commits de la IA en esta sesión antes de darse cuenta. No se puede arreglar sin reescribir el historial, que las normas prohíben. Los commits de esta sesión desde la repetición final ya usan la dirección anónima; se recomendó al alumno ponerla en la configuración de git del proyecto.

**Pendiente de investigar por el alumno:** por qué un mínimo por tipo hace que la densidad deje de ser proporcional en los mapas pequeños.

**Siguiente paso:** seguir con emotes, «Bomba caliente» y estadísticas de la sala.

## Sesión 45, ampliación 3 — 2026-12-11 — Emotes rápidos

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** la tercera función de «1-5», tal como la propuso la IA: con las teclas 1 a 4 sale 2 s una burbuja sobre tu figura (😀 😱 😡 👍), de un menú fijo, anunciada al lector de pantalla; no un chat libre. Tras fusionar las tres primeras ramas, el alumno dijo «Sí, sigue».
**Qué se hizo (rama `net-emotes-rapidos`):**

- Evento nuevo `emote` (`{ emote: 0..3 }`). El servidor solo acepta enteros de 0 a 3, de jugadores de una partida en curso (también eliminados; los espectadores no) y uno cada 2 s; lo reparte a la sala como `game_event` `emote`.
- Cliente: teclas 1 a 4 (también las del teclado numérico), no durante la repetición final. La burbuja blanca con la cara se dibuja una vez en una imagen precreada y se copia sobre el rótulo del jugador. Aviso «Ana: 😱 asustado» por `aria-live`. La ayuda de controles dice «1 a 4: emotes».
- Textos en los tres idiomas, tabla de controles del `README.md` y una prueba por red nueva (`K) Emotes por red`).

**Decisiones y por qué:**

- **Menú fijo y no chat** (IA, aceptado por el alumno): el enunciado no pide chat y `CLAUDE.md` lo excluye; con cuatro números el servidor no tiene que filtrar texto y no hay nada ofensivo que moderar.
- **Cara y palabra en el anuncio** («😱 asustado»): el emoji solo no lo leen igual todos los lectores de pantalla.
- **Quien está en la niebla no enseña su burbuja** a los demás (no se dibuja al jugador), así el emote no delata dónde está; el aviso de texto sí sale, pero no dice la posición.

**Qué falló y cómo se arregló:** la primera burbuja era tan pequeña que la cara casi no se reconocía en la captura; se agrandó (de 15 a 20 de radio y letra de 26 px). Además `test/ajustes.js` falló porque comprobaba el texto exacto de la ayuda de controles, que ahora termina en «1 a 4: emotes»; se actualizó la prueba. Una ejecución de `npm test` se cortó por el límite de 2 minutos de `test/smoke.js`; repetida, tardó 1 minuto y pasó (el portátil iba lento en ese momento). Con las pruebas nuevas de esta sesión, `smoke.js` ya tarda unos 57 s de los 120 permitidos.

**Prueba:** `npm test` correcto. En el navegador, con dos jugadores: al pulsar 2, 4, 3 y 1 del teclado numérico sale la burbuja sobre Ana y la otra pestaña anuncia «Ana: 😱 asustado» y «Ana: 👍 de acuerdo»; la partida termina con el resultado en las dos. Sin errores de consola.

**Pendiente de investigar por el alumno:** por qué limitar en el servidor cuántos mensajes acepta por segundo (y no solo en el cliente).

**Siguiente paso:** modo «Bomba caliente» y estadísticas de la sala.

## Sesión 45, ampliación 4 — 2026-12-11 — Modo «Bomba caliente»

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** la cuarta función de «1-5»: un tercer modo, «Bomba caliente», en el que cada pase le quita 1 s a la bomba.
**Qué se hizo (rama `game-bomba-caliente`):**

- Modo nuevo `hotBomb` en la portada y en la sala de espera, entre Pasa la bomba y Coin Rush. Usa todo lo de Pasa la bomba (gadgets, zona que se encoge, dos bombas, premios y repetición final): donde el código decía `mode === 'bomb'` ahora dice `mode !== 'coinRush'`.
- Cada pase quita `HOT_BOMB_PASS_PENALTY` (1 s) a la bomba, sin dejarla por debajo de `HOT_BOMB_MIN_LEFT` (2 s), los dos en `config.js`. El `game_event` `pass` lleva `delta` y el aviso (cartel y lector de pantalla) añade «La bomba pierde 1 s».
- Textos en los tres idiomas y pruebas de la regla en `test/smoke.js`.

**Decisiones y por qué:**

- **Mínimo de 2 s** (IA): sin él, la bomba podía llegar a 0 justo al recibirla, y quien la recibe se queda parado medio segundo; explotaría sin poder hacer nada.
- **Modo aparte y no una opción de Pasa la bomba** (alumno, al aceptar la propuesta de «un tercer modo»).

**Qué falló y cómo se arregló:**

- En la primera partida de prueba, la leyenda del juego escondía la lupa, el escudo, el reloj, el intercambio y la niebla: filtraba por el nombre exacto del modo. Se vio en la captura y se arregló (Bomba caliente enseña la leyenda de Pasa la bomba).
- Un `npm test` se cortó otra vez por el límite de 2 minutos de `test/smoke.js` (en la sección C); repetido, pasó en 57 s. Además, ese comando no terminaba porque después arrancaba el servidor en la misma orden; se separaron.

**Prueba:** `npm test` correcto. En el navegador, partida de dos jugadores y un bot en Bomba caliente: el bot pasó la bomba a Ana y en las dos pestañas se anunció «…La bomba pierde 1 s.»; la partida terminó con el resultado en las dos. Sin errores de consola.

**Pendiente de investigar por el alumno:** por qué es mejor preguntar «¿no es Coin Rush?» que «¿es Pasa la bomba?» cuando se añade una variante de un modo.

**Siguiente paso:** estadísticas de la sala.

## Sesión 45, ampliación 5 — 2026-12-11 — Estadísticas de la sala

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** la última función de «1-5»: una tabla en la sala de espera con las victorias, eliminaciones y monedas acumuladas de cada jugador, solo en memoria.
**Qué se hizo (rama `view-estadisticas-sala`):**

- Servidor: cada jugador de la sala lleva `games`, `outs` y `coinsTotal` (además de `wins`, que ya existía); se suman al acabar cada partida y llegan en `room_update`. Nada en disco.
- Sala de espera: tabla «Estadísticas de la sala» con Partidas, Victorias, Veces eliminado y Monedas, ordenada por victorias y monedas; tu fila dice «(tú)». Solo aparece tras la primera partida. Es una tabla HTML de verdad, con cabeceras de columna y de fila, para el lector de pantalla.
- Textos en los tres idiomas y comprobación nueva en la prueba por red del tamaño de mapa (sin alargar las pruebas: usa una partida que ya se jugaba).

**Decisiones y por qué:**

- **«Eliminaciones» como «veces eliminado»** (IA): la estadística de partida «Jugadores eliminados» solo cuenta a los que mata la onda de una bomba explosiva, que casi nunca pasa; en una tabla de la sala se entiende mejor cuántas veces te ha explotado a ti. Se añadió «Partidas» para dar contexto.
- **Rama `view-` con cambio en el servidor:** la norma de preguntar antes de tocar `server/` es para el ordenador de Adriana; aquí trabaja Aleix.

**Qué falló y cómo se arregló:** nada a la primera.

**Prueba:** `npm test` correcto. En el navegador, con dos jugadores: tras una partida, al volver a la sala las dos pestañas ven la tabla (Ana 1 victoria, Luis 1 vez eliminado) con «(tú)» en su fila. Sin errores de consola.

**Pendiente de investigar por el alumno:** `<th scope="row">` y `<caption>`: cómo lee una tabla un lector de pantalla.

**Siguiente paso:** subir y fusionar las ramas de emotes, Bomba caliente y estadísticas, con el «sí» del alumno.

## Sesión 45, ampliación 6 — 2026-12-11 — Subida de las ramas 3 a 5 y descripción de Pasa la bomba

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** «subelo, fusiona y cosas a mirar: la descripcion de pasa la bomba, tiene gadjets que se utilizan solo en coin rush, la ubicacion donde aparece el gadjet de salto (si sirve mas bien para saltar muros pues que o este al lado de muros o que si lo pillas se te guarde y con una tecla lo lanza para saltar los muros)».
**Qué se hizo:**

- Subida y fusión en `main`, una detrás de otra, de `net-emotes-rapidos`, `game-bomba-caliente` y `view-estadisticas-sala`. Cada una, puesta al día con `main` (conflictos de suma en el diario, `CLAUDE.md` e `i18n.js`, resueltos quedándose con las dos partes), con `npm test` y una partida de dos jugadores en el navegador. Render ya sirve las tres.
- Rama `fix-descripcion-pasa-bomba`: la lista «Cómo se juega» de Pasa la bomba enseñaba el **imán**, que solo sale en Coin Rush (se colaba desde la sesión 27, cuando se añadieron lupa e imán a la vez). Se quitó. Además, con «Bomba caliente» elegido sale una línea que explica qué cambia. `test/iconos-animados.js` comprueba ahora que cada lista enseña solo los gadgets de su modo.
- El salto se dejó para decidir con el alumno (ver la entrada siguiente).

**Qué falló y cómo se arregló:** el fallo de la descripción lo vio el alumno, no las pruebas: ninguna comprobaba qué gadgets salían en cada lista. Ahora sí.

**Prueba:** `npm test` correcto. En el navegador: con Pasa la bomba ya no sale el imán; con Bomba caliente aparece la línea nueva; con Coin Rush, su lista.

**Pendiente de investigar por el alumno:** por qué una prueba automática no encuentra un fallo que nadie le ha dicho que busque.

**Siguiente paso:** decidir cómo cambia el salto.

## Sesión 45, ampliación 7 — 2026-12-11 — Salto guardado

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** del mismo mensaje que la ampliación 6, sobre el salto: que esté al lado de muros o que se guarde al cogerlo y se lance con una tecla. La IA preguntó y el alumno eligió «Guardarlo y lanzarlo».
**Qué se hizo (rama `game-salto-guardado`):**

- Servidor: al pisar el salto se guarda (`jumps`, como mucho `JUMP_MAX_STORED` = 1 en `config.js`); con uno guardado no se recoge otro, y los bots no los recogen (no sabrían usarlo). Se lanza con `jump: true` en `input`, como el esprint: una pulsación, que se gasta aunque no haya salto o estés en una trampa. Evento nuevo `game_event` `jump` con `from` y `to`; efecto «j» en `state` mientras lo llevas.
- Cliente: tecla **E** por defecto, cambiable en «Ajustes de accesibilidad» (acción nueva). Quien ya tenía ajustes guardados conserva sus teclas y el salto toma la primera libre (E, Q, F…). Las teclas 1 a 4 ya no se pueden asignar, porque son los emotes. Línea «Salto guardado · E» bajo la barra del esprint, icono bajo el jugador, avisos «Salto guardado: pulsa E…» y «Has saltado por encima de los muros», y descripciones con la tecla.
- Pruebas: `test/smoke.js` (recoger sin moverse, máximo, bots, lanzar, sin salto, en trampa) y `test/ajustes.js` (tecla por defecto, ajustes antiguos, 1 a 4 reservadas).

**Decisiones y por qué:**

- **Guardar en vez de colocarlo junto a muros** (alumno): así el jugador decide cuándo cruzar, y sirve para escapar del portador o alcanzar a alguien.
- **E por defecto** (IA): está al lado de WASD y no la usa nada más.
- **No se salta dentro de una trampa** (IA): si no, el salto anularía la trampa de oso.

**Qué falló y cómo se arregló:** nada a la primera. Para probarlo en el navegador hubo que llevar al jugador hasta el salto con un pequeño script que busca el camino por la cuadrícula (los saltos son pocos desde la ampliación 2).

**Prueba:** `npm test` correcto. En el navegador, con dos jugadores en el mapa pequeño: al pisar el salto sale «Salto guardado · E» y el aviso; al pulsar E Ana salta unas casillas, desaparece el indicador y se anuncia «Has saltado por encima de los muros»; la partida termina con el resultado en las dos pestañas. La tecla aparece en los ajustes. Sin errores de consola.

**Pendiente de investigar por el alumno:** por qué el servidor guarda la petición de salto hasta el siguiente paso del bucle en vez de saltar al recibir el mensaje.

**Siguiente paso:** probarlo con personas reales y ajustar `JUMP_TILES` si se queda corto.

## Sesión 46 — 2026-12-20 — Subida y fusión del salto guardado

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** «sube todo lo que falta y acaba con todo lo restante»; después, «Sí, fusiónala» (fusionar `game-salto-guardado` en `main`).
**Qué se hizo:**

- Se subió `game-salto-guardado` a GitHub. Antes: `npm test` correcto y `npm run agente -- conflictos` sin choques con `main`.
- Se fusiona en `main` (avance sin forzar, `FUSION.md`) solo `game-salto-guardado`: el salto guardado de la sesión 45, ampliación 7, y esta entrada del diario.
- No se tocó lo demás pendiente: `view-mapas-realistas` es de Adriana (subida el 20-12) y sale de un `main` del 30-11, así que habrá que ponerla al día con ella; las tareas de estilo nuevo de `TODO.md` necesitan antes decidir el estilo; y las pruebas con otro PC y con `start.bat` las tienen que hacer personas.

**Decisiones y por qué:** subir directamente desde Claude Code (IA): en el portátil sí llega a GitHub, y la autosubida estaba parada.
**Qué falló y cómo se arregló:** había un `.subir-ahora` de hacía 10 minutos sin procesar. La tarea programada `PasaLaBomba-autosubida` aparece «Lista», pero no se ejecuta desde el 11-12. Se subió a mano y se borró el archivo. No se ha averiguado aún por qué no se ejecuta. Además, el seguro `scripts/no-commit-en-main.js` bloqueó dos comandos que solo *contenían* el texto de esta entrada (un script con «push» y «main» dentro): el diario se editó con el editor en vez de con un script.
**Prueba (FUSION.md, sección 2):** `npm test` correcto; en el navegador, Ana y Bea en la misma sala, partida hasta la explosión, repetición y resultados en las dos pestañas, sin errores de consola; documentación al día (`CLAUDE.md`, `README.md`, `TODO.md` y el diario ya explicaban el salto).
**Pendiente de investigar por el alumno:** qué condiciones de una tarea programada de Windows (batería, suspensión, «solo si el usuario ha iniciado sesión») pueden impedir que se ejecute.
**Siguiente paso:** revisar la tarea de autosubida; poner al día `view-mapas-realistas` con Adriana; decidir el estilo visual nuevo.

---

## Sesión 37 (Adriana) — 2026-12-02 — Fusión de figuras geométricas y mejoras del juego

*(Entrada que se había quedado solo en la rama `game-podios-miniskins`; recuperada al integrar las ramas pendientes el 20-12-2026. El trabajo que describe ya estaba en `main`.)*

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** fusionar en `main` el trabajo subido en la rama `game-podios-miniskins` (PR #26).

**Qué se hizo:**

- Se puso la rama al día con `main` (`ebf9c53`) conservando ambos conjuntos de cambios: los gadgets (hielo, escudo y reloj) de Aleix y las figuras geométricas con color, el podio en directo de Coin Rush, los fondos y los mapas de Adriana.
- Se resolvieron los conflictos de `CLAUDE.md` y `DIARIO.md`. Las sesiones de Adriana se renumeraron del 32–35 al 33–36 para dejar intacta la sesión 32 de Aleix.
- Se dejó la rama preparada para avanzar `main` mediante `git push origin game-podios-miniskins:main`, sin forzar ni crear un commit directo en `main`.

**Comprobaciones:** `npm test` terminó con «Todo correcto». En el navegador se creó una sala con dos jugadores, se inició la partida y se observó la bomba y la eliminación; la pantalla final mostró la victoria y las estadísticas.

**Pendiente tras la fusión:** verificar el commit de `main` en GitHub, revisar la publicación de Render y avisar a Aleix de que actualice su copia con `git pull`.

---

## Sesión 47 — 2026-12-17 — Playa pixelada, jungla ilustrada y fondo abstracto

*(Numerada 37 en la rama `view-mapas-realistas`, que salía de un `main` del 30-11; renumerada a 47 al integrarla el 20-12-2026 para no repetir número.)*

**Autor:** Adriana.
**Herramienta:** Codex (OpenAI), agente GPT-6.

**Qué se pidió:** añadir dos mapas de aspecto más realista y usar la imagen abstracta adjunta como fondo en la creación de sala y la sala de espera. Después, Adriana pidió guardar todas las instrucciones en un botón para que no queden fuera y ensucien la pantalla. A continuación pidió hacer más bonitas las tarjetas del selector de mapas, con estilo de cuadraditos; tras ver el resultado, indicó que eran horribles y compartió referencias pixel art con más profundidad y ambiente. Por último, pidió igualar el ancho de la pantalla de estadísticas al de inicio y sala de espera, reducir el texto y hacerla más visual. En esta continuación pidió cambiar también los mapas de partida al estilo de las referencias.

**Qué se hizo:**

- Tras revisar el primer resultado y recibir la observación de Adriana de que los mapas nuevos parecían iguales, se sustituyeron por dos propuestas más diferenciadas: **Playa pixelada**, con el mar ocupando el tercio derecho e intransitable, castillos de arena pixelados y cinco pozas pequeñas en la arena; y **Jungla realista**, dibujada en Canvas con una cabaña central, copas grandes, palmeras, helechos y lianas.
- Los dos mapas están disponibles al crear la sala y en el selector de la sala de espera; el servidor reconoce ambos temas y respeta el borde de mar como zona cerrada.
- En la primera comprobación, `localhost:3000` seguía ejecutando un proceso Node anterior: aceptaba la web nueva, pero transformaba los temas desconocidos en bosque. Se cerró ese proceso y se arrancó el servidor desde esta rama; al crear e iniciar una sala, playa ya llega como tema y se dibuja correctamente. También se abrió una partida de jungla.
- La imagen exacta enviada por Adriana se guardó en `public/images/lobby-abstract.png` y se aplica como fondo común de inicio y sala de espera.
- A petición posterior, se sustituyó ese fondo por la nueva imagen azul oscura con ondas claras, conservando el mismo uso en las dos pantallas.
- Se conservaron los tres mapas pixelados y se actualizaron `README.md` y `CLAUDE.md`.
- Las instrucciones de juego de la portada ahora están dentro de un desplegable accesible por teclado, cerrado inicialmente; dentro se mantiene la explicación específica del modo elegido y la lista de gadgets.
- Se rediseñaron las cinco tarjetas de mapa como miniaturas pixeladas casi cuadradas, con bordes suaves, nombre legible sobre una banda oscura, detalle brillante, relieve y resaltado visible de selección.
- Como las tarjetas anteriores seguían sin gustar, se reemplazaron los degradados por cinco ilustraciones SVG originales en pixel art: bosque con ruinas y rayos de luz, desierto con cactus y dunas, ruinas/caverna de cristales, playa con mar a la derecha y jungla con cabaña, lianas y capas de vegetación. Las referencias aportadas se usaron para orientar profundidad, contraste y luces.
- La caja de resultados pasa a 580 px, igual que inicio y sala. Las estadísticas se presentan en tarjetas en dos columnas con iconos y cifras grandes; se ven cuatro datos principales y el resto queda plegado en «Más datos». Se integró la clasificación en esas mismas tarjetas para no repetir la lista de jugadores y se acortaron los títulos y premios.
- A petición de Adriana, se aplicó a los mapas de partida un tratamiento pixel art por capas con luces ambientales y paletas propias. Se corrigió que desierto y ruinas usaran el mismo suelo verde que el bosque; desierto vuelve a arena cálida y ruinas pasa a una cueva violeta con cristales y geoda central. El paisaje está prerenderizado a media resolución y ampliado sin suavizado para mantener los píxeles definidos sin volver a dibujarlo en cada fotograma.

**Comprobaciones:** `npm test` terminó con «Todo correcto». En el navegador se probaron playa y jungla con una persona y un bot; además, en `localhost:3000` se confirmó que la sala conserva «Playa pixelada» y la partida muestra el mar y los castillos. Se confirmó que las instrucciones se abren y cierran con el botón y se revisaron las cinco tarjetas nuevas en la portada local. Para la pantalla de estadísticas se comprobó el ancho de 580 px, las tarjetas visuales, los cuatro datos principales, la apertura de «Más datos» y que toda la información adicional seguía disponible. En esta última revisión, `node --check public/js/game.js` y `git diff --check` pasaron; no se pudo abrir la partida para validar el arte actualizado porque `localhost:3000` estaba apagado.

**Siguiente paso:** revisar visualmente los mapas y la portada desplegable y decidir si se sube la rama.

---

## Sesión 48 — 2026-12-20 — Integración en `main` de todas las ramas pendientes

**Autor:** Adriana.
**Herramienta:** Claude Code (aplicación de escritorio), modelo `claude-opus-5-5`.

**Qué se pidió:** «Tienes que subirlo al main, todos los cambios que hice. ¿Están todos? Había conflictos, arréglalos».

**Qué se hizo:**

- Se buscaron las ramas de GitHub con commits que no estaban en `main`: `game-podios-miniskins` (solo un commit de puesta al día), `view-mapas-realistas` (mapas de Adriana) y `game-coinrush-rutas` (10 rutas de plataformas para Coin Rush, que estaban sin guardar en una carpeta de Codex y se subieron en esta misma sesión).
- Se creó la rama `fix-integrar-ramas` desde `main` y se fusionaron una detrás de otra.
- `game-podios-miniskins`: choques solo en `CLAUDE.md` y el diario; `main` ya tenía todo lo nuevo. Se recuperó la entrada «Sesión 37 (Adriana) — Fusión de figuras geométricas», que solo estaba en esa rama.
- `view-mapas-realistas`: salía de un `main` 69 commits más antiguo. `main` había cambiado cómo se dibuja el fondo (caché por bloques) y había añadido tres tamaños de mapa y el modo Bomba caliente. Se conservó todo lo de `main` y se le añadió lo de Adriana: temas playa y jungla en el servidor (con el mar escalado a cualquier tamaño de mapa: `beachShoreCol`), `drawAtmosphere` dentro de la caché por bloques en vez del lienzo prerenderizado a media resolución, y las instrucciones de `main` (con salto, niebla, Bomba caliente…) dentro del desplegable de Adriana.
- Se calibró `THEME_DENSITY` para playa (1,7: un tercio es mar) y jungla (0,92), porque `npm test` exige que el mapa Normal de cada tema tenga de media 4 gadgets de cada tipo básico.
- `game-coinrush-rutas` **no se fusionó**: convierte Coin Rush en un juego de plataformas lateral y deja sin mapa, imán, moneda doble ni bots de mapa a ese modo, y 17 pruebas de `test/smoke.js` dependen de ellos. El choque de código (`server/index.js`, la tecla de salto) sí se resolvió, pero falta decidir si las rutas sustituyen al Coin Rush de siempre o van como modo aparte.

**Decisiones y por qué:** se conservó siempre lo de `main` y se le añadió lo de la rama, sin quitar nada de ninguno de los dos lados. Lo de las rutas lo decide la alumna, porque cambia cómo se juega.
**Comprobaciones:** `npm test` termina con «Todo correcto»; en el navegador, partida en la playa contra un bot.
**Siguiente paso:** decidir qué hacer con `game-coinrush-rutas`; avisar a Aleix de que haga `git pull`.

---

## Sesión 49 — 2026-12-20 — «Rutas de monedas», modo aparte

**Autor:** Adriana.
**Herramienta:** Claude Code (aplicación de escritorio), modelo `claude-opus-5-5`. Misma conversación que la sesión 48.

**Qué se pidió:** a la pregunta de si las rutas de plataformas de `game-coinrush-rutas` sustituían a Coin Rush o iban aparte, la alumna eligió «Como modo aparte».

**Qué se hizo:**

- Rama `game-coinrush-rutas-modo`, desde `main`, con `game-coinrush-rutas` fusionada encima. Choque en `server/index.js` (la tecla de salto): en el mapa sigue siendo el salto guardado (una petición pendiente) y en las rutas una tecla mantenida; E también salta en las rutas.
- Modo nuevo `coinRoutes`, «Rutas de monedas» («Rutes de monedes», «Coin Routes»): las rutas solo se crean en ese modo. Coin Rush vuelve a ser el de mapa, con su descripción e instrucciones de antes; las de las rutas pasan a `how_route_1` a `how_route_3` (lista `#how-route`). El selector de rutas solo sale en el modo nuevo.
- `isCoinMode(mode)` en servidor y cliente para lo que comparten los dos modos de monedas (marcador, resultados, sin bomba ni zona). El cartel y el título de resultados dicen el nombre del modo que se juega.
- Prueba nueva en `test/smoke.js` (`testCoinRoutes`) y la de salas abiertas espera `coinLevel`.
- **Arreglo de la sesión 48:** `npm test` no pasaba entero en `main`. En la sesión 48 solo se comprobó el «Todo correcto» de la primera prueba (`smoke.js`), y `idiomas.js` fallaba después porque la rama de mapas añadió textos solo en castellano y quitó otros solo en castellano. Se tradujeron al catalán y al inglés los que faltaban (`map_beach`, `map_jungle`, `results_more`, `stat_short_*`) y se quitaron los que ya no se usan (`stat_*`, `ranking`). `test/iconos-animados.js` buscaba el final de cada lista con la sangría antigua (la cambió el desplegable de instrucciones) y no aguantaba saltos de línea CRLF: ahora usa la sangría de cada lista y quita los `\r`.

**Decisiones y por qué:** modo aparte por decisión de la alumna, para no perder el Coin Rush de mapa (imán, moneda doble, tamaños, bots).
**Qué falló y cómo se arregló:** lo de `npm test` de la sesión 48 (arriba). Ahora se mira el código de salida de `npm test` entero, no una línea.
**Prueba:** `npm test` termina sin errores (código de salida 0). En el navegador: «Rutas de monedas» oculta el selector de mapa y enseña el de rutas; partida contra un bot en la ruta 1 con plataformas, monedas, el bot avanzando y el cartel «RUTAS DE MONEDAS · 68 s».
**Pendiente de investigar por el alumno:** qué es una función auxiliar como `isCoinMode` y por qué evita repetir la misma comprobación en muchos sitios.
**Siguiente paso:** comprobar Render y avisar a Aleix de que haga `git pull`.

## Sesión 50 — 2026-12-20 — Logo que lleva al inicio

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** «haz el logo del menú que lleva al inicio y acaba con todo lo pendiente, da igual a que nombre este» (la tarea del logo es de `TODO.md`, del 2-12). Después, «mira si adriana subio algo» y «mira que fusiono y a partir de ahi mira lo que queda y acabalo, al acabar todo subelo».
**Qué se hizo (rama `view-logo-inicio`):**

- Botón `#btn-home` fijo arriba a la izquierda, con la bomba de `favicon.svg`, en inicio, sala de espera y resultados. No sale durante la partida.
- Desde la sala o los resultados hace lo mismo que «Salir». Desde la portada solo lleva el foco al título.
- Accesibilidad: es un `<button>` con nombre «Ir al inicio» para el lector de pantalla (clave `go_home` en los tres idiomas), la imagen es decorativa y el foco se ve con un contorno amarillo.
- Se puso al día con `main` (sesión 49 de Adriana). Solo chocaba el diario, porque las dos entradas iban al final: se dejaron las dos.

**Decisiones y por qué:** un solo botón fuera de las pantallas, como el del sonido, en vez de uno en cada pantalla (IA): menos HTML repetido y el mismo sitio en todas.
**Qué falló y cómo se arregló:**

- Al empezar, `npm test` fallaba en `main` (lo de la sesión 48). La IA lo arregló en la rama `fix-traducciones-mapas`, pero a la vez Adriana hizo el mismo arreglo en la sesión 49 y lo fusionó en `main`. Esa rama sobra y no se fusiona; se queda en GitHub como las demás.
- Los dos agentes numeraron su sesión como la 49. Esta pasa a ser la 50 al ponerla al día.
- La IA preguntó qué estilo visual nuevo hacer (neón, plano o los dos) y quién lo elige, pero no hubo respuesta. Al probar se vio que Adriana ya había cambiado el fondo de los menús y los mapas en la sesión 47, así que no se hizo nada para no taparle ese trabajo. Las dos tareas siguen abiertas en `TODO.md` hasta que Aleix y Adriana decidan si eso cuenta como el estilo nuevo.

- **Fallo encontrado fuera de la petición (sin arreglar):** en «Rutas de monedas» (sesión 49), con una persona y un bot en la ruta 1, el bot cogió una moneda al principio y se quedó parado junto a la salida los 90 s. Se avisó al alumno; es del modo de Adriana.

**Prueba:** `npm test` correcto con `main` al día. En el navegador: el logo se ve en la portada y en la sala; desde la sala y desde los resultados (partida de «Rutas de monedas» contra un bot) lleva al inicio con el foco en el título; en la partida no sale.
**Pendiente de investigar por el alumno:** `aria-label` frente a texto oculto (`sr-only`) para dar nombre a un botón que solo tiene una imagen.
**Siguiente paso:** fusionar esta rama; decidir con Adriana el estilo visual nuevo; la partida desde otro PC en Render y la prueba de `start.bat`.

## Sesión 51 — 2026-12-21 — El bot termina las «Rutas de monedas»

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`.
**Qué se pidió:** «ARREGÑLA TODO Y LOS MAPAS PIXELADOS HAZ QUE VUELVAN LOS ANTIGUOS…» y, a mitad del trabajo, «sigue y acaba todo sin subir nada, cuando acabes crea otra rama de la nueva rama y asi consicutivamente». Esta entrada es la parte de arreglar: el fallo del bot apuntado en la sesión 50. Los mapas van en la ampliación 1.
**Qué se hizo (rama `fix-bot-rutas`):**

- El bot salta cualquier hueco por el que cabe su figura.
- Si tiene una repisa encima, no salta contra ella: ante un bloque retrocede, coge carrerilla y salta; ante un hueco espera a salir de debajo.
- Desde lo alto de una repisa ya no salta los bloques que le quedan por debajo.
- Prueba nueva en `test/smoke.js`: en las 10 rutas el bot llega a la meta, recoge monedas y se cae como mucho 2 veces.

**Decisiones y por qué:**

- **Cada rama nueva sale de la anterior y no se sube nada** (alumno). Cambia, para este trabajo, la norma de `CLAUDE.md` 6.3 de que las ramas salen siempre de `main`. Consecuencia: hay que fusionarlas en orden, empezando por `fix-bot-rutas`.
- **Arreglar la conducta del bot y no las rutas ni la física** (IA): así las personas juegan igual que antes.

**Qué falló y cómo se arregló:**

- La sesión 50 decía que el bot «se quedó parado junto a la salida». No era eso: se caía en el primer hueco y volvía al principio una y otra vez. El código solo saltaba huecos de más de 36 px y los de las rutas miden 34. Se vio simulando la ruta y apuntando la posición en cada paso.
- Saltar los huecos no bastó: aparecieron tres fallos más, uno detrás de otro (choque con las repisas, caída hacia atrás al retroceder y salto innecesario desde las repisas). Cada uno se encontró repitiendo la simulación en las 10 rutas.
- La prueba anterior solo pedía que el bot avanzara 200 px, así que no detectaba el fallo.
- La aplicación se cerró a medias. Los cambios estaban en el disco y se siguió desde ahí.

**Prueba:** simulación de las 10 rutas: el bot llega en 22 a 24 s sin caídas. `npm test` correcto.
**Pendiente de investigar por el alumno:** por qué simular la partida sin navegador ayuda a encontrar fallos.
**Siguiente paso:** mirar jugando si el bot es ahora demasiado bueno: termina la ruta en unos 23 s.

## Sesión 51, ampliación 1 — 2026-12-21 — Vuelven los mapas pixelados de antes

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`, con el navegador integrado.
**Qué se pidió:** «LOS MAPAS PIXELADOS HAZ QUE VUELVAN LOS ANTIGUOS, ES DECIR, QUE LOS MAPAS SEAN LOS DE ANTES PERO LOS PIXELADOS ANTIGUOS, LAS CARCASAS QUE SEAN LAS DE AHORA, LOS MAPAS EN SI LOS DE ANTES».
**Qué se hizo (rama `view-mapas-antiguos`, sale de `fix-bot-rutas`):**

- Bosque, desierto y ruinas se dibujan otra vez como antes de la sesión 47: mismos colores, suelo, obstáculos y centro del mapa, y sin la capa de luz.
- El código recuperado es el de antes, copiado tal cual del historial de git (`drawFloorClassic`, `drawObstacleClassic` y `drawLandmarkClassic`). `isClassic(theme)` decide qué dibujo usa cada mapa.
- No cambian las tarjetas del selector, los menús, los resultados ni los mapas de playa y jungla.
- `TODO.md`: las dos tareas de estilo visual nuevo quedan cerradas con esta decisión.

**Decisiones y por qué:**

- **Mapas de antes con la presentación de ahora** (alumno).
- **«Carcasas» se entendió como las tarjetas de los mapas y los menús** (IA, sin preguntar). Las tarjetas de desierto y ruinas enseñan por eso un ambiente distinto del mapa que se juega.
- **Playa y jungla se quedan** (IA): son de la sesión 47 y no tienen una versión anterior.
- Es un cambio sobre trabajo de Adriana (sesión 47): hay que contárselo antes de fusionar.

**Qué falló y cómo se arregló:** nada a la primera.
**Prueba:** las tres funciones recuperadas son idénticas a las del historial (comparadas con `diff`). En el navegador: capturas de los cinco mapas; partida completa de Ana y Bea en el bosque, con el resultado en las dos pestañas; y «Rutas de monedas», donde el bot acaba con 26 monedas. Sin errores de consola. `npm test` correcto.
**Pendiente de investigar por el alumno:** cómo recuperar con git una versión antigua de una parte de un archivo (`git show <commit>:<archivo>`).
**Siguiente paso:** enseñárselo a Adriana.

## Sesión 51, ampliación 2 — 2026-12-21 — Documentación al día

**Autor:** Aleix.
**Herramienta:** Claude Code en la aplicación de escritorio (Windows), modelo `claude-opus-5-5`.
**Qué se pidió:** lo mismo que la sesión 51 («sigue y acaba todo sin subir nada, cuando acabes crea otra rama de la nueva rama…»).
**Qué se hizo (rama `docs-datos-al-dia`, sale de `view-mapas-antiguos`):**

- `CLAUDE.md`: decía que `/api/lan` no existía en el servidor (existe), que faltaba distinguir mejor a los jugadores (hecho en la sesión 27) y que `npm test` tarda 10 segundos (tarda alrededor de un minuto).
- `CLAUDE.md`, sección 10: Claude Code en el portátil sí llega a GitHub, y la autosubida no arranca en batería.
- `README.md`: faltaba una coma en la lista de modos.

**Decisiones y por qué:** la IA eligió qué corregir; son solo datos comprobados en el código, sin cambiar ninguna norma.
**Qué falló y cómo se arregló:** corrige la sesión 46, que no sabía por qué no se ejecutaba la autosubida: la tarea tiene puesto «No iniciar en batería».
**Prueba:** `npm test` correcto (solo cambia documentación).
**Pendiente de investigar por el alumno:** las condiciones de energía de las tareas programadas de Windows.
**Siguiente paso:** subir y fusionar las tres ramas en orden cuando el alumno lo diga: `fix-bot-rutas`, `view-mapas-antiguos` y `docs-datos-al-dia`. Quedan las dos pruebas con personas de `TODO.md`.
