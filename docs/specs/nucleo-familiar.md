# Núcleo familiar

Un grupo reúne a varias personas que comparten tareas. La pertenencia se gana
por invitación y se pierde por voluntad propia; nadie ajeno al grupo ve nada de
él. Las tareas compartidas y su ámbito se describen en [tareas](tareas.md).

## Grupos

### NUC-001 — Crear un grupo
Un usuario con sesión iniciada PUEDE crear un grupo con un nombre. El nombre se
recorta y no puede quedar vacío.

### NUC-002 — El creador es el primer miembro
Quien crea un grupo queda automáticamente como miembro.

### NUC-003 — Pertenencia múltiple
Un usuario PUEDE pertenecer a varios grupos a la vez, y sus grupos son
independientes entre sí.

### NUC-004 — Un grupo solo existe para sus miembros
Quien no es miembro de un grupo no ve el grupo, ni sus tareas, ni sus miembros,
ni sus invitaciones, y tampoco puede crear tareas en él.

### NUC-005 — Lista de miembros
Un miembro ve quiénes forman el grupo, con su nombre visible y desde cuándo
pertenecen.

## Invitaciones

### NUC-006 — Cualquier miembro invita
Cualquier miembro del grupo PUEDE generar una invitación, que se comparte como
un enlace.

### NUC-007 — Caduca a los siete días
Una invitación caduca **siete días** después de crearse.

### NUC-008 — Un solo uso
Una invitación aceptada no puede volver a usarse.

### NUC-009 — Revocable
Cualquier miembro del grupo PUEDE revocar una invitación pendiente, la haya
creado o no. Una invitación revocada ya no se puede aceptar.

### NUC-010 — Estado efectivo
El estado de una invitación se deriva en el momento de consultarla: aceptada y
revocada prevalecen sobre la caducidad, incluso si la fecha ya pasó. Una
invitación pendiente cuya fecha de expiración ya pasó está caducada; en el
instante exacto de expiración todavía es válida.

### NUC-011 — Aceptar da acceso
Aceptar una invitación válida convierte al usuario en miembro y le da acceso
inmediato a las tareas y los miembros del grupo.

### NUC-012 — Aceptar exige sesión
Aceptar una invitación exige haber iniciado sesión.

### NUC-013 — Ser ya miembro no consume la invitación
Quien ya pertenece al grupo no puede aceptar otra invitación al mismo grupo, y
esa invitación sigue disponible para otra persona.

### NUC-014 — Cada fallo dice su motivo
Un intento fallido de aceptar DEBE distinguir el motivo: la invitación no
existe, ha caducado, fue revocada, ya se usó, o ya eres miembro del grupo.

## Salir de un grupo

### NUC-015 — Abandonar
Un miembro PUEDE abandonar un grupo. Deja de ver el grupo y sus tareas, y el
grupo sigue existiendo para el resto de miembros.

### NUC-016 — Abandonar sin ser miembro
Intentar abandonar un grupo al que no perteneces se rechaza indicando que no
eres miembro.

### NUC-017 — El último apaga la luz
Cuando el último miembro abandona un grupo, el grupo se disuelve y desaparecen
con él sus tareas y sus invitaciones.

### NUC-018 — Avisar antes de disolver
Antes de que el último miembro abandone un grupo, la app DEBE advertirle de que
el grupo se disolverá y sus tareas compartidas se borrarán, y pedirle
confirmación. Abandonar un grupo con más miembros también se confirma, avisando
de que las tareas personales y los otros grupos no se ven afectados.

### NUC-019 — Salir de un grupo no toca los demás
Abandonar un grupo no afecta a los otros grupos del usuario ni a sus tareas
personales.

## Conexión

### NUC-020 — Las acciones de grupo exigen conexión
Crear un grupo, invitar, revocar, aceptar y abandonar EXIGEN sesión iniciada y
conexión. Sin conexión, la app avisa en lugar de encolar la acción. Es una
excepción deliberada al carácter local-first, que la constitución reserva a los
flujos de tareas.

### NUC-021 — Los grupos se consultan sin conexión
La lista de grupos y sus miembros DEBE poder consultarse sin conexión, con los
últimos datos conocidos.
