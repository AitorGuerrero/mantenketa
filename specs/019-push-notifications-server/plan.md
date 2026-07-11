# Implementation Plan: Notificaciones push diarias (servidor)

**Branch**: `019-push-notifications-server` | **Date**: 2026-07-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/019-push-notifications-server/spec.md`

## Summary

Reemplazar el aviso diario local (feature 016, Periodic Background Sync — no
fiable: iOS no lo soporta, Android lo condiciona al engagement score) por **Web
Push de servidor**. Un **Worker de Cloudflare dedicado con Cron Trigger** se
ejecuta cada 15 min, lee las preferencias activas desde Supabase, calcula el
resumen diario de cada usuario "vencido" reutilizando la lógica pura existente
(`buildDailySummary`) y envía una notificación Web Push (VAPID) a los dispositivos
del usuario. El cliente gestiona el alta/baja de suscripción y sincroniza su
preferencia (activado / hora / zona horaria) a Supabase. El service worker gana un
handler `push` y pierde el `periodicsync`. Solo usuarios con sesión iniciada.

Ver decisiones en [research.md](./research.md), modelo en
[data-model.md](./data-model.md), interfaces en
[contracts/notifier.md](./contracts/notifier.md), verificación en
[quickstart.md](./quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict) — misma que la app.

**Primary Dependencies**: React 19 + Vite + vite-plugin-pwa (`injectManifest`),
Dexie (IndexedDB), `supabase-js`, Workbox (app-shell del SW). Nuevo: `wrangler`
para el Worker notifier; una librería Web Push **compatible con el runtime de
Workers** (Web Crypto), no el `web-push` de Node.

**Storage**: Supabase Postgres (RLS) — dos tablas nuevas (`push_subscriptions`,
`notification_prefs`). Dexie local para espejo de preferencia (offline).

**Testing**: Vitest (unit + RLS con service_role vía `test:rls`), Playwright
(existente). Push/cron reales: verificación manual (quickstart).

**Target Platform**: PWA instalada en Android Chrome y iPhone iOS 16.4+. Emisor:
Cloudflare Workers (cron). Backend: Supabase.

**Project Type**: PWA local-first + backend Supabase + Worker programado
(monorepo pnpm; nuevo paquete `apps/notifier`).

**Performance Goals**: entrega ≤ ±15 min de la hora configurada (SC-001) → cron
cada 15 min. Escala doméstica (pocos usuarios): el notifier itera todas las
preferencias activas por ejecución sin problemas.

**Constraints**: coste efectivo cero (Principio V); un solo entorno de producción
(Principio VI); la operación de envío es inherentemente cross-tenant (requiere
service_role, acotado por RPCs). Offline: la app de tareas sigue 100% usable sin
red; solo el alta de suscripción y el envío requieren conexión.

**Scale/Scope**: 1 hogar hoy; diseño válido para decenas de usuarios y varios
dispositivos por usuario.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Estado | Nota |
|-----------|--------|------|
| I. Local-First | ⚠️ Justificado | Push es **inherentemente** de servidor; no hay alternativa local fiable (motivo de la reescritura). Las tareas siguen 100% locales/offline; solo alta de suscripción y envío requieren red. Sección Offline Behavior del spec lo documenta con la regla de conflicto (LWW de la preferencia). Ver Complexity Tracking. |
| II. One Language, One Type System | ✅ | Todo TS estricto. La regla de resumen se define **una vez** (`buildDailySummary`) y se reutiliza en el notifier (D9). Tipos de BD regenerados con `gen types` tras la migración. Sin `any` fuera de fronteras de librería. |
| III. Spec Before Code | ✅ | `spec.md` + este `plan.md` antes de implementar; se fusionan a `main` antes de codificar. |
| IV. Test-First (dominio) | ✅ | `dueNow` y `localDay(now, tz)` (lógica temporal) **test-first**. RLS de las dos tablas nuevas con tests de aislamiento (`test:rls`) antes de dar por completa la feature. |
| V. Cheap by Default | ✅ | Web Push estándar (sin proveedor de pago); Cloudflare Cron y Supabase en plan gratuito; cron cada 15 min ≈ 2 880 invocaciones/mes. Sin cómputo always-on. |
| VI. Single Deployable Environment | ✅ | Un proyecto Supabase, producción desde `main`. Se añade **un segundo servicio Worker** (notifier) pero **un solo entorno** (sin staging/canary). Preview deploys siguen permitidos. |
| VII. Simplicity Over Framework Magic | ✅ | Worker explícito con `scheduled()`; RPCs acotadas en vez de acceso mágico; **no** se crea `packages/domain` (bastan imports de workspace) salvo que el acoplamiento lo exija. Sin DI/decoradores/capas DDD. |
| VIII. Tenant-Ready Data Model | ✅ | `push_subscriptions` y `notification_prefs` llevan `user_id` desde la primera migración; aislamiento por RLS (no en código); cubierto por tests (Principio IV). |
| IX. Mobile-First UI | ✅ | El único cambio de UI es `NotificationsPanel` (ya mobile-first); se verifica en viewport estrecho. |

**Veredicto**: PASA. La única desviación (Principio I) está justificada por
necesidad técnica y acotada en Complexity Tracking; no compromete el uso offline
de las tareas.

## Project Structure

### Documentation (this feature)

```text
specs/019-push-notifications-server/
├── plan.md              # Este archivo
├── research.md          # Decisiones D1–D9
├── data-model.md        # Tablas, RLS, estado derivado
├── quickstart.md        # Desarrollo, despliegue y verificación manual
├── contracts/
│   └── notifier.md      # RPCs, Worker cron, payload push, flujo cliente
├── checklists/
│   └── requirements.md  # Checklist de calidad del spec
└── tasks.md             # (lo genera /speckit-tasks)
```

### Source Code (repository root)

```text
apps/web/                                   # PWA existente
├── src/
│   ├── sw.ts                               # + handler 'push'; − 'periodicsync'/runDailySummary
│   ├── sw/readTasks.ts                     # ELIMINAR (ya no se lee IDB en el SW)
│   ├── types/periodic-sync.d.ts            # ELIMINAR
│   ├── notifications/
│   │   ├── keys.ts                         # limpiar claves 016; conservar DEFAULT_TIME
│   │   └── dailySummaryClient.ts           # REESCRIBIR: subscribe + prefs a Supabase
│   ├── domain/
│   │   ├── dailySummary.ts                 # REUTILIZAR (buildDailySummary) + añadir dueNow
│   │   ├── dailySummary.test.ts            # + tests test-first de dueNow/localDay(tz)
│   │   ├── date.ts                         # + localDay(now, tz) con Intl
│   │   ├── urgency.ts / task.ts            # reutilizados por el notifier (sin cambios)
│   │   └── ...
│   ├── components/NotificationsPanel.tsx   # REESCRIBIR estados (FR-012)
│   └── data/database.types.ts              # REGENERAR tras la migración
├── wrangler.jsonc                          # + VITE_VAPID_PUBLIC_KEY como var de build
└── ...

