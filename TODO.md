# TODO.md — Ajustes pendientes

Lista de lo que queda por hacer en **Pasa la bomba**. Se amplía desde una conversación de Claude dedicada solo a apuntar ajustes, y recoge también los pendientes que había repartidos por `DIARIO.md` y `CLAUDE.md` (sesiones 4, 5, 12, 14 y 28).

**Cómo se usa** (cualquier agente: Claude, Codex u otro):

- Al empezar una sesión, mira si lo que te piden está aquí y en qué rama tendría que ir.
- Al terminar una tarea de la lista, márcala con `[x]` y la sesión del diario donde se hizo, en la misma rama y el mismo commit. No la borres: así se ve en la presentación qué se pidió y cuándo se hizo.
- Cada tarea va en su propia rama con el prefijo de su sección (`CLAUDE.md`, sección 6.3).
- Reparto (sesión 12): **Adriana** hace estética y usabilidad (`view-`) y **Aleix** jugabilidad (`game-`). Lo demás está sin asignar.
- Entrega hacia el **2-12-2026**: lo que no sea necesario para entregar va detrás.

## Estética y usabilidad (`view-`, Adriana)

- [x] **Estilo visual nuevo: fondo.** *(Decidido por Aleix en la sesión 51, ampliación 1: no hay estilo nuevo en los mapas; bosque, desierto y ruinas vuelven al pixel art de antes.)* Cambiar el fondo del juego (hoy, el paisaje de bosque pixelado de la sesión 34) por el del estilo nuevo. *(Pedido el 2-12.)* Antes hay que decidir *(sesión 50: sin decidir; Adriana ya cambió el fondo de menús y mapas en la sesión 47, mirad si eso cuenta como el estilo nuevo)*:
  - **Qué estilo**, o qué dos estilos, que sustituyan o acompañen al pixel art. Ideas que salieron en la conversación del 2-12: plano vectorial (*flat*), neón/synthwave, cuaderno dibujado a mano, plano de arquitecto (*blueprint*) y papel recortado. La IA recomendó *flat* y neón: son los más distintos entre sí y del pixel art, y los más fáciles de dibujar bien con código.
  - **Quién lo elige:** cada jugador para sí o el máster para toda la sala, como el mapa.
  - Comprobar el contraste de jugadores, gadgets y bomba sobre el fondo nuevo (3:1, sección 6.4).
- [x] **Estilo visual nuevo: menú.** *(Decidido por Aleix en la sesión 51, ampliación 1: se quedan los menús y tarjetas de la sesión 47.)* Rediseñar con el mismo estilo las pantallas de menú: inicio, sala de espera y resultados (paneles, botones, letra). *(Pedido el 2-12.)*
- [x] **Logo en el menú que lleva al inicio.** *(Hecho en la sesión 50: `#btn-home`.)* En las pantallas de menú (inicio, sala de espera y resultados), el logo de la aplicación, la bomba del icono de la pestaña (`favicon.svg`), arriba a la izquierda. Es también un botón que lleva a la pantalla de inicio. *(Pedido el 2-12.)* A tener en cuenta:
  - Desde la sala de espera o los resultados, ir al inicio es salir de la sala: lo mismo que el botón «Salir».
  - Accesible: un `<button>` con nombre para el lector de pantalla («Ir al inicio») y foco visible.
  - No sale durante la partida.
- [x] Que los jugadores se distingan mejor en el mapa. *(Sesiones 4 y 12; hecho en la sesión 27, ampliación 22: rótulo del apodo siempre legible según la paleta, aro y flecha amarillos para «tú», robotito en los bots y dorsal 1 a 8 en alto contraste y daltónicos; imágenes precreadas.)*
- [x] Flecha en el borde de la pantalla que señale siempre al portador de la bomba (o a ti, si la llevas). Ahora solo hay flechas mientras dura la lupa. *(Sesión 12; hecho en la sesión 27, ampliación 7.)* Si la llevas tú no hay flecha: ya está el cartel «¡Tienes la bomba!».
- [x] Explosión con partículas y un pequeño temblor de pantalla, desactivados con `prefers-reduced-motion` y con «Reducir efectos» en los ajustes de accesibilidad. *(Sesión 12; hecho en la sesión 27, ampliación 16.)*
- [x] Mecha que se acorta y parpadea en los últimos 5 segundos. *(Sesión 12; hecho en la sesión 27, ampliación 7.)*
- [x] Iconos animados en «Cómo se juega»: una animación CSS sutil por gadget, desactivada con `prefers-reduced-motion`. *(Sesión 12; hecho en la sesión 27, ampliación 20.)*
- [x] Estadísticas de la sala en la sala de espera: partidas, victorias, veces eliminado y monedas de cada jugador, solo en memoria. *(Propuesta de la IA; hecho en la sesión 45, ampliación 5.)*

