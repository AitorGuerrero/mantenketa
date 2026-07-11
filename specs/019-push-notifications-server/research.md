# Phase 0 Research: Notificaciones push diarias (servidor)

**Feature**: 019-push-notifications-server · 2026-07-11

Contexto: la feature 016 entregaba el aviso desde local (Periodic Background
Sync) y no es fiable (iOS no lo soporta; Android lo condiciona al engagement
score). Esta feature migra a **Web Push de servidor**. Decisiones abajo.

## D1 — Emisor programado: Cloudflare Worker con Cron Trigger (dedicado)

- **Decisión**: Un **Worker de Cloudflare nuevo y dedicado** (`apps/notifier`) con
  `[triggers].crons`, separado del Worker de assets estáticos existente
  (`apps/web/wrangler.jsonc`, que solo sirve `dist/`). Se ejecuta cada **15 min**
  (para cumplir SC-001, ±15 min). En cada ejecución lee las preferencias activas
  desde Supabase, calcula el resumen de cada usuario "vencido" y envía Web Push.
- **Rationale**:
  - El usuario eligió explícitamente "Web Push + cron" con Cloudflare Cron.
  - Mismo toolchain TS/pnpm/wrangler que la app → **reutiliza la lógica pura**
    (`buildDailySummary`, `isUrgent`, `isDone`, tipos `Task`, helpers de fecha)
    sin duplicarla (Principio II) ni divergir a Deno.
  - `[triggers].crons` es nativo: no hay que habilitar `pg_cron`/`pg_net`.
  - Sigue siendo **un solo entorno de producción** (Principio VI): dos servicios
    Worker (assets + notifier) alimentados desde `main`, un único proyecto
    Supabase. No se añade staging ni canary.
  - Coste efectivo cero (Principio V): Workers Cron entra en el plan gratuito;
    una ejecución cada 15 min ≈ 2 880/mes.
- **Alternativa considerada**: **Supabase Edge Function (Deno) + pg_cron/pg_net**.
  Ventaja: mantiene la service_role key dentro de Supabase (no se copia a
  Cloudflare) y co-localiza el acceso a Postgres. Rechazada porque: (a) el
  runtime Deno diverge del toolchain de la app y complica reutilizar los módulos
  puros; (b) exige habilitar y programar `pg_cron` + `pg_net`; (c) el usuario
  pidió Cloudflare. Se documenta como plan B si la gestión de la service_role en
  Cloudflare resultara indeseable.
- **Se descarta** meter el `scheduled()` en el Worker de assets: ese Worker es
  solo-assets (SPA fallback) y añadirle `main` + fetch enturbia su cometido.
  Worker dedicado = separación limpia.

## D2 — Acceso a datos desde el emisor: service_role vía RPC acotada

- **Decisión**: El notifier lee con la **service_role key** (secreto del Worker),
  pero **no** hace `select *` libre: usa una función Postgres `SECURITY DEFINER`
  `due_daily_summaries(p_now timestamptz)` que devuelve, por usuario "vencido",
  los datos mínimos para construir el aviso (conteos ya derivados en SQL **o** las
  filas de tareas pendientes + preferencia). El Worker marca el envío llamando a
  `mark_daily_summary_sent(p_user uuid, p_now timestamptz)`.
- **Rationale**: leer "las tareas de todos los usuarios" es inherentemente una
  operación cross-tenant privilegiada; no hay forma de hacerla bajo RLS de un
  usuario. Encapsularla en RPCs acotadas hace el uso de la clave auditable y
  reduce la superficie (Principio VII: explícito sobre mágico). La service_role
  key nunca llega al cliente.
- **Riesgo**: la service_role key vive ahora también en secretos de Cloudflare
  (`wrangler secret put SUPABASE_SERVICE_ROLE_KEY`). Aceptado; es la misma clave
  ya presente en `.env.local` para tests RLS. Nunca se expone en el bundle
  cliente (solo `VITE_`-vars lo hacen, y esta no lo es).
- **Alternativa**: `supabase-js` con service_role y consultas directas. Válido,
  pero las RPCs acotan mejor y permiten hacer el cálculo de "vencidos" en SQL.
  Decisión final entre "conteos en SQL" vs "filas + cálculo en TS" se fija en
  data-model/contracts: se hará **cálculo en TS** reutilizando `buildDailySummary`
  (Principio II — una sola definición de la regla), y la RPC solo devuelve las
  filas de tareas pendientes + la preferencia.

## D3 — Entrega: Web Push estándar (VAPID), sin proveedor de pago

- **Decisión**: Web Push nativo del navegador con **VAPID**. Par de claves VAPID
  generado una vez: pública incrustada en el cliente como `VITE_VAPID_PUBLIC_KEY`;
  privada como secreto del notifier (`VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`).
- **Rationale**: gratis y estándar en Android Chrome e iOS 16.4+ (PWA instalada);
  Principio V. Sin Firebase/OneSignal ni coste mensual.
- **Librería en Workers**: se usa una librería de web-push **compatible con el
  runtime de Workers** (Web Crypto: ECDSA P-256 para el JWT VAPID; AES-GCM+HKDF
  `aes128gcm` para el payload). El `web-push` de Node **no** sirve en Workers. Se
  fija la elección concreta (p. ej. `@block65/webcrypto-web-push` u
  equivalente) en la fase de tasks tras verificar compatibilidad con
  `compatibility_date` y `nodejs_compat` si hiciera falta.
