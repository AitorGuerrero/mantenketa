# Phase 1 Data Model: Notificaciones push diarias (servidor)

**Feature**: 019-push-notifications-server · 2026-07-11

Dos tablas nuevas en Supabase (Postgres), ambas *tenant-ready* (Principio VIII):
`user_id` desde la primera migración, RLS "cada usuario solo lo suyo". Sin cambios
en `tasks`. Migración nueva bajo `supabase/migrations/` (nombre
`20260711120000_push_notifications.sql`). Tras aplicarla, regenerar
`apps/web/src/data/database.types.ts` (`supabase gen types`) — Principio II.

## Entidad: `push_subscriptions`

Un dispositivo/navegador de un usuario habilitado para recibir push. Un usuario
puede tener varias (multi-dispositivo, FR-002, US1/AS4).

| Columna       | Tipo          | Notas                                                        |
|---------------|---------------|--------------------------------------------------------------|
| `id`          | uuid PK       | `default gen_random_uuid()`                                  |
| `user_id`     | uuid not null | FK → `profiles(id)` on delete cascade; owner (Principio VIII)|
| `endpoint`    | text not null | URL del push service; **unique** (una fila por endpoint)     |
| `p256dh`      | text not null | Clave pública del cliente (base64url)                        |
| `auth`        | text not null | Secreto de auth del cliente (base64url)                      |
| `created_at`  | timestamptz not null default now() | Alta                                    |
| `last_success_at` | timestamptz | Último envío entregado (para diagnóstico)                 |

- **Índices**: PK; `unique(endpoint)`; `index on (user_id)`.
- **Unicidad**: `endpoint` único global. Un `upsert on conflict (endpoint)`
  reasigna la suscripción al usuario actual si el mismo navegador cambia de cuenta.
- **Ciclo de vida**: se crea al activar (D7); se **elimina** cuando el envío
  devuelve `404/410` (endpoint caducado/revocado, FR-011) o cuando el usuario
  desactiva en ese dispositivo (`unsubscribe`).

### RLS `push_subscriptions`

- `select/insert/update/delete` para `authenticated` con
  `using/with check (user_id = auth.uid())`.
- El notifier (service_role) **bypassa RLS** para leer endpoints al enviar y para
  borrar los caducados.

## Entidad: `notification_prefs`

Preferencia de aviso diario por usuario. Una fila por usuario (PK = `user_id`).
Mezcla campos **editables por el usuario** y **server-only** (escritos solo por el
notifier).

| Columna             | Tipo          | Escritor  | Notas                                            |
|---------------------|---------------|-----------|--------------------------------------------------|
| `user_id`           | uuid PK       | —         | FK → `profiles(id)` on delete cascade            |
| `enabled`           | boolean not null default false | usuario | Interruptor (FR-001/003)              |
| `time`              | text not null default '08:00'  | usuario | "HH:MM", cota inferior (FR-004)       |
| `timezone`          | text not null default 'UTC'    | usuario | IANA, p. ej. `Europe/Madrid` (D4)     |
| `last_summary_at`   | timestamptz   | servidor  | Instante del último aviso; base de "nuevas" (D5) |
| `last_notified_day` | date          | servidor  | Día local del último aviso; anti-duplicado (FR-009)|
| `updated_at`        | timestamptz not null default now() | usuario | LWW de la preferencia               |

- **Validación**: `time` ~ `^([01]\d|2[0-3]):[0-5]\d$` (check constraint);
  `timezone` no vacío. Reutiliza la normalización de `dailySummary.ts` en cliente.
- **Protección de campos server-only**: `last_summary_at` y `last_notified_day`
  **no** pueden ser modificados por `authenticated`. Se garantiza con un trigger
  `BEFORE UPDATE` que, si el rol no es service_role, fuerza `new.last_* =
  old.last_*` (o rechaza). Alternativa evaluada (tabla `notification_state`
  separada) descartada por simplicidad (Principio VII); si el trigger resulta
  frágil se reconsidera.

### RLS `notification_prefs`

- `select` propio: `using (user_id = auth.uid())`.
- `insert` propio: `with check (user_id = auth.uid())`.
- `update` propio: `using/with check (user_id = auth.uid())` — los campos
  server-only quedan protegidos por el trigger anterior, no por RLS.
- Sin `delete` de cliente (la fila persiste; `enabled=false` desactiva).
- Notifier (service_role) bypassa RLS para leer preferencias y escribir `last_*`.

## Estado derivado (no almacenado)

Se calcula en el notifier reutilizando la lógica pura (Principio II):

- **DailySummary** (`domain/dailySummary.ts`): `{ newCount, urgentCount,
  pendingCount, urgentNames }` a partir de las tareas **visibles** del usuario
  (propias + núcleos compartidos, ver RPC) + `today` (local) + `last_summary_at`.
- **Decisión de aviso** (nueva función pura, análoga a `shouldNotifyNow` de 016
  pero con tz): `dueNow(now, timezone, time, lastNotifiedDay) → boolean` — true si
  el día local ≠ `last_notified_day` y la hora local ≥ `time`. **Test-first**
  (Principio IV): es lógica de transición temporal.

## Funciones Postgres (SECURITY DEFINER, para el notifier)

Detalle de firmas en `contracts/`. Resumen:

- `due_daily_summaries()` → filas por usuario con `enabled = true`: `user_id`,
  `time`, `timezone`, `last_summary_at`, `last_notified_day`, y sus **tareas
  pendientes visibles** (`owner_id = user OR nucleus_id IN núcleos del user`,
  `completed_at IS NULL` — propias + compartidas, D5) con `id, name, created_at,
  task_date, urgency_margin`. El Worker filtra "vencidos" con `dueNow` y calcula el
  resumen con `buildDailySummary` (cálculo en TS, no en SQL, para no duplicar la
  regla — D2/D5).
- `mark_daily_summary_sent(p_user uuid, p_now timestamptz, p_day date)` — escribe
  `last_summary_at = p_now`, `last_notified_day = p_day` para ese usuario.
- `get_user_push_subscriptions(p_user uuid)` → `endpoint, p256dh, auth`.
- `delete_push_subscription(p_endpoint text)` — borra una suscripción caducada
  (llamada por el notifier tras 404/410).

> Nota: como el notifier usa service_role (bypassa RLS), podría hacer `select`
> directo. Se envuelve en RPCs `SECURITY DEFINER` acotadas para dejar el contrato
> explícito y auditable (Principio VII) y aislar el esquema del Worker.

## Cliente local (Dexie `meta`) — espejo para offline

Se mantiene un espejo local del estado para render offline (no es la fuente de
verdad del servidor):

- `meta['dailySummaryEnabled']` (bool), `meta['dailySummary.time']` (HH:MM),
  `meta['dailySummary.timezone']` (IANA). Se reutilizan las claves de
  `notifications/keys.ts`; se **eliminan** las obsoletas de la 016
  (`dailySummary.lastSummaryAt`, `dailySummary.lastNotifiedDay`: ahora viven en el
  servidor). `PERIODIC_TAG`/`MIN_INTERVAL_MS` se retiran.

## Migración y limpieza (Principio VIII / retirada 016)

- Migración nueva crea ambas tablas + RLS + trigger + RPCs. No toca `tasks`.
- No hay backfill de datos (las tablas nacen vacías; los usuarios se re-suscriben
  al activar). La preferencia previa de la 016 (device-local) se migra en cliente
  al primer arranque si existía `dailySummaryEnabled=true` (D7/US3-AS2).
