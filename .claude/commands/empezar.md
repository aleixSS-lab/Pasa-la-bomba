---
description: Ponerse al día con el repositorio antes de empezar (CLAUDE.md, sección 0)
---
Sigue la sección 0 de `CLAUDE.md`:

1. Ejecuta `node scripts/agente.js estado` (hace `git fetch`, enseña la rama, los últimos commits de `main`, las ramas sin fusionar y las peticiones pendientes).
2. Lee `CLAUDE.md` entero, el resumen de `DIARIO.md` y su última entrada.
3. Mira si alguna rama sin fusionar te sirve o toca los mismos archivos. Tu rama saldrá igualmente de `main`: si necesitas algo de esa rama, pregunta al usuario y primero se fusiona (`FUSION.md`).
4. Ejecuta `npm test` para partir de un estado que funciona.
5. Dile al usuario en pocas líneas en qué punto está el proyecto, qué has encontrado y de qué rama partirías.
