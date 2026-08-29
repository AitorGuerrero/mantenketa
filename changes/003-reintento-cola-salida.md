# 003 — La cola de salida debe reintentar sola

## Qué se pide
Que un envío fallido se reintente por sí solo pasado un tiempo, sin depender de
que el usuario escriba algo más o reinicie la app.

## Por qué
La cola solo se drena tras una escritura local, al recuperar la conexión, al
cambiar la sesión o al arrancar la app. Un fallo estando conectado —error del
servidor, token caducado, corte momentáneo— deja el cambio **parado
indefinidamente**: el usuario cree que está sincronizado y no lo está, y no hay
ninguna señal de ello.

Incumple `SYNC-005`.

## Criterios de aceptación
- [ ] Un envío que falla se vuelve a intentar sin intervención del usuario.
- [ ] Los reintentos espacian la espera en vez de insistir en bucle.
- [ ] Al recuperarse el envío, la cola se vacía en orden.
- [ ] Un fallo no bloquea las escrituras locales, que siguen siendo inmediatas.

## Fuera de alcance
Avisar al usuario de que hay cambios sin sincronizar: es un cambio aparte, y
probablemente deseable.

## Alternativas descartadas
Reintentar de inmediato y sin límite: convierte un error del servidor en una
tormenta de peticiones.

## Impacto en specs
Ninguno. `SYNC-005` ya lo exige; esto alinea el código con la spec.
