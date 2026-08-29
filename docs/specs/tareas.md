# Tareas

Una tarea es una cosa que hay que hacer, opcionalmente con fecha, opcionalmente
repetida en el tiempo. Es el núcleo de la app: el resto de dominios se apoyan en
este vocabulario.

## Creación e identidad

### TAR-001 — Nombre obligatorio
Una tarea DEBE tener nombre. Se recortan los espacios de los extremos; un nombre
vacío o de solo espacios se rechaza con un error de validación.

### TAR-002 — Fecha opcional
Una tarea PUEDE tener fecha (día, sin hora). Sin fecha significa **"para hacer
ya"**, no "sin importancia". Una fecha con formato inválido se rechaza.

### TAR-003 — Descripción opcional
Una tarea PUEDE tener una descripción de texto libre multilínea. Se recortan los
extremos y se conservan los saltos de línea internos; una descripción vacía o de
solo espacios equivale a no tenerla.

### TAR-004 — El ámbito se fija al crear
Una tarea nace personal o dentro de un grupo, y ese ámbito **no se puede cambiar
después**: editarla nunca la mueve de ámbito.

## Estado

### TAR-005 — Pendiente o hecha
Una tarea está pendiente o hecha. Completarla registra el día en que se hizo y
quién la hizo; sin sesión iniciada no se registra quién.

### TAR-006 — Completar es idempotente
Volver a completar una tarea ya hecha no cambia su fecha de completado ni genera
una nueva instancia de la serie.

### TAR-007 — Se puede deshacer
Una tarea hecha PUEDE volver a pendiente, olvidando la fecha y el autor del
completado. Deshacer una tarea que ya está pendiente no tiene efecto.

## Recurrencia

### TAR-008 — Patrón de repetición
Una tarea PUEDE repetirse según una frecuencia (diaria, semanal, mensual o
anual), un intervalo de al menos 1, y un **ancla**: desde la finalización (por
defecto) o desde la fecha prevista.

### TAR-009 — El ancla "fecha prevista" exige fecha
Una tarea anclada a su fecha prevista DEBE tener fecha. La combinación contraria
se rechaza al crear y al editar.

### TAR-010 — Completar genera la siguiente instancia
Al completar una instancia de una serie, el sistema DEBE materializar la
siguiente, con la misma configuración y con fecha calculada desde la base que
marca el ancla: el día en que se completó, o la fecha prevista de la instancia.

### TAR-011 — Cálculo de la próxima fecha
Diaria y semanal suman días naturales. Mensual y anual avanzan meses o años
naturales y **recortan al último día válido** cuando el mes destino es más
corto: el 31 de enero más un mes cae el 28 o 29 de febrero; el 29 de febrero más
un año cae el 28.

### TAR-012 — La siguiente instancia no se duplica
Dos dispositivos que completen la misma instancia DEBEN converger en una sola
tarea siguiente, no en dos. Materializar una instancia que ya existe no tiene
efecto.

### TAR-013 — Deshacer retira la instancia generada
Deshacer una instancia completada retira la siguiente instancia que se generó,
siempre que siga pendiente y sin tocar. El efecto DEBE alcanzar a todos los
dispositivos, no solo a aquel donde se deshace.

### TAR-014 — Saltar una ocurrencia
Una ocurrencia PUEDE saltarse sin completarla: la tarea avanza a la fecha del
siguiente intervalo y sigue pendiente.

### TAR-015 — Dejar de repetir
Una serie PUEDE dejar de repetirse: la tarea pasa a ser única. Las instancias ya
creadas se conservan.

## Urgencia

### TAR-016 — Margen de urgencia opcional
Una tarea PUEDE tener un margen de urgencia en días. Sin margen, una tarea
**nunca es urgente**, por muy vencida que esté. Un margen que no sea un número
entero mayor o igual que cero se rechaza con un error de validación, tanto si es
negativo como si no es un número.

### TAR-017 — Cuándo una tarea es urgente
Una tarea es urgente cuando han pasado al menos tantos días como su margen desde
su **fecha de referencia**: su fecha, o su día de creación si no tiene fecha. Un
margen de 0 la hace urgente al llegar la referencia.

### TAR-018 — La urgencia cambia sola
Una tarea se vuelve urgente por el mero paso del tiempo, sin que nadie la toque.

## Edición

### TAR-019 — Solo se editan las pendientes
Una tarea completada no se edita.

### TAR-020 — Qué se puede cambiar
Son editables el nombre, la fecha, la descripción, el margen de urgencia, la
recurrencia, el asignado y el proyecto. NO cambian nunca: la identidad de la
tarea, su dueño, su ámbito, su estado de completado ni su fecha de creación.

### TAR-021 — Editar sin margen lo quita
Editar una tarea sin indicar margen de urgencia se lo quita: pasa a no ser
urgente nunca.

### TAR-022 — Activar y desactivar la repetición
Activar la repetición en una tarea única estrena una serie nueva. Cambiar la
cadencia de una tarea que ya se repetía conserva su serie. Desactivarla la
convierte en tarea única.

## Ámbito y asignación

### TAR-023 — El asignado es cosa de grupo
Solo una tarea de grupo PUEDE tener asignado. En una tarea personal el asignado
se ignora siempre.

### TAR-024 — Sin asignar la hace cualquiera
Una tarea de grupo sin asignado no es de nadie en particular: cualquier miembro
puede hacerla.

### TAR-025 — Qué cuenta como "mía"
Son mías mis tareas personales y las de grupo asignadas a mí. Una tarea de grupo
sin asignar, o asignada a otra persona, no es mía.

## Proyectos

### TAR-026 — Proyecto opcional
Una tarea PUEDE pertenecer a un proyecto, que la agrupa con otras. Sin proyecto
es igual de válida.

### TAR-027 — Filtrar por proyecto
Las tareas PUEDEN filtrarse por proyecto. Sin filtro se ven todas.

## Comentarios

### TAR-028 — Comentar una tarea
Una tarea PUEDE tener comentarios de texto. Un comentario vacío o de solo
espacios se rechaza; el texto se recorta.

### TAR-029 — El comentario hereda el ámbito
Un comentario pertenece a la tarea y hereda su ámbito: en una tarea de grupo lo
ven todos los miembros; en una personal, solo su dueño.

### TAR-030 — Se distingue un comentario editado
Un comentario editado después de escribirse se muestra como tal.

### TAR-031 — Solo el autor edita o borra
Editar o borrar un comentario es potestad exclusiva de quien lo escribió.

### TAR-032 — Comentarios a lo largo de una serie
En una tarea recurrente se ven los comentarios de la instancia actual y, además,
los de las instancias anteriores que tengan alguno, agrupados por instancia y de
la más reciente a la más antigua.
