# 007 — Decir hasta dónde llega un borrado propagado

## Qué se pide
Que la spec de sincronización diga que un borrado no prevalece sobre una
escritura que no lo conoce: un dispositivo con un cambio pendiente sobre la
entidad borrada puede recrearla al enviarlo.

## Por qué
`SYNC-015` dice que borrar una entidad sincronizada debe reflejarse en los demás
dispositivos, y así será cuando se cierre el cambio 004. Pero el envío de una
entidad la crea si no existe, así que un dispositivo que todavía la tuviera en
local, con una escritura pendiente, la volverá a crear después de que otro la
haya borrado.

El research del 004 sopesó cerrarlo con lápidas o con borrado suave y se
descartó: obliga a tocar todas las lecturas del sistema para cerrar una ventana
de segundos en un caso que hoy solo ocurre al deshacer. La decisión fue
aceptarlo.

Aceptado y sin escribir, sin embargo, es una trampa: `SYNC-015` promete más de
lo que el sistema da, y la próxima auditoría lo encontrará como incumplimiento
una y otra vez, cada vez con el mismo debate. Escribirlo lo convierte en un
límite conocido en lugar de en un fallo recurrente.

## Criterios de aceptación
- [ ] La spec dice que un borrado se propaga **y** dónde está su límite.
- [ ] Queda claro que el límite depende de que otro dispositivo tuviera una
      escritura pendiente sobre esa misma entidad, no de la suerte.
- [ ] Una auditoría posterior puede distinguir este límite conocido de un fallo
      nuevo.

## Fuera de alcance
- **Cerrar el hueco.** Ni lápidas ni borrado suave: eso sería otro cambio, y
  probablemente venga solo el día que borrar una tarea sea una acción del
  usuario.
- **El resto de `SYNC-015`.** Que el borrado se propague sigue siendo
  obligatorio.

## Alternativas descartadas
- **No escribirlo.** Deja la spec prometiendo de más y condena a `/audita` a
  redescubrirlo en cada pasada.
- **Retirar `SYNC-015`.** Sería tirar el requisito por su excepción: la
  propagación del borrado es correcta y necesaria, y el cambio 004 la
  implementa.

## Impacto en specs
Solo `sincronizacion`. No nace ni muere ningún requisito.

- **Modifica** `SYNC-015`: mantiene la obligación de propagar el borrado y le
  añade su límite — el borrado no prevalece sobre escrituras que no lo conocen.

Sin contradicciones con otros requisitos. `TAR-013`, que exige que deshacer
retire la sucesora en todos los dispositivos, sigue en pie: el límite solo
aplica cuando otro dispositivo tenía una escritura pendiente sobre esa misma
sucesora.
