# 002 — Cerrar sesión no debe borrar las preferencias locales

## Qué se pide
Que cerrar sesión borre los datos sincronizados del dispositivo, pero conserve
las preferencias locales que nunca salieron de él: en concreto, si el aviso
diario está activado y a qué hora.

## Por qué
Al cerrar sesión se vacía entera la tabla de metadatos, que además de la sesión
y la caché de grupos guarda los ajustes del aviso diario. El efecto observable
es que **cerrar sesión apaga el aviso diario en silencio**: al volver a entrar
hay que reactivarlo, y nada explica por qué dejó de llegar.

Incumple `AUT-005`, que acota el borrado a los datos sincronizados. Afecta de
rebote a `NOT-001` y `NOT-010`.

## Criterios de aceptación
- [ ] Tras cerrar sesión, las tareas y la cola de salida quedan vacías.
- [ ] Tras cerrar sesión, el aviso diario sigue activado y con su hora.
- [ ] Tras cerrar sesión, la caché de grupos y la sesión sí se borran.
- [ ] Volver a iniciar sesión no duplica ni resucita datos ajenos.

## Fuera de alcance
Qué otras preferencias locales puedan existir en el futuro; se resuelve solo lo
que hoy vive en esa tabla.

## Alternativas descartadas
Mover las preferencias a otro almacén: más limpio a largo plazo, pero es un
cambio estructural para arreglar un borrado demasiado ancho.

## Impacto en specs
Ninguno. `AUT-005` ya acota qué se borra; esto alinea el código con la spec.
