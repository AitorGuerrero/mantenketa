# Modelo de desarrollo — propuesta

> **Estado: borrador para revisión.** Este documento define el framework; los
> skills todavía no existen. Cuando el documento esté aprobado, se implementa
> desde aquí.

La idea central: las specs son **vivas**. Describen lo que la app es hoy,
organizadas por dominio, y cada cambio las actualiza en vez de añadir un
documento nuevo.

Un documento por cambio dispersa la verdad: para saber cómo funciona un dominio
hay que leer todo lo que se escribió sobre él y adivinar qué sigue vigente. Una
spec viva converge — se lee una vez y dice qué hace la app.

---

## 1. Las tres capas

| Capa | Dónde | Qué es | Cambia |
|------|-------|--------|--------|
| **Constitución** | `docs/constitution.md` | Invariantes: principios que ninguna spec puede violar. | Casi nunca, con enmienda versionada. |
| **Specs vivas** | `docs/specs/*.md` | Lo que la app **es hoy**, por dominio. Fuente de verdad. | En cada cambio. |
| **Cambios** | `changes/NNN-slug.md` | Lo que se pidió y por qué. Append-only. | Solo se añaden. |

La regla que las separa: **si algo describe el presente, va en la spec; si
describe una decisión o un momento, va en el cambio.** Las specs nunca dicen
"antes hacíamos X, ahora Y" — dicen Y. El "antes" vive en `changes/` y en el
historial de git.

Esto conserva el "por qué", que es lo que se pierde cuando solo tienes specs
vivas, sin volver a dispersar la verdad, que es lo que pasa cuando solo tienes
documentos históricos.

### Estructura de ficheros

```
docs/
  constitution.md        invariantes (ya existe)
  framework.md           este documento
  specs/
    README.md            índice de dominios y formato
    tareas.md            TAR-001…
    nucleo-familiar.md   NUC-001…
    …
changes/
  020-slug.md            intención del cambio
  020-slug/              solo si el cambio va por RPI
    research.md
    plan.md
.claude/skills/
  cambio/  implementa/  audita/
```

---

## 2. Requisitos con ID

Cada spec numera sus requisitos con un prefijo de dominio: `TAR-014`, `SYNC-003`.

- **Nunca se reutilizan.** Si `TAR-009` se retira, ese número muere; el documento
  de cambio que lo retira lo deja anotado.
- **Se citan** en planes, mensajes de commit y nombres de tests de dominio.
- Hacen legible el diff de una spec: se ve qué requisitos nacen, cambian o mueren
  sin releer el documento entero. Sin IDs, el diff de un documento reescrito por
  un LLM es ilegible, y la revisión humana se convierte en un trámite.

### Formato

```markdown
### TAR-014 — Título corto en una línea

El sistema DEBE … (enunciado normativo, en presente, verificable).
```

