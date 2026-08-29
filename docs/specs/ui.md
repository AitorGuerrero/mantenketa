# Interfaz

Cómo se presentan y se manejan las tareas. Diseñada para móvil primero
(constitución, Principio IX). El comportamiento de las tareas está en
[tareas](tareas.md); aquí solo cómo se ven y se tocan.

## La lista

### UI-001 — Una sola lista agrupada
La pantalla principal es una lista de tareas repartidas en tres grupos: **ya**,
**pronto** y **hechas**. Cada tarea aparece en exactamente uno.

### UI-002 — Qué va en "ya"
Van a **ya** las pendientes sin fecha y las de hoy o antes. Las de fecha pasada
se marcan como vencidas; las de hoy no.

### UI-003 — Qué va en "pronto"
Van a **pronto** las pendientes con fecha futura, ordenadas de la más próxima a
la más lejana.

### UI-004 — Orden dentro de "ya"
Primero las urgentes. Después las vencidas, de la más antigua a la más reciente;
luego las de hoy; luego las que no tienen fecha. Dentro de cada bloque, por
orden de creación.

### UI-005 — Qué va en "hechas"
Las completadas, de la más reciente a la más antigua, **como mucho cinco**. Una
tarea completada nunca aparece en ya o pronto, tenga la fecha que tenga.

### UI-006 — Cuánto lleva vencida
El retraso de una tarea vencida se expresa en días hasta siete, y en semanas
completas a partir de ahí.

### UI-007 — Etiqueta de ámbito
Cada tarea muestra a qué pertenece: personal o el nombre de su grupo.

### UI-008 — Las tareas de otros se atenúan
Una tarea de grupo asignada a otra persona se muestra atenuada: se ve, pero no
reclama tu atención.

### UI-009 — Cadencia visible
Una tarea que se repite muestra su cadencia en lenguaje natural: "cada día",
"cada 3 meses".

## Gestos

### UI-010 — Deslizar para completar o devolver
Deslizar una fila hacia la **derecha** completa la tarea; hacia la **izquierda**
la devuelve a pendiente. Hace falta superar un umbral de arrastre: un
desplazamiento corto no hace nada y la fila vuelve a su sitio.

### UI-011 — El gesto no secuestra el scroll
El deslizamiento horizontal se distingue del desplazamiento vertical de la
lista: mover el dedo para hacer scroll nunca dispara una acción.

### UI-012 — Respetar la preferencia de movimiento
Con la preferencia del sistema de reducir el movimiento activada, la app
prescinde de las animaciones del gesto.

## Pantallas y confirmaciones

### UI-013 — La invitación tiene su propia pantalla
Un enlace de invitación abre una pantalla dedicada que explica a qué grupo se
entra y permite aceptarla, también si hay que iniciar sesión primero.

### UI-014 — Confirmar lo irreversible
Toda acción que destruye datos sin vuelta atrás DEBE pedir confirmación
explicando qué se pierde: borrar un comentario, borrar un proyecto y abandonar
un grupo (ver `NUC-018`).

### UI-015 — Crear es personal por defecto
Al crear una tarea, el ámbito por defecto es personal; los grupos se eligen
explícitamente y solo se ofrecen aquellos a los que perteneces.
