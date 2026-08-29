# Research — 004 Propagar el borrado de tareas

Tres preguntas hay que responder antes de planificar. La tercera resultó no ser
una incógnita: se documenta como evidencia porque condiciona el plan.

---

## 1. ¿Quién puede borrar una tarea en el servidor?

**Hoy no puede nadie.** La tabla `tasks` tiene políticas de lectura, alta y
modificación, pero **ninguna de borrado**, así que un `delete` del cliente no
falla: simplemente no afecta a ninguna fila. Esa es la causa última de que
`TAR-013` y `SYNC-015` estén incumplidos.

**Evidencia.** `tasks_select` y `tasks_update` (migración `multi_group`, líneas
76-99) permiten al **dueño o a cualquier miembro del grupo**. `comments_delete`
(migración `task_comments`, línea 52) permite **solo al autor**. Y un dato que
decide la cuestión: al completar una instancia recurrente, la sucesora se crea
copiando la tarea completada, así que **hereda el dueño original**, no a quien
la completó. En un grupo, si B completa una tarea de A y luego deshace, la
sucesora que hay que retirar es de A.

**Opciones.**

- **(a) Solo el dueño**, como en comentarios. Coherente con el precedente, pero
  **no resuelve el caso que motiva el cambio**: B no podría retirar una sucesora
  de A, y `TAR-013` seguiría incumplido en tareas de grupo, que es donde más se
  nota.
- **(b) Dueño o miembro del grupo**, como `tasks_update`. Quien ya puede
  modificar la tarea puede retirarla.

**Recomendación: (b).** El borrado aquí no es una acción que el usuario pida,
sino la consecuencia de deshacer, que cualquier miembro puede hacer. Además no
añade poder real: un miembro ya puede vaciar el contenido de una tarea de grupo
con un `update`. Negarle el borrado no protege nada y rompe el caso de uso.

---

## 2. ¿Qué impide que un dispositivo desactualizado resucite lo borrado?

**Nada, y conviene decirlo antes de empezar.** El envío de una tarea intenta un
`update` y, si no afecta a ninguna fila, hace un `insert`. Un dispositivo que
todavía tenga la tarea en local y un cambio pendiente sobre ella **la volverá a
crear** después de que otro la haya borrado.

**Evidencia.** `pushTask` (syncEngine, líneas 96-131) es un upsert manual con
esa forma. La recepción sí converge —el pull borra en local lo que ya no está en
el servidor, y el realtime aplica los eventos de borrado—, así que el riesgo se
limita a un dispositivo con una escritura pendiente sobre la tarea borrada. Los
comentarios ya conviven hoy con este mismo hueco.

**Opciones.**

- **(i) Aceptarlo** y documentarlo. Coste cero. El caso concreto que motiva el
  cambio —retirar una sucesora recién creada— tiene una ventana estrecha: haría
  falta que otro dispositivo hubiera tocado esa misma sucesora en el mismo rato.
- **(ii) Lápidas**: una tabla de borrados que el pull consulta. Robusto y
  costoso: tabla nueva, sus políticas, su limpieza y un pull más complicado.
- **(iii) Borrado suave** (`deleted_at` en la propia fila). La fila no se va, así
  que el last-write-wins que ya existe resuelve el conflicto solo: un borrado
  más nuevo gana sobre una edición más vieja, sin lápidas ni pull nuevo. A
  cambio, toda consulta y toda vista tendrían que excluir lo borrado, y el
  historial crecería sin fin.

**Recomendación: (i) para este cambio.** La (iii) es la solución correcta si
algún día el borrado se convierte en una acción del usuario —hoy no lo es,
`tareas` no ofrece borrar—, pero adoptarla ahora significa tocar todas las
lecturas del sistema para cerrar una ventana de segundos. Si se acepta, la
limitación debería quedar escrita en la spec por `/cambio`, no en un comentario
del código.

---

## 3. Cómo viaja el borrado por la cola (evidencia, no incógnita)

El camino ya existe entero para comentarios y se puede espejar:

- La cola de salida ya admite `op: 'delete'` (`db.ts`, línea 18).
- `pushComment` lo implementa: borra en el servidor y trata el error de permiso
  como trabajo hecho, para no reintentar lo que nunca va a poder hacer.
- El realtime de tareas **ya aplica los eventos de borrado** que le lleguen.
- El pull ya elimina en local lo que no está en el servidor.

Un detalle que hay que respetar: `pushTask` empieza leyendo la tarea local y, si
no existe, da la entrada por cumplida. En un borrado la fila **no existe a
propósito**, así que la comprobación de `op` tiene que ir antes que esa lectura,
igual que en `pushComment`.

Y una consecuencia que conviene tener presente: `comments.task_id` tiene
`on delete cascade`, así que borrar una tarea se lleva sus comentarios en el
servidor. En el caso que nos ocupa la sucesora es recién nacida y no tiene
ninguno, pero la regla vale para cualquier borrado futuro.

---

## Resumen

| Pregunta | Recomendación |
|---|---|
| Quién puede borrar | Dueño o miembro del grupo, como en `tasks_update` |
| Resurrección | Aceptarla y documentarla; borrado suave si algún día se ofrece borrar |
| Camino en la cola | Espejar el de comentarios, con la comprobación de `op` primero |
