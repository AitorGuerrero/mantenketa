# Plan — 005 El aviso diario debe llegar de verdad

Basado en el research aprobado y en la spec ya ajustada por el cambio 006
(`NOT-011`, `NOT-012`).

> **Bloqueo.** Los pasos 2 a 5 necesitan un Supabase operativo; hoy el proyecto
> no resuelve. El paso 1 **sí se puede hacer ahora** y es el que más protege:
> concentra en funciones puras las decisiones que de otro modo quedarían
> enterradas en el Worker, donde no hay forma de probarlas.

## Enfoque

El servidor **despierta**, el dispositivo **decide y muestra**. Un Worker
programado consulta qué suscripciones tienen su hora cumplida y les envía un
push sin contenido; el service worker se despierta, calcula el resumen con la
lógica que ya existe y lo muestra.

De ahí sale una propiedad que conviene no perder de vista: **el Worker nunca lee
tareas**. Solo necesita destinos y horas, así que un fallo en él no puede
exponer el contenido de nadie.

## Ficheros

| Fichero | Qué |
|---|---|
| `supabase/migrations/<ts>_push_subscriptions.sql` | Nuevo. Tabla con dueño y RLS. |
| `apps/web/src/domain/dailySummary.ts` | Generalizar la decisión horaria a una zona horaria dada. |
| `apps/web/src/domain/dailySummary.test.ts` | Sus tests. |
| `apps/web/src/domain/pushConditions.ts` + test | Nuevo. Qué condición falta para el aviso fiable. |
| `apps/web/worker/scheduled.ts` | Nuevo. Manejador programado y envío. |
| `apps/web/wrangler.jsonc` | Disparador cada 15 min y punto de entrada. |
| `apps/web/src/notifications/dailySummaryClient.ts` | Suscribir, dar de baja, guardar hora y zona. |
| `apps/web/src/components/NotificationsPanel.tsx` | Decir qué falta (`NOT-003`). |
| `apps/web/src/sw.ts` | Manejador `push`; retirar el disparo por `periodicsync`. |
| `apps/web/tests/integration/rls-push.test.ts` | Nuevo. Aislamiento de suscripciones. |

## Orden de trabajo

**1. Las decisiones, en funciones puras (`NOT-005`, `NOT-006`, `NOT-011`,
`NOT-003`). No bloqueado.**
La decisión "¿le toca a esta suscripción?" ya existe para el dispositivo
(`shouldNotifyNow`): se generaliza para recibir una zona horaria IANA, de modo
que el Worker y el cliente compartan una sola regla. Y una función nueva que,
dada la sesión y la plataforma, dice **qué condición falta** para el aviso
fiable. Tests primero, citando los IDs.

**2. La tabla (`NOT-012`, Principio VIII).**
Una fila por dispositivo: dueño, destino del push y sus claves, hora elegida,
zona horaria IANA y día del último aviso. RLS: cada usuario solo ve y toca las
suyas. Tests de RLS antes de escribir el Worker.

**3. El Worker (`NOT-005`, `NOT-006`).**
Disparador cada 15 minutos en el mismo Worker que ya sirve la app —Cloudflare
admite activos estáticos y manejador programado juntos—, que selecciona las
suscripciones que toca usando la función pura del paso 1, envía y marca el día.
Un destino caducado (410) **borra su fila**: sin eso, la tabla acumula basura y
se reintenta para siempre.

Librería de envío: una de las que funcionan sobre WebCrypto, decidida aquí con
tres criterios anotados en el commit — sin dependencias transitivas, `aes128gcm`
y licencia compatible con AGPL. `web-push` queda descartada por el research.

Secretos del Worker, nunca en el repositorio: clave privada VAPID, sujeto VAPID
y credenciales de servicio de Supabase. La clave pública se hornea en el cliente.

**4. El cliente (`NOT-001`, `NOT-002`, `NOT-003`, `NOT-004`, `NOT-010`,
`NOT-012`).**
Al activar: pedir permiso, suscribirse y guardar la fila con la hora y la zona
del dispositivo. Al desactivar: cancelar la suscripción y borrar la fila. Al
cambiar la hora: actualizar la fila. Si falta una condición de `NOT-011`,
decirlo en lugar de dar el aviso por activado.

**5. El service worker (`NOT-007`, `NOT-008`, `NOT-009`).**
Manejador `push` que reutiliza el cálculo del resumen tal cual y muestra la
notificación. Se retira el disparo por `periodicsync` y su registro: dos
disparadores independientes avisarían dos veces el mismo día.

**6. Verificación.** `pnpm test`, `pnpm lint`, `pnpm build`, `test:rls`, y una
prueba manual de entrega real en un dispositivo Android y en un iPhone con la
app instalada.

## Cómo se verifica cada requisito

| Requisito | Cómo | Automático |
|---|---|---|
| `NOT-005`, `NOT-006` — a quién toca avisar y cuándo | Tests de la función pura, con varias zonas horarias | Sí |
| `NOT-011`, `NOT-003` — qué condición falta | Tests de la función pura | Sí |
| `NOT-012` — una suscripción es de su dueño | Tests de RLS | Sí |
| `NOT-007`, `NOT-008`, `NOT-009` — contenido del resumen | Tests que ya existen, intactos | Sí |
| `NOT-001`, `NOT-002`, `NOT-004`, `NOT-010` — alta, baja y hora | e2e con permiso concedido | Parcial |
| **Que el aviso llegue de verdad** | Prueba manual en Android y en iPhone instalado | **No** |

El último es el que da nombre al cambio y no tiene forma automática: exige un
dispositivo real, un servicio de push real y esperar. Un test que lo simulara
solo probaría el simulador.

## Riesgos

- **Las claves VAPID no se rotan.** Cambiarlas invalida todas las suscripciones
  y deja a todo el mundo sin aviso, en silencio. Se generan una vez y se
  guardan fuera del repositorio.
- **El Worker usa credenciales de servicio y salta RLS.** Se acota por diseño:
  solo toca la tabla de suscripciones y nunca las tareas.
- **Doble aviso** si se despliega el push sin retirar el mecanismo actual. Por
  eso el paso 5 va en el mismo cambio, no después.
- **iPhone sin la app instalada** se queda sin aviso fiable. Está escrito en
  `NOT-011`, pero conviene que la interfaz lo diga bien, no como un error.
- **Coste** (Principio V): 96 ejecuciones diarias del disparador, muy dentro de
  la capa gratuita.

## Trabajo posterior, fuera de este cambio

`NOT-005` dice que la hora es una cota inferior y que el aviso "puede llegar
después". Con el disparo cada quince minutos esa holgura se estrecha mucho y el
requisito se queda impreciso. Entra por `/cambio`, no aquí.
