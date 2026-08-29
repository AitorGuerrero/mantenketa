# Specs vivas

Lo que la app **es hoy**, por dominio. Fuente de verdad para implementar y
auditar. El modelo completo está en `docs/framework.md`.

> **Estado: sin sembrar.** Los ficheros de dominio aún no existen. Ver
> `docs/framework.md` §8 para el procedimiento de siembra.

## Dominios y prefijos

| Fichero | Prefijo | Alcance |
|---------|---------|---------|
| `tareas.md` | `TAR` | Creación, completado, recurrencia, urgencia, proyectos, comentarios, asignación. |
| `nucleo-familiar.md` | `NUC` | Miembros, invitaciones de un solo uso, pertenencia múltiple, visibilidad. |
| `sincronizacion.md` | `SYNC` | Outbox, pull, Realtime, conflictos (LWW), offline. |
| `notificaciones.md` | `NOT` | Web Push, resumen diario, permisos y suscripciones. |
| `auth.md` | `AUT` | SSO de Google, sesión, modo anónimo, RLS como frontera de aislamiento. |
| `ui.md` | `UI` | Navegación, pantallas, gestos, interacción. Mobile-first. |

Un dominio nuevo se añade cuando un cambio no encaja en ninguno, no por
adelantado. Si se añade, se apunta aquí.

## Formato de un requisito

```markdown
### TAR-014 — Título corto en una línea

El sistema DEBE … (enunciado normativo, en presente, verificable).
```

- **DEBE / DEBERÍA / PUEDE** marcan la fuerza del requisito.
- Describe **qué**, no **cómo**. Excepción: cuando la decisión técnica *es* el
  requisito ("los datos DEBEN residir en IndexedDB").
- Un requisito verificable cabe en un test. Si no cabe, probablemente son dos.
- Español, igual que los cambios y los nombres de los tests.
- Sin historia: las specs describen el presente, nunca "antes hacíamos X".

## IDs

Numeración monótona por dominio desde 001. **Los IDs no se reutilizan jamás.**
Cuando un requisito se retira, desaparece de la spec y el documento de cambio que
lo retira lo anota. El historial de git es el registro de qué dijo cada requisito
en cada momento.
