# Notificaciones

Avisos que la app envía al usuario sobre sus tareas. Hoy solo existe uno: el
resumen diario, calculado y disparado en el propio dispositivo.

### NOT-001 — Resumen diario opcional
El usuario PUEDE activar un aviso diario que resume el estado de sus tareas.
Está desactivado mientras no lo active.

### NOT-002 — Exige permiso del navegador
Activar el aviso exige conceder el permiso de notificaciones. Si el usuario lo
deniega, el aviso no queda activado y se le dice.

### NOT-003 — Puede no estar disponible
El aviso depende de capacidades del navegador que no todos ofrecen. Donde no
están disponibles, la app lo dice en lugar de fingir que quedó activado.

### NOT-004 — Hora configurable
La hora del aviso es configurable. Por defecto son las 08:00, que es también lo
que se usa si la hora guardada no es válida.

### NOT-005 — No antes de la hora
El aviso no llega antes de la hora elegida. La hora es una cota inferior, no una
cita exacta: puede llegar después.

### NOT-006 — Como mucho uno al día
Si ya se avisó hoy, no se vuelve a avisar aunque pase más tiempo. Al día
siguiente, pasada la hora, vuelve a avisar.

### NOT-007 — Qué cuenta el resumen
El resumen dice cuántas tareas hay pendientes, cuántas urgentes, y cuántas se
han creado desde el último aviso. En el primer aviso no hay tareas "nuevas": no
se marca como novedad todo lo que ya existía.

### NOT-008 — Nombra hasta tres urgentes
El aviso nombra como mucho tres tareas urgentes, para que el texto siga siendo
legible.

### NOT-009 — Se calcula en el dispositivo
El resumen se calcula sobre las tareas guardadas en el dispositivo y no necesita
conexión.

### NOT-010 — Desactivable
El usuario PUEDE desactivar el aviso en cualquier momento; a partir de entonces
no llega ninguno.
