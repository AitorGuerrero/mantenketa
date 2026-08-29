# Identidad y acceso

Iniciar sesión es opcional y solo sirve para sincronizar y compartir. El
aislamiento entre usuarios lo garantiza la base de datos, no la interfaz.

### AUT-001 — La sesión es opcional
La app funciona por completo sin iniciar sesión: crear, completar y editar
tareas no exige cuenta. Sin sesión, los datos no salen del dispositivo
(ver [sincronización](sincronizacion.md), `SYNC-002`).

### AUT-002 — Solo Google
Se inicia sesión con Google. No hay contraseñas ni registro propio.

### AUT-003 — Las tareas anónimas se adoptan
Al iniciar sesión, **todas** las tareas creadas sin cuenta pasan a pertenecer al
usuario y se sincronizan. Ninguna se queda atrás y ninguna pierde datos por el
camino.

### AUT-004 — Adoptar no pisa lo ajeno
La adopción no toca tareas que ya tienen dueño, y repetirla no cambia nada.

### AUT-005 — Cerrar sesión limpia el dispositivo
Al cerrar sesión, los datos sincronizados se borran del dispositivo. Lo que
quede en el servidor vuelve al iniciar sesión de nuevo.

### AUT-006 — Avisar de lo que se perdería
Si al cerrar sesión hay cambios sin sincronizar, la app DEBE decir cuántos son y
pedir confirmación antes de perderlos.

### AUT-007 — El aislamiento es del servidor
Un usuario solo puede leer y escribir sus tareas personales y las de los grupos
a los que pertenece. Esa frontera la impone la base de datos: eludir la interfaz
no da acceso a nada más.

### AUT-008 — La propiedad no se transfiere
Nadie puede crear datos a nombre de otra persona ni cambiar el dueño de una
tarea existente.

### AUT-009 — El nombre visible viene de Google
El nombre con el que un usuario aparece ante los demás miembros procede de su
perfil de Google.
