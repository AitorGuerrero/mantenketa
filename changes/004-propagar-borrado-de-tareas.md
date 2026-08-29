# 004 — Propagar el borrado de tareas entre dispositivos

## Qué se pide
Que borrar una tarea sincronizada se refleje en los demás dispositivos, igual
que ya ocurre con los comentarios. El caso concreto que lo motiva: deshacer una
instancia recurrente completada debe retirar la sucesora **en todas partes**.

## Por qué
La cola de salida contempla la operación de borrado para comentarios pero no
para tareas, así que ninguna acción del cliente llega a borrar una tarea en el
servidor. Deshacer una recurrente borra la sucesora solo en la base local; como
además la sincronización trae de vuelta todo lo que el servidor conserva, **la
sucesora reaparece en el propio dispositivo** en el siguiente ciclo. El usuario
deshace y la tarea vuelve sola.

Incumple `TAR-013` y `SYNC-015`.

## Criterios de aceptación
- [ ] Deshacer una instancia recurrente completada retira la sucesora, si sigue
      pendiente e intacta, en todos los dispositivos del usuario y del grupo.
- [ ] La sucesora retirada no reaparece al sincronizar.
- [ ] Un borrado hecho sin conexión se propaga al recuperarla.
- [ ] Dos dispositivos que borran la misma tarea convergen sin error.
- [ ] Ningún borrado puede alcanzar tareas que el usuario no puede ver.

## Fuera de alcance
Ofrecer al usuario borrar una tarea cualquiera. Sigue sin existir esa acción
(ver el cierre de la sección de creación en `tareas`), y este cambio no la
introduce: solo hace propagable el borrado que el sistema ya realiza por su
cuenta.

## Alternativas descartadas
Dejar el borrado como una operación local: es lo que hay hoy, y produce el
efecto de que deshacer no se sostiene.

## Impacto en specs
Ninguno. `TAR-013` y `SYNC-015` ya lo exigen; esto alinea el código con la spec.
