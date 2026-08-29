# Research — 005 El aviso diario debe llegar de verdad

> **Aviso previo.** La implementación está bloqueada: el proyecto de Supabase no
> resuelve, y este cambio necesita dónde guardar suscripciones. La investigación
> y el plan sí se pueden cerrar ahora.

El mecanismo actual dispara el aviso desde el propio dispositivo, y el navegador
decide si despierta a la app. La alternativa es que **el servidor despierte al
dispositivo** mediante Web Push. Eso abre cinco preguntas; la primera y la
segunda deciden la forma del resto.

---

## 1. ¿El aviso lleva contenido, o solo despierta al dispositivo?

**Opciones.**

- **(a) Con contenido.** Un Worker programado calcula el resumen leyendo las
  tareas de Postgres y envía el texto ya hecho, cifrado, al servicio de push.
- **(b) Solo despertar.** El envío no lleva datos: el service worker se
  despierta, calcula el resumen **con la lógica que ya existe** leyendo la base
  local, y lo muestra.

**Evidencia.** El resumen ya se calcula hoy en el dispositivo
(`domain/dailySummary.ts`, reutilizado por el service worker). Los navegadores
exigen que **todo** push muestre una notificación visible, y aquí siempre hay
algo que mostrar: sin pendientes, el texto actual es "No tienes tareas
pendientes 🎉".

**Recomendación: (b).** Mantiene una sola implementación del resumen en vez de
dos que pueden divergir; deja intacto `NOT-009` ("se calcula en el
dispositivo"); y ningún nombre de tarea sale del dispositivo hacia los
servidores de push de Apple, Google o Mozilla. El servidor solo necesita saber
**a quién despertar y a qué hora**, no qué tiene que hacer esa persona.

---

## 2. ¿Y el modo anónimo?

Esta es la pregunta incómoda, y no la vi al abrir el cambio.

Hoy el aviso diario funciona **sin cuenta**: se activa, se calcula y se muestra
en local. Con envío desde servidor hace falta guardar la suscripción del
dispositivo en alguna parte, y ahí el modo anónimo choca de frente con dos
principios: toda entidad persistida lleva dueño desde su primera migración
(Principio VIII), y el aislamiento lo impone RLS, que necesita un usuario
autenticado. Una suscripción sin dueño obligaría a un alta sin autenticar.

**Opciones.**

- **(a) Solo con sesión.** El aviso fiable exige haber iniciado sesión. Sin
  cuenta se queda el mecanismo actual, con su falta de garantías.
- **(b) Suscripciones anónimas.** Técnicamente posible con el diseño (b) de la
  pregunta 1 —el servidor solo guarda un destino y una hora—, pero exige un alta
  sin autenticar y una tabla sin dueño.
- **(c) Exigir sesión para el aviso**, retirando el mecanismo local.

**Recomendación: (a).** La (b) abre un agujero desproporcionado para un aviso
diario. La (c) rompe `AUT-001`: la app funciona entera sin cuenta.

**Esto afecta a la spec y yo no puedo tocarla.** `NOT-001` dice que el usuario
puede activar el aviso, sin condiciones; si la fiabilidad pasa a depender de
tener sesión, hay que escribirlo. Requiere un `/cambio` **antes** de implementar.

---

## 3. ¿Cuándo dispara el servidor, y cómo respeta la hora de cada uno?

Cloudflare permite que **el mismo Worker** que sirve los estáticos exporte
además un manejador programado: se pueden combinar peticiones HTTP, activos
estáticos y disparadores por horario en un solo Worker, y cada disparador invoca
el mismo manejador. Se puede probar en local con `wrangler dev --test-scheduled`.

El Worker no puede despertar "a las 08:00" de cada usuario, porque cada uno está
en su huso. La forma habitual: disparar cada 15 minutos y seleccionar las
suscripciones a las que les toca. Con la zona horaria **IANA** guardada junto a
la suscripción, no con un desfase fijo: el desfase cambia con el horario de
verano y dejaría el aviso descolocado media parte del año.

**Coste** (Principio V, solo capa gratuita): cada 15 minutos son 96 ejecuciones
al día, muy por debajo del límite gratuito de Workers.

---

## 4. ¿Dónde viven las suscripciones y las claves?

Una tabla nueva en Supabase, con dueño y RLS como todo lo demás: cada fila es un
dispositivo (destino del push, sus claves de cifrado, la hora elegida y la zona
horaria). Un usuario tiene tantas filas como dispositivos, y `NOT-006` —como
mucho un aviso al día— pasa a ser por dispositivo.

Las claves VAPID son un par: la pública se hornea en el cliente, la privada vive
como secreto del Worker y **no entra en el repositorio**. Rotarlas invalida
todas las suscripciones existentes, así que se generan una vez.

---

## 5. ¿Con qué se firma y se cifra desde un Worker?

La librería de referencia de Node (`web-push`) **no funciona en Workers**: usa
el módulo `crypto` de Node y ni siquiera el modo de compatibilidad lo resuelve
del todo. Hay alternativas pensadas para runtimes sin Node —`web-push-browser`,
`web-push-neo`, `pushforge`— que usan WebCrypto y cifran con `aes128gcm`, que es
lo que soportan todos los navegadores modernos, Safari 16+ incluido.

**Recomendación:** elegir en el plan, no aquí, con tres criterios: sin
dependencias transitivas, `aes128gcm`, y licencia compatible con AGPL. Lo que sí
queda decidido es **descartar `web-push`**.

---

## 6. ¿Qué pasa con el mecanismo actual?

Debe **retirarse**, no convivir. Dos disparadores independientes pueden avisar
dos veces el mismo día en los dispositivos donde ambos funcionan.

Y una limitación que conviene saber antes de prometer nada: en iPhone y iPad,
Web Push **solo funciona si la app está añadida a la pantalla de inicio**. Es
mejor que hoy —donde no funciona nunca— pero no es universal, y el usuario
tendrá que instalar la PWA. Eso también es materia de spec.

---

## Resumen

| Pregunta | Recomendación |
|---|---|
| Contenido del aviso | Solo despertar; el resumen se sigue calculando en el dispositivo |
| Modo anónimo | Aviso fiable solo con sesión; **exige `/cambio` antes de implementar** |
| Disparo | Un solo Worker, cada 15 min, con zona horaria IANA por suscripción |
| Almacenamiento | Tabla con dueño y RLS; clave privada como secreto del Worker |
| Librería | Descartada `web-push`; elegir entre las de WebCrypto en el plan |
| Mecanismo actual | Retirarlo, no apilarlo. iOS exige instalar la PWA: también es spec |

## Fuentes

- https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
- https://developers.cloudflare.com/workers/examples/multiple-cron-triggers/
- https://github.com/web-push-libs/web-push/issues/718
- https://github.com/ryoppippi/web-push-neo
- https://github.com/draphy/pushforge
