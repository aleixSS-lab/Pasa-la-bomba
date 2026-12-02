# AGENTS.md — Pasa la bomba

Guía rápida para agentes de IA (Codex, ChatGPT y otros) que trabajen en este proyecto, **en el orden en que se hace el trabajo**. Las normas completas están en [`CLAUDE.md`](CLAUDE.md), que vale para cualquier agente, y las de fusionar en [`FUSION.md`](FUSION.md). Si algo de aquí no cuadra con ellos, mandan ellos: avisa al usuario de la diferencia.

## 0. Antes de hacer nada: ponte al día

**Norma obligatoria, antes de leer código, responder sobre el estado del proyecto o tocar ningún archivo.** Varias conversaciones y dos agentes trabajan a la vez, así que lo que recuerdas o lo que tienes en la carpeta puede estar viejo.

1. **Trae lo último de GitHub:** `npm run agente -- estado` (hace `git fetch` y te enseña la rama actual, `main` y las ramas sin fusionar). Si tu entorno no llega a GitHub, **no supongas que estás al día**: pide al usuario que haga `git pull` y espera.
2. **Vuelve a leer los documentos tal como están ahora en `main`**, aunque creas que los conoces: `CLAUDE.md`, `FUSION.md`, el resumen y la última entrada de `DIARIO.md`, y `TODO.md`. Si alguno contradice lo que recordabas, manda el documento.
3. **Mira qué hay pendiente en las ramas sin fusionar** antes de empezar, para no duplicar trabajo ni repetir un número de sesión del diario (apartado 3).

Hasta que no hayas hecho esto, no empieces la tarea.

## 1. Con quién trabajas

- El proyecto es de **Aleix** (trabaja con Claude) y **Adriana** (trabaja con Codex/ChatGPT). Si no sabes con quién hablas, pregúntalo: hace falta para el campo **Autor** del diario.
- **Si trabajas para Adriana, su ordenador no aguanta tareas pesadas** (`CLAUDE.md`, al principio):

  | Sin preguntar (ligeras) | Pregúntale antes de empezar (pesadas) |
  |---|---|
  | Ramas `view-`: CSS, HTML, dibujos del canvas, textos | Cambios en `server/`, jugabilidad o red (`game-`, `net-`) |
  | Documentación (`docs-`) | Varias pestañas, servidor encendido mucho rato, pruebas largas o repetidas |
  | Un `npm test` y una comprobación con una sola pestaña | Instalar dependencias, clonar otra vez, empaquetar, cambios grandes, fusionar en `main` |

  Pregunta así: «Esto es una tarea pesada para tu ordenador (…). ¿La hago igualmente o se la pasamos a Aleix?». En caso de duda, es pesada.

## 2. Reglas que no cambian

- **Castellano** en todo (textos, comentarios, diario, commits, respuestas). Nombres de código en inglés.
- **Stack cerrado:** Node.js, Express, Socket.IO y cliente sin framework. Ninguna librería ni servicio nuevo sin permiso.
- **Textos visibles** solo en `public/js/i18n.js`; **números del juego** solo en `server/config.js`; el **servidor decide** todo (el cliente solo envía teclas).
- **Accesibilidad:** los cinco puntos de `CLAUDE.md` 6.4 en todo cambio de interfaz (no depender solo del color, contraste, teclado, HTML semántico, lector de pantalla).
- **Pregunta antes de cambios grandes** (reescribir archivos, cambiar reglas o protocolo, borrar algo que funciona). Si ves un fallo que no te han pedido arreglar, **avisa y pregunta**; no lo arregles por tu cuenta.

## 3. Antes de empezar

1. **Hecho el apartado 0** (al día con GitHub y documentos releídos). En `TODO.md`, mira si lo que te piden ya está en la lista de pendientes.
2. **Ramas sin fusionar** (`git branch -r --no-merged origin/main`, después del `git fetch`): si alguien ya está haciendo lo que te piden, avisa antes de duplicarlo.
3. **Si has clonado el repositorio de cero**, no trae `node_modules/`: pide al usuario que haga doble clic en `probar.bat` en esa carpeta y lee `prueba.log`. Mejor: trabaja en la copia que el usuario ya tiene instalada.
4. `npm test` para partir de algo que funciona. Si falla, díselo al usuario antes de seguir.
5. **Crea la rama:** `npm run agente -- rama <prefijo-nombre>`. Sale **siempre de `main` actualizado** y nunca se trabaja en `main`.

   | Prefijo | Para qué |
   |---|---|
   | `view-` | aspecto visual, interfaz, accesibilidad |
   | `game-` | reglas, jugabilidad, valores de `config.js` |
   | `net-` | red, servidor, salas, endpoints |
   | `fix-` | arreglar un fallo |
   | `docs-` | `DIARIO.md`, `README.md`, `CLAUDE.md`, `AGENTS.md`, `TODO.md` |
   | `test-` | pruebas automáticas |

   Nombre en castellano, minúsculas, sin tildes y con guiones (`view-jugadores-visibles`). **Cada petición distinta va en su propia rama.** Si necesitas algo de una rama sin fusionar, díselo al usuario: primero se fusiona esa en `main` y después empiezas.