- **Payload**: JSON `{ title, body, url }` cifrado; el SW lo muestra.

## D4 — Zona horaria y cadencia: preferencia con IANA tz + gate por ejecución

- **Decisión**: La preferencia guarda `time` ("HH:MM") y `timezone` (IANA, p. ej.
  `Europe/Madrid`), capturada del dispositivo al activar
  (`Intl.DateTimeFormat().resolvedOptions().timeZone`). El cron corre cada 15 min;
  en cada ejecución, para cada usuario, se calcula su hora/día local con
  `Intl.DateTimeFormat` y una función pura decide "avisar si el día local ≠
  last_notified_day Y la hora local ≥ time" (misma semántica de cota inferior que
  la 016 `shouldNotifyNow`, pero server-side y con tz explícita).
- **Rationale**: un cron no puede disparar a la hora local exacta de cada usuario;
  ejecutar cada 15 min y filtrar da precisión ≤15 min, cumpliendo SC-001 (±15 min).
  `Intl` está disponible en el runtime de Workers.
- **Alternativa**: fijar hora UTC única para todos → hora local incorrecta;
  rechazada.

## D5 — Definición de "nuevas" y "primer aviso" (reutiliza 016)

- **Decisión**: "pendientes" = tareas con `completed_at IS NULL` visibles para el
  usuario; "nuevas" = pendientes con `created_at > last_summary_at`. Primer aviso
  (`last_summary_at` null) ⇒ nuevas = 0. Idéntico a `buildDailySummary` (016), que
  se reutiliza tal cual.
- **Alcance de "sus tareas"** (decisión del usuario): se cuentan las tareas
  **propias y las de sus núcleos compartidos** — misma visibilidad que la RLS de
  `tasks_select`: `owner_id = user OR nucleus_id IN my_nucleus_ids()`. Es más
  completo (el usuario ve todo lo pendiente que le concierne). **Consecuencia
  aceptada**: varios miembros de un mismo núcleo pueden recibir aviso de la misma
  tarea compartida. (Se refleja en la RPC de D2 y en `data-model.md`.)

## D6 — Modelo de datos: dos tablas nuevas, tenant-ready + RLS

- **Decisión**: nuevas tablas `push_subscriptions` y `notification_prefs`, ambas
  con `user_id` desde su primera migración (Principio VIII), RLS "cada usuario
  solo ve/gestiona lo suyo". Los campos server-only de `notification_prefs`
  (`last_summary_at`, `last_notified_day`) los escribe solo el notifier
  (service_role); se protegen de escritura del cliente con un trigger o
  columna/tabla aparte. Detalle en `data-model.md`.
- **Rationale**: la preferencia de aviso **debe** llegar al servidor (a diferencia
  de la 016, device-local). Tenancy + RLS obligatorios (Principios VIII, IV).
- **Tests RLS** (Principio IV): pruebas de aislamiento demostrando que un usuario
  no lee/escribe suscripciones ni preferencias de otro, en `test:rls`.

## D7 — Cliente: alta de suscripción + sincronización de preferencia

- **Decisión**: `NotificationsPanel` + `dailySummaryClient` se reescriben: al
  activar (gesto), `Notification.requestPermission()` →
  `registration.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey
  })` → upsert de la suscripción y de la preferencia (enabled/time/timezone) en
  Supabase vía `supabase-js`. Espejo local en Dexie `meta` para mostrar el estado
  offline. Desactivar: `subscription.unsubscribe()` + borrar fila +
  `enabled=false`.
- **Rationale**: la suscripción y la preferencia son la entrada del servidor
  (US2). El alta requiere red; sin red la activación queda "pendiente" y se
  completa al reconectar (Offline Behavior del spec).

## D8 — Service worker: `push` en vez de `periodicsync`

- **Decisión**: `sw.ts` añade handler `push` (parsea el JSON y
  `showNotification`) y conserva `notificationclick`. Se **elimina** el handler
  `periodicsync`, `runDailySummary`, y `src/sw/readTasks.ts` (ya no se lee IDB en
  el SW). Se elimina `src/types/periodic-sync.d.ts`. Se conserva el app-shell
  (precache/routing) y la config `injectManifest` (ahora justificada por el
  handler `push`).
- **Rationale**: retirada limpia de la 016 (US3, FR-013) para no duplicar avisos.
  `injectManifest` sigue siendo necesario (SW personalizado).

## D9 — Reutilización de la lógica pura sin duplicar (Principio II/VII)

- **Decisión**: el notifier importa los módulos puros existentes
  (`domain/dailySummary`, `domain/urgency`, `domain/task`, `domain/date`,
  `notifications/keys` para `DEFAULT_TIME`) del paquete `@mantenketa/web` como
  dependencia de workspace (subpath/tsconfig paths), sin copiar código.
- **Rationale**: Principio II (una definición por concepto) y VII (sin abstracción
  prematura: no se crea `packages/domain` porque bastan importaciones directas de
  workspace; si el acoplamiento resultara incómodo en tasks, extraer esos 4-5
  ficheros puros a `packages/domain` queda como refactor acotado, ya justificado
  por dos consumidores).

## Unchanged

- Esquema de `tasks`, sync, LWW y RLS de tareas: **sin cambios**. Esta feature
  solo lee tareas (vía RPC) y añade tablas de suscripción/preferencia.
- Auth (Google SSO), Dexie local-first, y el flujo offline de tareas: intactos.
