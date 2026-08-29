---
name: implementa
description: "Implementa un cambio ya integrado en las specs vivas. Evalúa y declara si va por vía rápida o por RPI (research → plan → implementación, con revisión humana entre fases). Test-first en lógica de dominio, con los IDs de requisito en los nombres de los tests."
argument-hint: "[NNN] [--rpi | --rapido]"
---

# /implementa

Llevas al código un cambio que ya está escrito en las specs. Trabajas sobre el
**delta** del cambio, no sobre la spec entera. El modelo completo está en
`docs/framework.md`.

**No editas `docs/specs/`.** Si al implementar descubres que la spec está mal o
incompleta, **para** y dile al usuario que eso entra por `/cambio`. Es la regla
que mantiene un único escritor de specs.

## Paso 0 — Contexto

1. Identifica el cambio: `NNN` del argumento, o el más reciente de `changes/` sin
   implementar. Si hay ambigüedad, pregunta.
2. Lee `changes/NNN-slug.md` y **solo los requisitos citados** en su sección
   `## Impacto en specs`.
3. Lee `docs/constitution.md` si el cambio toca datos, SQL, sync o despliegue.

## Paso 1 — Declarar la vía

Evalúa y **di en voz alta qué vía tomas y por qué**, antes de tocar nada.

Va por **RPI** si se cumple **al menos una**:

- toca más de una spec de dominio;
- necesita migración SQL o toca políticas RLS;
- cambia la semántica de sincronización o de resolución de conflictos;
- introduce una dependencia o un servicio externo nuevo;
- hay una incógnita técnica sin respuesta conocida;
- estimas más de ~5 ficheros de código tocados.

Si no se cumple ninguna, **vía rápida**. `--rpi` y `--rapido` fuerzan la
decisión del usuario por encima de la tuya.

## Paso 2 — Rama

`git checkout -b NNN-slug` desde `main` actualizado. Nada ramifica solo; esto es
siempre el paso cero del trabajo en código.

## Vía rápida

1. **Test primero** para la lógica de dominio (Constitución, Principio IV). El
   nombre del test **cita el ID**:

   ```ts
   it('TAR-014: una tarea recurrente completada reprograma la siguiente', …)
   ```

   Los tests de UI y los e2e no necesitan citar ID.
2. Implementa hasta que pase todo.
3. Verifica: `pnpm test`, `pnpm lint`, `pnpm build`. Si el cambio toca RLS,
   además `pnpm --filter @mantenketa/web test:rls`; si toca flujos de usuario,
   `pnpm test:e2e`.
4. Reporta qué requisito cubre qué test, y qué queda sin cubrir y por qué.

## RPI

Mismas reglas, con dos paradas de revisión humana.

### R — `changes/NNN-slug/research.md`

**Solo si hay incógnitas reales.** Un cambio grande pero conocido salta directo
al plan; el research de relleno es pura ceremonia y es lo que hace que se
abandone el modelo. Contenido: la pregunta concreta, las opciones, la evidencia
(documentación, código leído, pruebas hechas) y una recomendación.

**Para y espera revisión.**

### P — `changes/NNN-slug/plan.md`

Enfoque, ficheros a tocar, migraciones, orden de trabajo, riesgos, y cómo se
verifica cada requisito. **Cada paso cita los IDs que cubre.**

**Para y espera revisión.**

### I — Implementación

Ejecuta el plan aprobado, test-first, con las verificaciones de la vía rápida.
Si a mitad el plan se revela equivocado, **para y dilo** en vez de improvisar:
el plan aprobado es el acuerdo, y cambiarlo sobre la marcha lo rompe.

## Al terminar

Resume: requisitos cubiertos, tests que los prueban, ficheros tocados, y qué
falta. No commitees ni hagas push salvo que el usuario lo pida.
