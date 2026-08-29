# 001 — Rechazar un margen de urgencia no numérico

## Qué se pide
Que un margen de urgencia que no sea un número entero mayor o igual que cero se
rechace con un error de validación, tanto al crear como al editar una tarea.

## Por qué
Hoy un margen negativo se rechaza, pero un valor no numérico se convierte en
«sin margen» en silencio. El usuario cree haber puesto una urgencia y crea una
tarea que **nunca será urgente**, sin que nada se lo diga. La asimetría no es
deliberada: es un descuido de la normalización de la entrada.

Incumple `TAR-016`.

## Criterios de aceptación
- [ ] Crear una tarea con un margen no numérico muestra un error y no crea nada.
- [ ] Editar una tarea poniendo un margen no numérico muestra un error y no
      guarda.
- [ ] Un margen ausente o vacío sigue significando «sin margen», sin error.
- [ ] Un margen numérico escrito como texto ("3") se sigue aceptando.

## Fuera de alcance
El resto de la validación de la tarea. El aspecto del mensaje de error.

## Alternativas descartadas
Canonizar el comportamiento actual: se descartó al sembrar la spec, porque
convierte un error del usuario en una tarea silenciosamente inservible.

## Impacto en specs
Ninguno. `TAR-016` ya lo exige; esto alinea el código con la spec.
