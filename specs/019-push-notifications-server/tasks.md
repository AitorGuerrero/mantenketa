---
description: "Task list for feature 019: notificaciones push diarias (servidor)"
---

# Tasks: Notificaciones push diarias (servidor)

**Input**: Design documents from `/specs/019-push-notifications-server/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/notifier.md, quickstart.md

**Tests**: INCLUIDOS. La constitución (Principio IV) exige test-first para lógica
temporal/transición (`dueNow`, `localDay(tz)`) y tests de aislamiento RLS para las
tablas nuevas. Los tests de push/cron reales son manuales (quickstart.md).

**Organization**: agrupado por historia de usuario. Convención de rutas del
monorepo pnpm (ver plan.md → Project Structure): app en `apps/web/`, Worker cron
en `apps/notifier/`, migraciones en `supabase/migrations/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: claves, scaffolding del Worker y variables de entorno.

- [ ] T001 Generar el par de claves VAPID (`npx web-push generate-vapid-keys`) y registrarlas: pública en `apps/web/.env.local` como `VITE_VAPID_PUBLIC_KEY` y en la config de build del Worker de assets (Cloudflare dashboard); privada guardada para el paso T005. Documentar en `apps/web/.env.example` la línea `VITE_VAPID_PUBLIC_KEY=`
- [ ] T002 [P] Crear el paquete de workspace `apps/notifier/` con `package.json` (name `@mantenketa/notifier`, deps: `@supabase/supabase-js`, una librería web-push compatible con Workers p. ej. `@block65/webcrypto-web-push`; devDep `wrangler`), `tsconfig.json` (strict, lib WebWorker) y añadirlo a `pnpm-workspace.yaml` si hace falta
- [ ] T003 [P] Crear `apps/notifier/wrangler.jsonc` con `name: "mantenketa-notifier"`, `main: "src/index.ts"`, `compatibility_date`, y `triggers.crons: ["*/15 * * * *"]` (cada 15 min para cumplir SC-001 ±15 min; ver contracts/notifier.md §2)
- [ ] T004 [P] Configurar el reuso de la lógica pura: dependencia de workspace de `apps/notifier` sobre `@mantenketa/web` (o `tsconfig` paths) para importar `domain/dailySummary`, `domain/urgency`, `domain/task`, `domain/date`, `notifications/keys` sin duplicar (research D9). Verificar con un import de prueba que `tsc` resuelve
- [ ] T005 Registrar los secretos del notifier con `wrangler secret put` en `apps/notifier/`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (ver quickstart.md §3)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: esquema de BD + RLS + RPCs + tipos generados. Bloquea todas las historias.

**⚠️ CRITICAL**: ninguna historia puede completarse hasta terminar esta fase.

- [ ] T006 Crear la migración `supabase/migrations/20260711120000_push_notifications.sql`: tablas `push_subscriptions` y `notification_prefs` con `user_id` (FK `profiles(id)` on delete cascade), índices y checks descritos en data-model.md; habilitar RLS en ambas
- [ ] T007 En la misma migración, políticas RLS: `push_subscriptions` (select/insert/update/delete propias, `user_id = auth.uid()`); `notification_prefs` (select/insert/update propias; sin delete de cliente) — ver data-model.md
- [ ] T008 En la misma migración, trigger `BEFORE UPDATE` en `notification_prefs` que impide a roles no service_role modificar los campos server-only `last_summary_at` y `last_notified_day` (fuerza `new.* = old.*`)
- [ ] T009 En la misma migración, RPCs `SECURITY DEFINER set search_path=''` (revoke de public/anon): `due_daily_summaries()`, `mark_daily_summary_sent(uuid,timestamptz,date)`, `get_user_push_subscriptions(uuid)`, `delete_push_subscription(text)` con las firmas de contracts/notifier.md §1. `due_daily_summaries()` devuelve las tareas pendientes **propias y de los núcleos del usuario** (`owner_id = user OR nucleus_id in memberships`), `completed_at IS NULL` (alcance: propias + compartidas)
- [ ] T010 Aplicar la migración (`pnpm supabase db push` / local) y regenerar `apps/web/src/data/database.types.ts` con `supabase gen types typescript` (Principio II)
- [ ] T011 [P] Tests de aislamiento RLS (test-first) en `apps/web/src/**/pushNotifications.rls.test.ts` ejecutados por `pnpm test:rls`: un usuario A no puede leer/escribir `push_subscriptions` ni `notification_prefs` de un usuario B; A no puede escribir `last_summary_at`/`last_notified_day` de su propia fila (trigger). Confirmar que fallan antes de T006–T009 o pasan tras aplicarlos

