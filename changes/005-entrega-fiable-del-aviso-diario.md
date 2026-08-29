# 005 — El aviso diario debe llegar de verdad

## Qué se pide
Que el aviso diario llegue de forma fiable en los dispositivos donde el usuario
lo ha activado, sin depender de que el navegador decida despertar a la app.

## Por qué
El aviso se dispara desde el propio dispositivo, mediante un mecanismo del
navegador que iOS no implementa y que Android condiciona al uso reciente de la
app. Con el aviso activado, el permiso concedido y todo correcto, **puede no
llegar nunca**, y la app no tiene forma de saberlo ni de advertirlo. El usuario
confía en un recordatorio que quizá no existe.

Incumple `NOT-006`.

## Criterios de aceptación
- [ ] El aviso llega a la hora elegida aunque la app lleve días sin abrirse.
- [ ] Llega en los navegadores donde hoy no llega nunca.
- [ ] Sigue habiendo como mucho un aviso al día por dispositivo.
- [ ] El contenido del resumen no cambia respecto a lo que ya se describe.
- [ ] Desactivarlo detiene los avisos de verdad, no solo en la interfaz.
- [ ] El usuario puede seguir usando la app sin activarlo nunca.

## Fuera de alcance
Cualquier otro tipo de aviso (recordatorios por tarea, avisos de actividad del
grupo). Este cambio solo persigue que el resumen diario que ya existe sea
fiable.

## Alternativas descartadas
Insistir en el mecanismo actual: no es un fallo de implementación, es una
limitación de las plataformas, y no se puede resolver desde el dispositivo.

## Impacto en specs
Ninguno de partida: `NOT-006` ya exige que el aviso llegue. Es probable que la
implementación descubra requisitos nuevos —permisos, suscripciones por
dispositivo, qué ocurre al cerrar sesión— y esos volverán por `/cambio` cuando
se conozcan, en lugar de inventarlos ahora.
