# Sincronización

La app es local-first: la interfaz siempre lee y escribe en el dispositivo, y la
sincronización ocurre por detrás. Este dominio describe cómo viajan las tareas y
los comentarios entre dispositivos y qué pasa cuando dos personas tocan lo
mismo. Los grupos NO se sincronizan así: ver [núcleo familiar](nucleo-familiar.md),
`NUC-020`.

## Principio

### SYNC-001 — La interfaz nunca espera a la red
Toda lectura y escritura de la interfaz ocurre contra el almacenamiento local
del dispositivo. Ninguna acción de tareas o comentarios queda bloqueada
esperando al servidor.

### SYNC-002 — Sin sesión no sale nada
Sin sesión iniciada, los datos no abandonan el dispositivo y la app funciona por
completo.

### SYNC-003 — Con sesión, converge
Con sesión iniciada, los cambios locales acaban llegando al servidor y los
cambios ajenos acaban llegando al dispositivo, sin intervención del usuario.

## Envío

### SYNC-004 — Cola de salida en orden
Cada escritura local de un usuario con sesión se encola y se envía en el mismo
orden en que se produjo.

### SYNC-005 — Un fallo detiene, no pierde
Si un envío falla, la cola se detiene y lo pendiente se reintenta más tarde. No
se pierde ni se reordena nada.

### SYNC-006 — Lo que ya no existe se descarta
Una entrada pendiente cuyo destino ha dejado de ser visible —por ejemplo, un
grupo disuelto mientras el dispositivo estaba sin conexión— se descarta en lugar
de reintentarse indefinidamente.

### SYNC-007 — Sin conexión, se acumula
Sin conexión no se envía nada; el trabajo se acumula y sale al recuperarla.

## Recepción

### SYNC-008 — Traer y reconciliar
Al sincronizar, el dispositivo trae todo lo que le es visible y lo reconcilia
con su copia local.

### SYNC-009 — Lo que desaparece del servidor desaparece en local
Una tarea o comentario que ya no existe en el servidor se elimina también del
dispositivo, salvo que esté pendiente de subir.

### SYNC-010 — Cambios ajenos en vivo
Los cambios de otros miembros del grupo aparecen en el dispositivo mientras la
app está abierta, sin recargarla.

## Conflictos

### SYNC-011 — Gana la escritura más reciente
Cuando dos versiones de la misma entidad compiten, gana la que se escribió más
tarde.

### SYNC-012 — El empate converge
Ante dos versiones con el mismo instante de escritura, todos los dispositivos
DEBEN elegir la misma ganadora. Un empate nunca deja réplicas divergentes.

### SYNC-013 — La misma regla en ambos lados
Cliente y servidor aplican la misma regla de resolución, de modo que el
resultado no depende de por dónde llegue el cambio.

### SYNC-014 — Completar es convergente
Que dos personas completen la misma tarea a la vez DEBE dar una sola fecha de
completado, no dos tareas ni un estado ambiguo.

## Borrados

### SYNC-015 — Los borrados se propagan, hasta cierto punto
Borrar una entidad sincronizada DEBE reflejarse en los demás dispositivos, no
solo en aquel donde se borró. El borrado no prevalece sobre escrituras que no lo
conocen: un dispositivo que tuviera un cambio pendiente sobre esa entidad PUEDE
recrearla al enviarlo.
