---
description: Crear la rama de una tarea nueva (prefijo + nombre), nunca en main
argument-hint: <prefijo-nombre> [rama-base]
---
Crea la rama `$ARGUMENTS` ejecutando `node scripts/agente.js rama $ARGUMENTS`.

El prefijo es `view-`, `game-`, `net-`, `fix-`, `docs-` o `test-` (`CLAUDE.md` 6.3). Si el script se niega (cambios sin commit, nombre no válido, rama existente), explica por qué al usuario. Si la rama sale de otra que no está en `main`, apúntalo en el diario.
