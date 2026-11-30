---
description: Subir la rama actual a GitHub (con el «sí» del usuario)
---
1. Comprueba que has hecho commit y que `npm test` pasa.
2. Pregunta al usuario: **«¿Subo los cambios a GitHub?»** y espera el «sí».
3. Con el «sí», ejecuta `node scripts/agente.js subir --si`. Si tu entorno puede hacer `git push -u origin <rama>`, hazlo en su lugar.
4. Comprueba que `.subir-ahora` desaparece y que `autosubida.log` dice «Subida <rama>». Si en dos minutos sigue ahí, la tarea de Windows no está instalada (`instalar-autosubida.bat`).