- **DEBE / DEBERÍA / PUEDE** marcan la fuerza del requisito.
- Describe **qué**, no **cómo**; la implementación vive en el código. Excepción:
  cuando la decisión técnica *es* el requisito ("los datos DEBEN residir en
  IndexedDB").
- Un requisito verificable cabe en un test. Si no cabe, probablemente son dos.
- **Idioma: español**, igual que los cambios y los nombres de los tests. La
  constitución se mantiene en inglés.

### Dominios iniciales

| Fichero | Prefijo | Alcance |
|---------|---------|---------|
| `tareas.md` | `TAR` | Creación, completado, recurrencia, urgencia, proyectos, comentarios, asignación. |
| `nucleo-familiar.md` | `NUC` | Miembros, invitaciones de un solo uso, pertenencia múltiple, visibilidad. |
| `sincronizacion.md` | `SYNC` | Outbox, pull, Realtime, conflictos (LWW), offline. |
| `notificaciones.md` | `NOT` | Web Push, resumen diario, permisos y suscripciones. |
| `auth.md` | `AUT` | SSO de Google, sesión, modo anónimo, RLS como frontera de aislamiento. |
| `ui.md` | `UI` | Navegación, pantallas, gestos, interacción. Mobile-first. |

Un dominio nuevo se añade cuando un cambio no encaja en ninguno, no por
adelantado.

---

## 3. El ciclo

```
/cambio     →  changes/NNN-slug.md + diff de docs/specs/*.md   [2 puertas de revisión]
/implementa →  código + tests que citan los IDs                [RPI si es grande]
/audita     →  informe de deriva spec ↔ código                 [bajo demanda]
```

---

## 4. Skill `/cambio`

**Invocación:** `/cambio <descripción libre del cambio>`
**Salidas:** `changes/NNN-slug.md` y las ediciones de `docs/specs/*.md`.

### Pasos

1. **Entrevista.** Preguntas dirigidas, solo las que cambian el resultado —
   nunca un cuestionario. Si la descripción ya es inequívoca, no pregunta nada.
   Cierra siempre estos huecos si están abiertos: comportamiento offline,
   efecto sobre miembros del núcleo distintos del actor, y qué queda **fuera**
   del cambio.
2. **Escribe `changes/NNN-slug.md`** con `NNN` = siguiente número libre en
   `changes/`. Contenido: qué se pide, por qué, criterios
   de aceptación observables, qué queda fuera, alternativas descartadas.
   **Puerta 1: lo revisas antes de seguir.**
3. **Localiza las specs afectadas** por el índice de dominios y las cita.
4. **Detecta contradicciones** con requisitos existentes y las lista de forma
   explícita — un requisito que el cambio invalida nunca se reescribe en
   silencio. Si el cambio choca con la constitución, para y lo dice.
5. **Edita las specs** en el árbol de trabajo: añade IDs nuevos, modifica los
   afectados, retira los que mueren (anotando su retirada en el documento de
   cambio).
6. **Muestra `git diff docs/specs/`** como resumen legible: IDs nacidos,
   cambiados y muertos. **Puerta 2: lo revisas antes de commitear.**

### Reglas

- No toca código. Nunca.
- No inventa requisitos que el cambio no pide, ni "de paso" arregla otra cosa.
- Si el cambio no altera el comportamiento observable de la app (refactor,
  dependencias, tooling), lo dice y no crea documento de cambio: eso va directo
  a `/implementa` o a un commit normal.

---

## 5. Skill `/implementa`

**Invocación:** `/implementa [NNN] [--rpi | --rapido]`
**Salidas:** rama `NNN-slug`, código, tests, y `research.md` / `plan.md` si va
por RPI.

### Escalada

Antes de tocar nada, evalúa y **declara en voz alta** la vía que toma y por qué.
Va por **RPI** si se cumple al menos una condición:

- toca más de una spec de dominio;
- necesita migración SQL o toca políticas RLS;
- cambia la semántica de sincronización o de resolución de conflictos;
- introduce una dependencia o un servicio externo nuevo;
- hay una incógnita técnica sin respuesta conocida;
- se estima que toca más de ~5 ficheros de código.

Si no se cumple ninguna, **vía rápida**. `--rpi` y `--rapido` fuerzan la
decisión.

### Vía rápida

1. Crea la rama `NNN-slug` (nada ramifica solo).
2. Test-first para la lógica de dominio: el test cita el ID en su nombre
   (`TAR-014: una tarea recurrente completada reprograma la siguiente`).
3. Implementa hasta que pasen los tests, el lint y el build.
4. Reporta qué requisitos quedan cubiertos y por qué tests.

### RPI

Mismas reglas, con dos paradas:

- **R — `changes/NNN-slug/research.md`.** *Solo si hay incógnitas reales.* Un
  cambio grande pero conocido salta directo al plan; el research de relleno es
  pura ceremonia, y la ceremonia es lo primero que hace abandonar un modelo así.
  Contenido: la pregunta, las
  opciones, la evidencia (documentación, código, pruebas hechas) y la
  recomendación. **Para y espera revisión.**
- **P — `changes/NNN-slug/plan.md`.** Enfoque, ficheros a tocar, migraciones,
  orden de trabajo, riesgos y cómo se verifica cada requisito. Cada paso cita
  los IDs que cubre. **Para y espera revisión.**
- **I —** implementa el plan aprobado. Si durante la implementación el plan se
  revela equivocado, para y lo dice en vez de improvisar.

---

## 6. Skill `/audita`

**Invocación:** `/audita [dominio]`
**Salida:** informe en pantalla. No modifica nada por su cuenta.

Es lo que evita que las specs se conviertan en decoración: `/implementa` solo
mira el delta, así que la deriva entre lo escrito y lo construido se acumula sin
que nadie se entere. Una spec que nadie contrasta con el código deja de ser
fuente de verdad.

Busca tres cosas:

1. **Requisitos sin cobertura** — nadie los prueba. Un requisito cuyo ID no
   aparece en ningún test de dominio pero que cubre un e2e o un test de RLS no
   cuenta como hallazgo: esos tests están exentos de citar ID.
2. **Comportamiento huérfano** — el código hace algo que ninguna spec describe.
3. **Requisitos incumplidos** — el código contradice lo que dice la spec.

Cada hallazgo sale con fichero, línea y una propuesta: abrir un `/cambio`
(la spec está desactualizada) o corregir el código (la spec tiene razón).

---

## 7. Reglas de higiene

1. **Ningún fichero sin lector.** Si un documento no lo va a leer nadie —ni tú ni
   un skill— no se crea. Esto mata la ceremonia antes de que crezca.
2. **Pocos comandos.** Tres. Cada comando extra es peso que pagas en cada
   cambio; uno nuevo solo se añade cuando su ausencia duele.
3. **Una rama por cambio**, `NNN-slug`, creada como paso cero.
4. **Test-first en lógica de dominio** (Constitución, Principio IV). El ID en el
   nombre del test es el único vínculo mecánico entre spec y código; lo demás es
   fe.
5. **Las specs se revisan en diff**, no releyéndolas enteras.
6. **Un solo escritor de specs: `/cambio`.** `/implementa` escribe código,
   `/audita` solo informa. Si el código se adelanta a la spec, la corrección
   entra igualmente por `/cambio`; así la disciplina de IDs, la detección de
   contradicciones y las puertas de revisión viven en un único sitio en vez de
   estar duplicadas.

---

## 8. Siembra inicial

`docs/specs/` nace vacío y el modelo no sirve sin contenido. La siembra es un
trabajo **de una sola vez**: no lleva skill propio, lleva este procedimiento.

**Fuentes, por orden de fiabilidad:**

1. **Los tests.** Sus nombres ya describen comportamiento intencionado, no
   estructura. Son la mejor fuente de requisitos.
2. **El código.** Completa lo que ningún test cubre.
3. **La app en ejecución.** Para dudas de comportamiento observable.

**Regla de corte:** si un requisito no se puede romper con un cambio que el
usuario note, no es un requisito — es implementación, y va en el código. Una
spec derivada del código sin este filtro documenta la implementación en vez de
la intención: acaba con trescientos requisitos, uno por rama de cada `if`, que
nadie lee y que cualquier refactor rompe.

**Por cada dominio, y de uno en uno:**

1. Redactar los requisitos con sus IDs.
2. Listar aparte el **comportamiento dudoso**: lo que la app hace pero que
   parece accidental. Se pregunta si se canoniza o es un bug; no se convierte un
   bug en requisito por inercia.
3. Marcar con `[?]` lo que no se pueda determinar con certeza, en vez de
   inventarla.
4. Anotar el **mapeo requisito → test** existente.
5. **Revisión humana antes de pasar al siguiente dominio.**

**Al terminar todos los dominios:** renombrar los tests de dominio para que
citen los IDs nuevos, en un commit mecánico aparte. Hoy 36 ficheros citan
identificadores de un esquema anterior (`FR-003` y similares) que eran locales a
cada feature y por tanto ambiguos: el mismo número designa cosas distintas según
el fichero. Ese remapeo es lo que hace que `/audita` pueda funcionar.
