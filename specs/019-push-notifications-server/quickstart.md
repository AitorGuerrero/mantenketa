# Quickstart & Verification: Notificaciones push diarias (servidor)

**Feature**: 019-push-notifications-server · 2026-07-11

Pasos para desarrollar, desplegar y verificar la feature. Push real y cron no son
CI-testeables de forma fiable → verificación manual documentada aquí.

## 1. Generar claves VAPID (una vez)

```sh
npx web-push generate-vapid-keys
# → Public Key / Private Key (base64url)
```

- Pública → variable de build del cliente `VITE_VAPID_PUBLIC_KEY` (Cloudflare del
  Worker de assets + `.env.local`).
- Privada → secreto del notifier (nunca en el bundle cliente).

## 2. Migración Supabase

```sh
# crear supabase/migrations/20260711120000_push_notifications.sql
pnpm supabase db push          # o supabase migration up en local
pnpm supabase gen types typescript --linked > apps/web/src/data/database.types.ts
```

Regenerar los tipos es obligatorio (Principio II: tipos derivados del esquema).

## 3. Worker notifier (nuevo paquete de workspace)

```sh
# apps/notifier/ con wrangler.jsonc (ver contracts/notifier.md §2)
cd apps/notifier
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put VAPID_SUBJECT
npx wrangler deploy
```

- Probar el cron en local: `npx wrangler dev --test-scheduled` y golpear
  `http://localhost:8787/__scheduled?cron=*/15+*+*+*+*`.

## 4. Cliente

- Añadir `VITE_VAPID_PUBLIC_KEY` a `.env.example` y `.env.local`.
- Reescribir `notifications/dailySummaryClient.ts` (subscribe/prefs, ver
  contracts §4) y `components/NotificationsPanel.tsx` (estados FR-012).
- `sw.ts`: añadir handler `push`; eliminar `periodicsync`/`runDailySummary`;
  borrar `src/sw/readTasks.ts` y `src/types/periodic-sync.d.ts`.
- Migración en cliente: al arrancar, si existía `meta['dailySummaryEnabled']===true`
  de la 016, intentar re-suscribir + upsert de preferencia; cancelar cualquier
  `periodicSync` registrado (`reg.periodicSync?.unregister('daily-task-summary')`).

## 5. Verificación manual (Definition of Done)

Requiere PWA **instalada** en un móvil real (Android Chrome y/o iPhone iOS 16.4+):

1. **Alta**: inicia sesión → Ajustes → activar aviso → conceder permiso.
   Comprobar en Supabase que hay fila en `push_subscriptions` y en
   `notification_prefs` (`enabled=true`, `time`, `timezone` correctos). ✅ SC-004
2. **Entrega**: fija `time` a 1–2 min en el futuro; espera a la ejecución del cron
   (o dispara `wrangler dev --test-scheduled`). Debe llegar **una** notificación
   nativa con el conteo correcto. ✅ SC-001, SC-002
3. **Contenido**: crea una tarea nueva y otra pendiente antigua; verifica "N
   nuevas" y "N pendientes en total". ✅ SC-002
4. **Anti-duplicado**: fuerza otra ejecución del cron el mismo día → **no** llega
   segundo aviso (`last_notified_day` ya es hoy). ✅ SC-003
5. **Pulsar**: al tocar la notificación se abre/enfoca la app en `/`. ✅ FR-010
6. **Multi-dispositivo**: activa en un segundo dispositivo → ambos reciben. ✅
   US1-AS4
7. **Baja**: desactiva → `push_subscriptions` de ese dispositivo borrado,
   `enabled=false`; no llegan más avisos. ✅ FR-003
8. **Endpoint muerto**: desinstala la PWA/limpia datos y espera un ciclo → el
   notifier recibe 404/410 y borra la suscripción. ✅ SC-006, FR-011
9. **Retirada 016**: en un dispositivo que tenía el aviso local, confirmar que no
   hay `periodicSync` registrado y que no llegan avisos duplicados. ✅ SC-005
10. **No compatible / sin sesión**: en escritorio/anónimo, el panel muestra "no
    disponible". ✅ FR-012

## 6. Tests automatizados

```sh
pnpm --filter @mantenketa/web test        # unit: dueNow, localDay(tz), buildDailySummary
pnpm --filter @mantenketa/web test:rls    # aislamiento push_subscriptions / notification_prefs
pnpm --filter @mantenketa/web build       # tsc -b + tsc worker + vite build
```

- `dueNow` y `localDay(now, tz)` **test-first** (Red antes de implementar) —
  Principio IV.
