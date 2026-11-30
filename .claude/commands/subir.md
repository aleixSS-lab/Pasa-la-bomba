---
description: Subir la rama actual a GitHub (equivale a decir «ejecutar subir»)
---
El usuario que escribe `/subir` o dice «ejecutar subir» ya está pidiendo la subida: **eso es el «sí»**, no vuelvas a preguntar «¿Subo los cambios a GitHub?». Si no ha dicho nada parecido (acabas de terminar la tarea tú solo), sí pregunta antes.

1. Si hay cambios sin commit de la tarea, haz commit y pasa `npm test` antes.
2. Ejecuta `npm run agente -- subir --si`. Si tu entorno puede hacer `git push -u origin <rama>`, hazlo en su lugar.
3. Comprueba que `.subir-ahora` desaparece y que `autosubida.log` dice «Subida <rama>». Si dice ERROR de conexión, repite una vez; si en dos minutos sigue ahí, la tarea de Windows no está instalada (`instalar-autosubida.bat`).
