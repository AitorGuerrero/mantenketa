# Plan — 004 Propagar el borrado de tareas

Basado en el research aprobado: política de borrado con el mismo alcance que la
de modificación, y resurrección aceptada y documentada.

## Enfoque

Espejar el camino que ya funciona para los comentarios, en tres piezas
independientes: **permitir** el borrado en el servidor, **transportarlo** por la
cola de salida, y **encolarlo** donde hoy solo se borra en local.

Se aprovecha además para ajustar una condición que la spec exige y el código no
comprueba: `TAR-013` retira la sucesora si sigue *pendiente y sin tocar*, pero
el código solo mira que esté pendiente. Una sucesora editada por otro miembro se
borraría igual.

## Ficheros

| Fichero | Qué cambia |
|---|---|
| `supabase/migrations/20260829120000_task_delete_policy.sql` | Nuevo. Política `tasks_delete`. |
| `apps/web/src/domain/recurrence.ts` | Nueva función pura: ¿es esta sucesora retirable? |
| `apps/web/src/domain/recurrence.test.ts` | Sus tests. |
| `apps/web/src/data/sync/syncEngine.ts` | `pushTask` atiende `op: 'delete'`. |
| `apps/web/src/data/taskRepository.ts` | `revert` encola el borrado además de aplicarlo. |
| `apps/web/tests/integration/rls-personal.test.ts` | El dueño borra; un extraño no. |
| `apps/web/tests/integration/rls-nucleus.test.ts` | Un miembro borra una tarea de grupo ajena; un extraño no. |

## Orden de trabajo

**1. La política (`SYNC-015`).** Migración con el mismo alcance que
`tasks_update`: dueño o miembro del grupo. Tests de RLS primero: sin la política
fallan, con ella pasan. Es la única pieza que se puede probar de punta a punta
contra la base real, así que va antes que nada.

**2. La condición de retirada (`TAR-013`).** Función pura en el dominio: una
sucesora es retirable si sigue pendiente **y nadie la ha tocado desde que
nació** — se reconoce porque su fecha de modificación sigue siendo la de
creación, que es como la crea el sistema. Test primero, citando `TAR-013`.

**3. El transporte (`SYNC-015`).** En `pushTask`, atender `op: 'delete'` **antes**
de leer la tarea local: en un borrado la fila no existe a propósito, y el orden
inverso daría la entrada por cumplida sin hacer nada. Un error de permiso se
trata como trabajo hecho, para no reintentar lo que nunca se va a poder hacer,
igual que en comentarios.

**4. El encolado (`TAR-013`).** En `revert`, donde hoy se borra la sucesora en
local, encolar además su borrado — solo si la tarea tiene dueño: en modo anónimo
no sale nada del dispositivo, por `SYNC-002`.

**5. Verificación.** `pnpm test`, `pnpm lint`, `pnpm build` y, por tocar RLS,
`pnpm --filter @mantenketa/web test:rls`.

## Cómo se verifica cada requisito

| Requisito | Cómo | Automático |
|---|---|---|
| `SYNC-015` — el servidor acepta el borrado del dueño y del miembro | Tests de RLS nuevos | Sí |
| `SYNC-015` — un extraño no puede borrar | Tests de RLS nuevos | Sí |
| `TAR-013` — solo se retira una sucesora pendiente e intacta | Tests de la función pura | Sí |
| `SYNC-015` — el borrado viaja por la cola | Lectura del código; no hay forma de simular el servidor en la suite | **No** |
| `TAR-013` — deshacer retira la sucesora en otros dispositivos | Exigiría un e2e de dos navegadores contra Supabase real | **No** |

Los dos huecos son reales y no los tapo con tests que no prueban nada. El
segundo es cubrible con la infraestructura que ya existe —`nucleus-tasks`
levanta dos navegadores contra el proyecto real—, pero es un e2e caro y lento
para un caso estrecho; lo dejo propuesto, no hecho.

## Riesgos

- **Un borrado erróneo ahora se propaga.** Antes se quedaba en el dispositivo.
  Lo acota que la única ruta que encola borrados sea deshacer una sucesora
  intacta, y que la condición de retirada se estreche en el paso 2.
- **Cualquier miembro puede borrar tareas de grupo ajenas** llamando a la API
  directamente. Aceptado en el research: ya puede vaciarlas con una
  modificación.
- **Resurrección**: un dispositivo con un cambio pendiente sobre la tarea
  borrada la recreará. Aceptado y sin mitigación en este cambio.

## Trabajo posterior, fuera de este cambio

Abrir un `/cambio` que escriba la limitación de la resurrección en la spec de
`sincronizacion`. `/implementa` no toca specs, y una limitación conocida que
solo vive en un comentario del código se pierde.
