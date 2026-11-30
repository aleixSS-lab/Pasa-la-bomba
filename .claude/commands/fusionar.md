---
description: Fusionar una rama en main siguiendo FUSION.md
argument-hint: <rama>
---
Fusiona `$ARGUMENTS` en `main` siguiendo `FUSION.md`:

1. Prueba en el navegador con dos jugadores (crear sala, unirse, empezar, jugar hasta una eliminación) y revisa capturas ampliadas.
2. Comprueba que la documentación está al día (`git diff --stat origin/main...$ARGUMENTS`, cada archivo explicado en el diario).
3. Ejecuta `node scripts/agente.js fusionar $ARGUMENTS --navegador-ok --docs-ok`. Sin `--si` solo comprueba (`npm test`, rama subida, contiene `main`) y te enseña los commits que entrarían.
4. Pregunta al usuario enseñando el resultado: «¿Fusiono `$ARGUMENTS` en `main`? Incluye: … Comprobaciones: npm test ✓ · navegador ✓ · documentación ✓ · sin conflictos ✓».
5. Con el «sí» de quien está contigo, repite el comando añadiendo `--si`.
6. Después: `git ls-remote origin refs/heads/main`, comprobar la web de Render y pedir al usuario que avise al otro coautor de que haga `git pull`.
