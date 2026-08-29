# 006 — Decir bajo qué condiciones llega el aviso diario

## Qué se pide
Que la spec de notificaciones diga con qué condiciones el aviso diario llega de
verdad: exige haber iniciado sesión y, en iPhone y iPad, tener la app instalada
en la pantalla de inicio. Donde no se cumplan, la app DEBE decirlo en lugar de
dar por hecho que el aviso quedó activado.

Sin sesión el aviso sigue pudiendo activarse, pero sin garantía de entrega.

## Por qué
`NOT-001` dice hoy que el usuario puede activar el aviso, sin condiciones, y
`NOT-006` afirma que al día siguiente vuelve a avisar. Esa promesa no se sostiene
—es el incumplimiento que persigue el cambio 005— y la forma de sostenerla es
que el aviso lo dispare el servidor.

Eso trae condiciones nuevas que hoy no existen. Guardar la suscripción de un
dispositivo exige un dueño: toda entidad persistida lleva uno desde su primera
migración (Principio VIII) y el aislamiento lo impone la base de datos, así que
sin sesión no hay a quién asociar el aviso. Y en iPhone y iPad, el navegador
solo entrega avisos a las apps instaladas en la pantalla de inicio.

Son condiciones del mundo real, no decisiones de diseño. La alternativa —
callarlas— deja al usuario activando un aviso que no va a llegar, que es
exactamente el problema del que venimos.

## Criterios de aceptación
- [ ] La spec distingue el aviso **fiable** del aviso **sin garantías**, y dice
      qué hace falta para cada uno.
- [ ] La spec dice que la app avisa al usuario cuando falta una condición, en
      vez de fingir que el aviso está activo.
- [ ] La spec dice que un usuario con varios dispositivos recibe el aviso en
      cada uno, y puede desactivarlo en uno sin tocar los demás.
- [ ] La spec sigue diciendo que el resumen se calcula en el dispositivo y que
      el contenido no cambia.
- [ ] La app sigue siendo usable sin cuenta (`AUT-001` intacto).

## Fuera de alcance
- **Cómo se implementa.** Nada de Workers, claves ni suscripciones en la spec:
  eso es del plan del 005.
- **El contenido del resumen.** Qué cuenta y a cuántas tareas nombra no se toca.
- **Otros tipos de aviso.** Recordatorios por tarea o avisos de actividad del
  grupo siguen fuera.
- **Sin conexión** no cambia nada: el aviso se muestra igual con lo que hay en
  el dispositivo, y un aviso que no llegó por falta de red llega al recuperarla
  o no llega.
- **Los demás miembros del grupo** no ven nada: un aviso es personal y de un
  dispositivo, y esto no lo cambia.

## Alternativas descartadas
- **Permitir suscripciones anónimas**, sin dueño. Obligaría a un alta sin
  autenticar contra la base de datos: agujero desproporcionado para un aviso
  diario.
- **Exigir sesión para tener aviso**, retirando el modo sin garantías. Rompería
  `AUT-001`, que dice que la app funciona entera sin cuenta.

## Impacto en specs
Solo `notificaciones`. No retira ningún requisito.

- **Añade** `NOT-011` (cuándo llega con garantía) y `NOT-012` (cada dispositivo
  se activa y desactiva por su cuenta).
- **Modifica** `NOT-001` (activar queda condicionado), `NOT-003` (pasa de hablar
  de "capacidades del navegador" a decir qué condición falta), `NOT-006` (el
  límite de uno al día pasa a ser por dispositivo) y `NOT-010` (desactivar afecta
  a ese dispositivo, no a todos).
- **Reescribe la entradilla** del dominio: el resumen se calcula siempre en el
  dispositivo; lo que depende de las condiciones es la garantía de entrega.

Contradicción resuelta: `NOT-006` afirmaba sin matices que al día siguiente
vuelve a avisar. Esa promesa era el incumplimiento que persigue el cambio 005;
ahora queda condicionada por `NOT-011` en lugar de silenciada.