**Checkpoint**: esquema + RLS listos y verificados → pueden empezar las historias.

---

## Phase 3: User Story 1 - Recibir el aviso diario (Priority: P1) 🎯 MVP

**Goal**: el Worker cron calcula el resumen de cada usuario vencido y entrega una
notificación Web Push nativa; el service worker la muestra y abre la app al pulsar.

**Independent Test**: con una fila en `push_subscriptions` y `notification_prefs`
(`enabled=true`, hora inminente) creada manualmente, disparar el cron
(`wrangler dev --test-scheduled`) y comprobar que llega **una** notificación con el
conteo correcto y que al pulsarla se abre `/`.

### Tests for User Story 1 (test-first) ⚠️

- [ ] T012 [P] [US1] Test-first de `dueNow(now, timezone, time, lastNotifiedDay)` en `apps/web/src/domain/dailySummary.test.ts`: true solo si el día local (en tz) ≠ `lastNotifiedDay` y la hora local ≥ `time`; casos de cambio de día y de zona horaria. Confirmar Red antes de implementar
- [ ] T013 [P] [US1] Test-first de `localDay(now, timezone)` en `apps/web/src/domain/date.test.ts` (o el fichero de tests de date): devuelve `YYYY-MM-DD` correcto para varias IANA tz cruzando medianoche. Confirmar Red

### Implementation for User Story 1

- [ ] T014 [US1] Implementar `dueNow(...)` en `apps/web/src/domain/dailySummary.ts` (junto a `shouldNotifyNow`, reutilizando `normalizeTime`) hasta poner en verde T012
- [ ] T015 [US1] Implementar `localDay(now, timezone)` en `apps/web/src/domain/date.ts` usando `Intl.DateTimeFormat(..., { timeZone })` hasta poner en verde T013
- [ ] T016 [P] [US1] Implementar el envío Web Push en `apps/notifier/src/webPush.ts`: firma VAPID (JWT ES256) + cifrado `aes128gcm` del payload JSON `{title,body,url}`, devolviendo el status HTTP del push service (para detectar 404/410)
- [ ] T017 [US1] Implementar la orquestación en `apps/notifier/src/summary.ts`: crear cliente supabase service_role, llamar `due_daily_summaries()`, filtrar con `dueNow`, calcular con `buildDailySummary` (+ `formatBody` reutilizado/portado desde `sw.ts`), obtener suscripciones (`get_user_push_subscriptions`), enviar (T016), borrar caducadas en 404/410 (`delete_push_subscription`), y `mark_daily_summary_sent` una vez por usuario/día (contracts §2)
- [ ] T018 [US1] Implementar el entrypoint `apps/notifier/src/index.ts` con `export default { scheduled(event, env, ctx) { ctx.waitUntil(runDailySummaries(env, new Date(event.scheduledTime))) } }`
- [ ] T019 [US1] Añadir el handler `push` en `apps/web/src/sw.ts` (parsear `event.data.json()`, `showNotification` con tag colapsable, icon/badge, `data.url`); conservar `notificationclick` → `focusOrOpenApp()` (contracts §3)
- [ ] T020 [US1] Verificación local del Worker: `wrangler dev --test-scheduled` en `apps/notifier`, disparar `/__scheduled` con una preferencia + suscripción de prueba y confirmar el envío (quickstart §5.2)

**Checkpoint**: el aviso se entrega end-to-end dada una suscripción existente.

---

## Phase 4: User Story 2 - Activar/desactivar y elegir hora (Priority: P1)

**Goal**: desde Ajustes, el usuario con sesión activa el aviso (permiso + alta de
suscripción push + preferencia sincronizada), elige la hora, y desactiva.

**Independent Test**: activar en un dispositivo → aparecen filas en
`push_subscriptions` y `notification_prefs`; cambiar la hora → se refleja en la
fila; desactivar → suscripción borrada y `enabled=false`.

### Implementation for User Story 2

