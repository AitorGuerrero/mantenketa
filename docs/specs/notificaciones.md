# Notificaciones

Avisos que la app envía al usuario sobre sus tareas. Hoy solo existe uno: el
resumen diario. El resumen se calcula siempre en el dispositivo; lo que cambia
según las condiciones de `NOT-011` es si el aviso llega con garantía.

### NOT-001 — Resumen diario opcional
El usuario PUEDE activar un aviso diario que resume el estado de sus tareas.
Está desactivado mientras no lo active. Que llegue con garantía depende de las
condiciones de `NOT-011`.

### NOT-002 — Exige permiso del navegador
Activar el aviso exige conceder el permiso de notificaciones. Si el usuario lo
deniega, el aviso no queda activado y se le dice.

### NOT-003 — Decir qué falta
Cuando no se cumple alguna de las condiciones de `NOT-011`, la app DEBE decir
cuál falta, en lugar de dar por hecho que el aviso quedó activado.

### NOT-004 — Hora configurable
La hora del aviso es configurable. Por defecto son las 08:00, que es también lo
que se usa si la hora guardada no es válida.

### NOT-005 — No antes de la hora
El aviso no llega antes de la hora elegida. La hora es una cota inferior, no una
cita exacta: puede llegar después.

### NOT-006 — Como mucho uno al día y por dispositivo
Un dispositivo que ya avisó hoy no vuelve a avisar aunque pase más tiempo; al
día siguiente, pasada la hora, avisa de nuevo. El límite es por dispositivo:
quien use varios recibe el aviso en cada uno.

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
no llega ninguno a ese dispositivo.

### NOT-011 — Cuándo llega con garantía
El aviso llega con garantía cuando se cumplen dos condiciones: el usuario ha
iniciado sesión, y —en iPhone y iPad— la app está instalada en la pantalla de
inicio. Sin sesión el aviso PUEDE activarse igualmente, pero el dispositivo solo
lo mostrará si el sistema le da ocasión: no está garantizado que llegue.

### NOT-012 — Cada dispositivo, por su cuenta
El aviso se activa y se desactiva en cada dispositivo por separado. Activarlo o
desactivarlo en uno no afecta a los demás, ni a la hora elegida en ellos.