## Accesibilidad (`view-`, sin asignar)

- [x] Modo de alto contraste o paleta para daltónicos. *(Sesión 12; hecho en la sesión 27, ampliación 15.)*
- [x] Teclas configurables. *(Sesión 12; hecho en la sesión 27, ampliación 15.)*
- [x] Opción de texto más grande en el marcador. *(Sesión 12; hecho en la sesión 27, ampliación 15.)*

## Jugabilidad (`game-`, Aleix)

- [x] Salto que se guarda y se lanza con una tecla (E) para cruzar muros cuando quieras. *(Pedido por Aleix; hecho en la sesión 45, ampliación 7.)*
- [x] Ajustar cuántas lupas e imanes hay y cuánto duran (`LENS_*` y `MAGNET_*` en `config.js`). *(Sesión 28; hecho en la sesión 27, ampliación 21 con `scripts/simular-gadgets.js`: mínimo de 2 lupas e imanes por mapa y lupa de 4 s. Con bots solo se mide el suelo: ajustar más jugando con personas sigue valiendo.)*
- [x] Mapa que se encoge en las últimas rondas. *(Sesión 12; hecho en la sesión 27, ampliación 14: zona segura con aviso, solo en Pasa la bomba; quien queda fuera se recoloca dentro.)*
- [x] Dos bombas a la vez con 6 a 8 jugadores. *(Sesión 12; hecho en la sesión 27, ampliación 14.)*
- [x] Tutorial jugable «Aprender a jugar»: partida contra un bot en el mapa pequeño con los pasos moverse, esprintar, pisar un gadget y pasar la bomba. *(Propuesta de la IA; hecho en la sesión 45, ampliación 1.)*
- [x] Menos gadgets en el mapa: la mitad de cada tipo en todos los tamaños. *(Pedido por Aleix; hecho en la sesión 45, ampliación 2.)*
- [x] Modo «Bomba caliente»: Pasa la bomba, pero cada pase le quita 1 s a la bomba. *(Propuesta de la IA; hecho en la sesión 45, ampliación 4.)*

## Red y salas (`net-`, sin asignar)

- [x] Indicador de ping junto al apodo, en la sala de espera y el marcador. *(Sesión 12; hecho en la sesión 27, ampliación 14.)*
- [x] Lista de salas abiertas o «partida rápida». Salas privadas por defecto; el máster las marca públicas. *(Sesión 12; hecho en la sesión 27, ampliación 14.)*
- [x] Reconexión: al refrescar la página, volver a la misma sala. *(Sesión 12; hecho en la sesión 27, ampliación 15.)*
- [x] Modo espectador o proyector, para enseñar la partida en la exposición: versión mínima, entrar a una sala en curso solo para mirar (`?espectador=1` o botón). *(Sesión 12; hecho en la sesión 27, ampliación 15.)*
- [x] Modo proyector (pantalla completa, cámara que sigue la acción, sin teclas): enlace `?sala=XXXX&proyector=1`. *(Hecho en la sesión 43.)*
- [x] Emotes rápidos con las teclas 1 a 4 (menú fijo, no es un chat). *(Propuesta de la IA; hecho en la sesión 45, ampliación 3.)*
- [x] Repetición a cámara lenta de la explosión final antes de los resultados, que se puede saltar. *(Propuesta de la IA; hecho en la sesión 45.)*

## Fallos (`fix-`)

