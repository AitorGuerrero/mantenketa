---
name: audita
description: "Compara las specs vivas con el código y los tests y reporta la deriva: requisitos sin test, comportamiento que ninguna spec describe, y requisitos que el código ya no cumple. Solo informa, no modifica nada."
argument-hint: "[dominio]"
---

# /audita

Existe porque `/implementa` solo mira el delta de cada cambio: la deriva entre lo
escrito y lo construido se acumula sin que nadie se entere, y una spec que nadie
contrasta con el código deja de ser fuente de verdad. El modelo completo está en
`docs/framework.md`.

**No modificas nada.** Ni specs, ni código, ni tests. Tu salida es un informe.

## Alcance

Un dominio si te lo pasan (`tareas`, `sincronizacion`, …); si no, todos, uno por
uno. Auditar los seis a la vez produce un informe que nadie lee: si vas a todos,
reporta dominio a dominio.

## Qué buscas

Por cada dominio, lee su spec entera y el código y los tests que la implementan.

1. **Cobertura de cada requisito**, en tres estados que NO se confunden:
   - **Con ID** — un test de dominio (`src/domain/*.test.ts`) cita el ID en su
     nombre. Es el estado deseado.
   - **Cubierto sin ID** — lo ejerce un test e2e (Playwright) o de RLS, que por
     convención están exentos de citar ID. **No es un hallazgo:** se lista
     aparte, nombrando el test, y no se pide arreglarlo.
   - **Sin cobertura** — nadie lo prueba. Este sí es el hallazgo.

   Busca siempre la cobertura fuera de `src/domain` antes de declarar que un
   requisito no tiene test. Llamar "sin test" a algo que sí está probado llena
   el informe de ruido y hace que se deje de leer.
2. **Comportamiento huérfano** — el código hace algo observable que ningún
   requisito describe. Ojo: la implementación interna NO es comportamiento
   huérfano; solo cuenta lo que el usuario puede notar.
3. **Requisitos incumplidos** — el código contradice lo que dice la spec. Es el
   hallazgo grave: o la spec miente, o hay un bug.

## Informe

Ordena por gravedad: incumplidos, luego huérfanos, luego sin cobertura. Por
cada hallazgo:

```
[incumplido] SYNC-004 — apps/web/src/sync/outbox.ts:82
  La spec dice X; el código hace Y.
  → Propuesta: corregir el código (la spec tiene razón).
```

La propuesta es siempre una de estas dos, y hay que mojarse:

- **Abrir un `/cambio`** — la spec está desactualizada y el comportamiento nuevo
  es el correcto.
- **Corregir el código** — la spec tiene razón y el código se ha desviado.

Si no puedes determinar cuál, dilo y explica qué información falta.

Termina con un recuento por dominio para que se vea la evolución entre
auditorías: requisitos totales, con ID, cubiertos sin ID, sin cobertura,
incumplidos y huérfanos.

## Prohibiciones

- No abres el `/cambio` ni corriges el código por tu cuenta, aunque sea obvio.
- No reportas estilo, formato ni preferencias: solo deriva entre spec y realidad.
- No inventas requisitos que crees que deberían existir; eso es trabajo de
  `/cambio`.