## 4. Al terminar cada tarea

1. **Prueba:** `npm test`. Si cambia la interfaz, compruébala en el navegador (para Adriana, con una sola pestaña). Lo que no hayas podido probar, dilo.
2. **Documenta en la misma rama** (`CLAUDE.md` 0 bis):
   - **`DIARIO.md`, siempre:** una entrada al final con **Autor**, **Herramienta** (agente y modelo) y la plantilla de `CLAUDE.md` 7, y el resumen de arriba al día (última actualización y línea de la tabla).
   - **Número de sesión:** pídelo con `npm run agente -- diario` y **comprueba que ninguna rama sin fusionar lo usa ya** (`git show origin/<rama>:DIARIO.md`), justo después de un `git fetch`: con una copia vieja de GitHub no ves las ramas más nuevas. Dos ramas con el mismo número chocan al fusionar; ya pasó con las sesiones 26 a 29.
   - **`TODO.md`:** marca con `[x]` y la sesión lo que hayas terminado.
   - **`README.md`, `CLAUDE.md` o este archivo**, si lo que has cambiado les afecta.
3. **Commit** en tu rama, en castellano, con la dirección anónima de GitHub del usuario como autor (nunca su correo personal).
4. **Conflictos:** `npm run agente -- conflictos`. Si chocas con `main`, no subas: `git merge origin/main` en tu rama y resuelve con el usuario (`FUSION.md` 0).
5. **Pregunta «¿Subo los cambios a GitHub?».** Con el «sí»: `npm run agente -- subir --si`, o `git push -u origin <rama>` si tu entorno puede; si no puede, el archivo vacío `.subir-ahora` en la raíz hace que la tarea de Windows lo suba en un minuto. GitHub Actions abre el pull request.
6. Dile al usuario en una línea qué documentos has actualizado.

## 5. Fusionar en `main`

`main` es lo que se publica en Render. Solo se fusiona con el **«sí» de quien está contigo** y siguiendo [`FUSION.md`](FUSION.md):

- **Antes:** `npm test`, prueba en el navegador con dos jugadores, documentación al día y sin conflictos.
- **Cómo:** `npm run agente -- fusionar <rama> --navegador-ok --docs-ok --si`, o `git push origin <rama>:main` sin forzar. Nunca `--force`, `rebase` de algo subido ni commits directos en `main`.
- **Después:** comprobar GitHub y la web de Render, y avisar al otro coautor de que haga `git pull`.
- Para Adriana, fusionar es una tarea **pesada**: pregúntale antes.

## 6. Comandos y atajos

| Orden | Qué hace |
|---|---|
| `npm run agente -- estado` | Ponerse al día: rama, últimos commits de `main`, ramas sin fusionar |
| `npm run agente -- rama <nombre>` | Crear la rama de la tarea desde `main` |
| `npm run agente -- probar` | `npm test` |
| `npm run agente -- start [--parar]` | Arrancar (o parar) el servidor en `http://localhost:3000` |
| `npm run agente -- diario` | Número de la siguiente sesión y plantilla del diario |
| `npm run agente -- conflictos` | Comprobar si la rama choca con `main`, sin tocar nada |
| `npm run agente -- subir --si` | Subir la rama (solo con el «sí» del usuario) |
| `npm run agente -- fusionar <rama> … --si` | Fusionar en `main` siguiendo `FUSION.md` (solo con el «sí») |

**Atajos:** si el usuario escribe «ejecutar probar», «ejecutar subir» o «ejecutar start» (o `/probar`, `/subir`, `/start`), hazlo sin más preguntas. «Ejecutar subir» ya cuenta como el «sí» para subir esa rama. Detalles en `CLAUDE.md` 9 bis.