- [x] «Cómo se juega» de Pasa la bomba enseñaba el imán, que solo existe en Coin Rush. *(Visto por Aleix; arreglado en la sesión 45, ampliación 6.)*
- [x] El endpoint `GET /api/lan` no existía en el servidor: el enlace de invitación decía `localhost` si el máster entraba así. Solo afectaba al plan B del portátil. *(Sesiones 3 y 5; arreglado en la sesión 27, ampliación 5.)*
- [x] Al volver a la sala de espera tras una partida, a veces no aparece el selector de mapas. *(Sesión 21; arreglado en la sesión 27, ampliación 8: no se reproduce, el selector de la sala de espera se añadió en la sesión 22.)*

- [x] Posible doble bucle `requestAnimationFrame` en `stop()`/`start()` con la pestaña oculta, y `drawFloor` que dejaba cambiado el `lineCap`. *(Arreglado en la sesión 27, ampliación 15.)*

## Pruebas

- [ ] Una partida real con otra persona desde otro PC, en la web de Render. *(Sesiones 3, 7 y 12.)*
- [ ] Probar `start.bat` y el túnel (plan B). *(Sesión 1.)*
- [x] Construir y probar el `.exe` en Windows: doble clic en `empaquetar.bat`, abrir `dist\pasa-la-bomba.exe`, comprobar que sale el navegador y que entra un segundo PC por la IP de la red. Si pkg falla con `node24-win-x64`, ver «Problemas» en la entrada del diario. *(Sesión 27, ampliación 21; hecho en la sesión 42: construido con `node24-win-x64` y probada una partida de dos jugadores por la IP de la red. Faltaba el cliente de Socket.IO dentro del `.exe` y se añadió. La prueba desde un segundo PC de verdad sigue pendiente.)*
- [x] Tras el primer `npm install` con internet, subir el `package-lock.json` actualizado (no se ha podido regenerar desde la nube). *(Sesión 27, ampliación 21; hecho en la sesión 42.)*

## Solo si se pide expresamente (`CLAUDE.md` los excluye)

- [x] Selector de idiomas con catalán (`i18n.js` ya lo prepara): castellano, catalán e inglés. *(Sesiones 5 y 12; hecho en la sesión 27, ampliación 21, porque se pidió expresamente.)*

## Hecho (de las listas anteriores)

- [x] Versión `.exe` además de la web: servidor + cliente empaquetados con `@yao-pkg/pkg` (`empaquetar.bat`, `npm run empaquetar`). Falta probar el build real en Windows. *(Sesión 27, ampliación 21.)*
- [x] Sonido con la Web Audio API, sin archivos ni dependencias y con botón de silencio (apagado por defecto). *(Sesiones 12 y 27, ampliación 21.)*
- [x] Optimización del dibujo: gadgets y monedas recortados y desde imágenes. *(Sesión 27, ampliación 13.)*
- [x] Selector de tamaño de mapa (pequeño 24×18, normal 40×30 y grande 60×45), con gadgets y monedas en proporción a las casillas libres. *(Sesión 27, ampliación 6.)*
- [x] Optimización del dibujo: fondo del mapa en caché *(sesión 27, ampliación 12)*.
- [x] Esprint con tiempo de recarga. *(Sesión 15.)*
- [x] Tipos de mapa: tres mapas temáticos elegibles. *(Sesiones 16 a 19.)*
- [x] Elegir color y forma en la sala. *(Sesión 22.)*
- [x] Estadísticas al final de la partida. *(Sesión 24.)*
- [x] Series al mejor de 3 y al mejor de 5. *(Sesión 26.)*
- [x] Minimapa. *(Sesión 22 o anterior.)*
- [x] Aviso para el lector de pantalla a los 5 s de la explosión.
- [x] Interfaz que se aclara si un jugador pasa por debajo; minimapa oculto al portador; lupa; imán. *(Sesión 28.)*
- [x] Bots en la sala. *(Sesión 29.)*
- [x] Gadgets nuevos: hielo y escudo (y además reloj). Los portales ya los cubren los estanques. *(Sesión 39.)*
- [x] Más gadgets: intercambio (Pasa la bomba) y moneda doble (Coin Rush), equilibrados con `scripts/simular-gadgets.js`. *(Sesión 27, ampliación 22.)* Niebla y salto: hechos en la sesión 44.
- [x] Descripción de «Cómo se juega» según el modo elegido (Pasa la bomba o Coin Rush), en la pantalla de inicio. *(Sesión 32; pedido el 30-11.)*
- [x] Botón para volver a jugar con la misma sala.