- [ ] T021 [US2] Reescribir `apps/web/src/notifications/dailySummaryClient.ts`: `dailySummarySupported()` (serviceWorker + PushManager + sesión iniciada), `enableDailySummary()` (permiso → `pushManager.subscribe` con `applicationServerKey` desde `VITE_VAPID_PUBLIC_KEY` → upsert `push_subscriptions` + upsert `notification_prefs {enabled,time,timezone}` vía supabase-js → espejo Dexie `meta`), `disableDailySummary()` (`unsubscribe` + delete fila + `enabled=false`), `setDailySummaryTime(time)` (+ `timezone` de `Intl`) — contracts §4
- [ ] T022 [P] [US2] Añadir helper `urlBase64ToUint8Array` para `applicationServerKey` en `apps/web/src/notifications/` (o inline en el client)
- [ ] T023 [US2] Limpiar `apps/web/src/notifications/keys.ts`: conservar `DEFAULT_TIME` y las claves `meta` de enabled/time; añadir clave de `timezone`; eliminar `PERIODIC_TAG`, `MIN_INTERVAL_MS` y las claves server-only obsoletas (`dailySummary.lastSummaryAt`, `dailySummary.lastNotifiedDay`)
- [ ] T024 [US2] Actualizar `apps/web/src/components/NotificationsPanel.tsx`: interruptor + selector de hora sobre el nuevo client; estados "no disponible" (no compatible / sin sesión, FR-012), "permiso denegado", y "pendiente de conexión" si el alta falla sin red; verificar en viewport estrecho (Principio IX)
- [ ] T025 [US2] Verificar la reactividad del estado (`observeDailySummary` / liveQuery) tras activar/desactivar y tras recargar la app
- [ ] T026 [P] [US2] Test del client de suscripción en `apps/web/src/notifications/dailySummaryClient.test.ts` (Principio IV — tests antes de completar): `dailySummarySupported()` según capacidades/sesión; `enableDailySummary()` devuelve `unsupported`/`denied`/`enabled` según permiso y soporte; `disableDailySummary()` limpia estado. Mockear `serviceWorker`/`pushManager`/`Notification`/supabase-js
- [ ] T027 [P] [US2] Test de componente de `apps/web/src/components/NotificationsPanel.tsx` (React Testing Library): renderiza estado "no disponible" (sin sesión/incompatible, FR-012), "permiso denegado" y el flujo activar/cambiar hora/desactivar; verificado a viewport estrecho (Principio IX)

**Checkpoint**: alta/baja y hora funcionan; combinadas con US1 dan el flujo completo.

---

## Phase 5: User Story 3 - Retirada limpia del mecanismo local 016 (Priority: P2)

**Goal**: eliminar el Periodic Background Sync para que no haya avisos duplicados
y migrar la preferencia previa del usuario.

**Independent Test**: en un dispositivo que tenía el aviso local activo, tras
actualizar no queda ningún `periodicSync` registrado y no llegan avisos locales.

### Implementation for User Story 3

- [ ] T028 [US3] Eliminar el handler `periodicsync` y `runDailySummary`/`formatBody` residual de `apps/web/src/sw.ts` (mantener app-shell Workbox y los handlers `push`/`notificationclick`)
- [ ] T029 [P] [US3] Eliminar `apps/web/src/sw/readTasks.ts` y `apps/web/src/types/periodic-sync.d.ts`; quitar sus referencias e imports
- [ ] T030 [US3] Añadir migración en cliente al arranque (p. ej. en `main.tsx` o initAuth): si existe `meta['dailySummaryEnabled']===true` de la 016 y hay sesión, intentar re-suscribir + upsert de preferencia (reusa `enableDailySummary`); y cancelar cualquier registro previo `reg.periodicSync?.unregister('daily-task-summary')`
- [ ] T031 [P] [US3] Actualizar/retirar `apps/web/src/domain/dailySummary.test.ts` respecto a `shouldNotifyNow` si `shouldNotifyNow` deja de usarse (el notifier usa `dueNow`); decidir si se conserva `shouldNotifyNow` o se elimina, sin romper la cobertura de `buildDailySummary`

