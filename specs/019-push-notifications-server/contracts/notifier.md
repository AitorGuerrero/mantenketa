# Contracts: Notificaciones push diarias (servidor)

**Feature**: 019-push-notifications-server · 2026-07-11

Interfaces que introduce la feature: (1) RPCs Postgres para el notifier, (2) el
contrato del Worker cron, (3) el payload Web Push, (4) el flujo de alta/baja de
suscripción desde el cliente.

## 1. RPCs Postgres (SECURITY DEFINER) — llamadas por el notifier con service_role

Todas `security definer set search_path = ''`, `revoke ... from public, anon`.
El notifier autentica con la service_role key (no con un JWT de usuario).

### `due_daily_summaries()`

Devuelve, para cada usuario con `notification_prefs.enabled = true`, su
preferencia y sus tareas pendientes propias. El filtrado de "vencido" y el cálculo
del resumen ocurren en el Worker (TS).

```sql
-- returns setof:
--   user_id           uuid
--   time              text        -- 'HH:MM'
--   timezone          text        -- IANA
--   last_summary_at   timestamptz -- null si nunca
--   last_notified_day date        -- null si nunca
--   pending_tasks     jsonb       -- array de { id, name, created_at, task_date, urgency_margin }
```

- `pending_tasks` = tareas pendientes **visibles** para el usuario:
  `(owner_id = user_id OR nucleus_id IN public.my_nucleus_ids_for(user_id))
  AND completed_at IS NULL` (alcance: propias + núcleos compartidos — D5). Como la
  RPC es `SECURITY DEFINER` y recibe/itera `user_id`, la pertenencia a núcleos se
  resuelve por `user_id` (no por `auth.uid()`).
- Vacío si no hay usuarios habilitados.

### `mark_daily_summary_sent(p_user uuid, p_now timestamptz, p_day date)` → void

Escribe `notification_prefs.last_summary_at = p_now`,
`last_notified_day = p_day` para `p_user`. Idempotente por día.

### `get_user_push_subscriptions(p_user uuid)`

```sql
-- returns setof: endpoint text, p256dh text, auth text
```

### `delete_push_subscription(p_endpoint text)` → void

Borra la fila de `push_subscriptions` con ese `endpoint` (limpieza tras 404/410,
FR-011).

> Todas las anteriores son opcionales como RPC (el service_role podría hacer
> `select`/`update`/`delete` directo). Se prefieren RPCs acotadas por contrato
> explícito (Principio VII). La decisión final RPC-vs-directo se cierra en tasks;
> el **comportamiento** es el descrito aquí sea cual sea el mecanismo.

## 2. Worker cron (`apps/notifier`)

### Trigger

```jsonc
// apps/notifier/wrangler.jsonc
{
  "name": "mantenketa-notifier",
  "main": "src/index.ts",
  "compatibility_date": "2026-06-13",
  "triggers": { "crons": ["*/15 * * * *"] }  // cada 15 min → SC-001 ±15 min (D4)
}
```

### Secretos (wrangler secret put)

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (p. ej. `mailto:...`)

### Algoritmo `scheduled(event, env, ctx)`

```text
now ← new Date(event.scheduledTime)
rows ← due_daily_summaries()
for row in rows:
  if not dueNow(now, row.timezone, row.time, row.last_notified_day): continue
  today ← localDay(now, row.timezone)               // YYYY-MM-DD en tz del usuario
  summary ← buildDailySummary(row.pending_tasks, today, row.last_summary_at)
  payload ← { title: 'Mantenketa — tu día', body: formatBody(summary), url: '/' }
  subs ← get_user_push_subscriptions(row.user_id)
  for sub in subs:
    result ← webPush(sub, payload, vapid)
    if result.status in (404, 410): delete_push_subscription(sub.endpoint)
  mark_daily_summary_sent(row.user_id, now, today)   // una vez por usuario/día (FR-009)
```

- `dueNow` y `formatBody`/`buildDailySummary` son **funciones puras reutilizadas**
  (Principio II). `dueNow` es nueva y va **test-first** (Principio IV).
- Un fallo de envío a un dispositivo no aborta el resto; se registra.
- El marcado `mark_daily_summary_sent` se hace aunque no haya suscripciones
  válidas, para no reintentar el cálculo ese día.

## 3. Payload Web Push

Cuerpo cifrado (aes128gcm) cuyo texto plano es JSON:

```json
{ "title": "Mantenketa — tu día", "body": "1 nueva · 0 urgentes · 3 pendientes", "url": "/" }
```

- `body` idéntico a la 016: `"{n} nuevas · {n} urgentes · {n} pendientes"`, con
  segunda línea de nombres urgentes si los hay; o `"No tienes tareas pendientes
  🎉"` si `pendingCount === 0`.

### Handler en `sw.ts`

```ts
self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {}
  event.waitUntil(self.registration.showNotification(data.title ?? 'Mantenketa', {
    body: data.body ?? '',
    tag: 'daily-task-summary',      // colapsa: nunca apila
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { url: data.url ?? '/' },
  }))
})
// notificationclick: sin cambios (focus/openWindow a data.url) — FR-010
```

## 4. Flujo cliente: alta/baja de suscripción (`dailySummaryClient` reescrito)

### `enableDailySummary(): 'enabled' | 'denied' | 'unsupported'`

```text
if no serviceWorker or no PushManager: return 'unsupported'
if not signedIn: return 'unsupported'          // FR-014 (solo con sesión)
if Notification.requestPermission() !== 'granted': return 'denied'
reg ← await navigator.serviceWorker.ready
sub ← await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VITE_VAPID_PUBLIC_KEY) })
upsert push_subscriptions { user_id, endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh, auth: sub.keys.auth }  on conflict(endpoint)
upsert notification_prefs { user_id, enabled: true, time, timezone }
mirror a Dexie meta (enabled/time/timezone)
return 'enabled'
```

### `disableDailySummary(): void`

```text
sub ← await reg.pushManager.getSubscription()
if sub: delete push_subscriptions where endpoint = sub.endpoint; await sub.unsubscribe()
update notification_prefs set enabled = false where user_id
mirror a Dexie meta (enabled=false)
```

### `setDailySummaryTime(time)` / zona horaria

- `timezone` se captura con `Intl.DateTimeFormat().resolvedOptions().timeZone` al
  activar y al cambiar la hora, y se upserta junto a `time`.

### Estados de UI (`NotificationsPanel`)

- No compatible / sin sesión → mensaje "no disponible" (FR-012).
- `denied` → mensaje de permiso denegado.
- Sin red al activar → estado "pendiente de conexión"; se completa al reconectar.

## Test surface (Principio IV)

- **Unit (test-first)**: `dueNow(now, tz, time, lastNotifiedDay)` y `localDay(now,
  tz)` — lógica temporal/transición. `buildDailySummary` ya cubierto (016).
- **RLS isolation** (`test:rls`): un usuario no puede leer/escribir
  `push_subscriptions` ni `notification_prefs` de otro; el trigger impide que un
  usuario escriba los campos server-only de su propia fila.
- **Integración/manual**: envío Web Push real (VAPID/cifrado) y disparo del cron —
  no CI-testeable de forma fiable; verificación manual documentada en quickstart.