apps/notifier/                              # NUEVO paquete de workspace (Worker cron)
├── src/index.ts                            # export default { scheduled }
├── src/webPush.ts                          # envío Web Push (Web Crypto)
├── src/summary.ts                          # dueNow + orquestación (reusa domain puro)
├── wrangler.jsonc                          # main + [triggers].crons
├── package.json                            # deps: supabase-js, lib web-push edge
└── tsconfig.json

supabase/migrations/
└── 20260711120000_push_notifications.sql   # tablas + RLS + trigger + RPCs
```

**Structure Decision**: Monorepo pnpm existente. Se añade `apps/notifier` (Worker
cron dedicado) reutilizando los módulos puros de `@mantenketa/web` vía dependencia
de workspace (D9), sin duplicar lógica (Principio II). El Worker de assets
(`apps/web/wrangler.jsonc`) queda intacto salvo la nueva var de build de la clave
pública VAPID.

## Complexity Tracking

> Desviaciones respecto a la constitución que requieren justificación.

| Violación | Por qué es necesaria | Alternativa más simple rechazada porque |
|-----------|----------------------|------------------------------------------|
| Principio I: la entrega del aviso depende del servidor (no es local-first) | No existe forma local fiable de disparar una notificación a hora fija: iOS no soporta Periodic Background Sync y en Android depende del engagement score. La feature 016 (local) es precisamente la que falla. | Mantener el enfoque local (016) → es el que no funciona. Notification Triggers (`showTrigger`) nunca se estabilizó. No hay alternativa local viable. Se acota: solo el envío y el alta de suscripción usan red; **las tareas siguen 100% offline**. |
| Segundo servicio Worker (`apps/notifier`) con service_role key | Un emisor programado cross-tenant necesita cómputo y una clave privilegiada para leer las tareas de todos los usuarios. | Meterlo en el Worker de assets → ensucia un Worker solo-assets. Edge Function Supabase → evita copiar la clave a Cloudflare pero diverge del toolchain y complica el reuso de la lógica pura (documentado como plan B en research D1). Se acota el uso de la clave con RPCs `SECURITY DEFINER`. |

Ambas desviaciones son intrínsecas al objetivo ("push fiable a diario") y no
sustituibles por una opción más simple sin perder la funcionalidad pedida.