**Checkpoint**: no hay rastro funcional de la 016; solo entrega el push de servidor.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T032 [P] Confirmar que `vite.config.ts` sigue en `injectManifest` (justificado ahora por el handler `push`) y que `pnpm --filter @mantenketa/web build` (tsc -b + tsc worker + vite) pasa
- [ ] T033 [P] Documentar en `README.md` el nuevo servicio `mantenketa-notifier` (despliegue `wrangler deploy`, secretos, cron) y la variable de build `VITE_VAPID_PUBLIC_KEY`
- [ ] T034 Ejecutar la verificación manual completa de `quickstart.md §5` en Android Chrome y/o iPhone (PWA instalada): entrega, contenido, anti-duplicado, pulsar, multi-dispositivo, baja, endpoint muerto, retirada 016
- [ ] T035 [P] `pnpm --filter @mantenketa/web test` y `pnpm test:rls` en verde; revisar que no queda `any` sin justificar (Principio II)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias; T002/T003/T004 en paralelo; T001 y T005 (secretos) independientes.
- **Foundational (Phase 2)**: depende de Setup. T006→T007→T008→T009 en la misma migración (secuencial), luego T010 (aplicar+tipos), luego T011 (RLS tests). **Bloquea** todas las historias.
- **US1 (Phase 3)**: tras Foundational. Tests T012/T013 antes que T014/T015. T016 en paralelo con T014/T015. T017 depende de T014/T015/T016. T018 depende de T017. T019 independiente (SW). T020 tras T018/T019.
- **US2 (Phase 4)**: tras Foundational. Depende de que exista `VITE_VAPID_PUBLIC_KEY` (T001) y las tablas (T006–T010). Independiente de US1 en código (se testea sola), pero el flujo end-to-end requiere el handler `push` de US1 (T019). Tests T026/T027 tras su implementación (T021/T024).
- **US3 (Phase 5)**: tras US1 (necesita `push` ya en `sw.ts`) y US2 (reusa `enableDailySummary` en la migración cliente T030).
- **Polish (Phase 6)**: tras las historias deseadas.

### Within Each User Story

- Tests de dominio (T012/T013) y RLS (T011) **test-first**: Red antes de implementar.
- Dominio puro (`dueNow`, `localDay`) antes de la orquestación del notifier.
- Cliente (`dailySummaryClient`) antes del panel de UI.

### Parallel Opportunities

- Setup: T002, T003, T004 en paralelo.
- Foundational: T011 (tests) puede escribirse en paralelo mientras se cierra la migración.
- US1: T012 ∥ T013 (tests); T016 ∥ (T014→T015); T019 ∥ resto.
- US2: T022 ∥ T021; T026 ∥ T027 (tests, tras implementar).
- US3: T029 ∥ T031.
- Polish: T032, T033, T035 en paralelo.

---

## Parallel Example: User Story 1

```bash
# Tests test-first juntos:
Task: "dueNow en apps/web/src/domain/dailySummary.test.ts"
Task: "localDay(tz) en apps/web/src/domain/date.test.ts"

# Implementación paralelizable:
Task: "webPush.ts (VAPID + aes128gcm) en apps/notifier/src/webPush.ts"
Task: "handler push en apps/web/src/sw.ts"
```

---

## Implementation Strategy

### MVP (US1 + US2, ambas P1)

1. Phase 1 Setup → 2. Phase 2 Foundational (CRÍTICA) → 3. Phase 3 US1 → 4. Phase 4 US2.
5. **PARAR y VALIDAR**: activar en un móvil real y recibir el aviso a la hora fijada (quickstart §5).

> Nota: US1 y US2 son ambas P1 porque el valor (recibir el aviso) requiere tanto
> el emisor (US1) como el alta de suscripción (US2). Cada una es testeable de
> forma aislada, pero el demo end-to-end necesita ambas.

### Incremental Delivery

- Foundational listo → US1 (emisor, testeable con suscripción manual) → US2 (alta desde la app) → US3 (retirada 016) → Polish.

---

## Notes

- [P] = ficheros distintos, sin dependencias.
- Push/cron reales no son CI-testeables de forma fiable → verificación manual (quickstart).
- Commit por tarea o grupo lógico; parar en cada checkpoint para validar.
- Regenerar `database.types.ts` tras cualquier cambio de esquema (Principio II).
- **Spec Before Code** (Principio III): `spec.md` + `plan.md` deben fusionarse a `main` antes de empezar la implementación (T006+).
