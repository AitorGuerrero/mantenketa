# Feature Specification: Notificaciones push diarias (servidor)

**Feature Branch**: `019-push-notifications-server`

**Created**: 2026-07-11

**Status**: Draft

**Input**: User description: "Notificaciones push diarias fiables mediante Web Push de servidor, reemplazando el mecanismo local (Periodic Background Sync) de la feature 016, que no entrega avisos de forma fiable (no funciona en iOS y en Android depende del engagement score del navegador)."

## Contexto y motivación

La feature 016 intentó entregar un aviso diario de tareas **desde local**, usando
Periodic Background Sync en el service worker. En la práctica no funciona: iOS no
soporta esa API en absoluto, y en Android Chrome el despertado depende del
"engagement score" del navegador (si no abres la app a diario, deja de
dispararse) y del `minInterval` como mínimo no garantizado. Resultado: el usuario
no recibe avisos.

Esta feature reemplaza ese mecanismo por **Web Push de servidor**: un proceso
programado en el backend calcula el resumen diario y envía una notificación push
nativa a los dispositivos del usuario. Es la única vía fiable para entregar un
aviso a una hora concreta cada día, tanto en Android como en iPhone (PWA
instalada, iOS 16.4+).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Recibir el aviso diario de tareas (Priority: P1)

Como usuario con sesión iniciada y notificaciones activadas, cada día a la hora
que configuré recibo en el móvil una notificación push nativa que me dice cuántas
tareas pendientes nuevas hay desde el último aviso y cuántas tareas pendientes
tengo en total. Al pulsarla, se abre la app.

**Why this priority**: Es el valor central de la feature y la razón por la que se
reescribe: sin la entrega fiable del aviso, nada de lo demás importa.

**Independent Test**: Con un usuario que tiene tareas pendientes y el aviso
activado a una hora dada, verificar que a esa hora (en su zona horaria) llega una
única notificación con el texto de conteos correcto, y que al pulsarla se abre la
app en la pantalla principal.

**Acceptance Scenarios**:

1. **Given** un usuario con sesión iniciada, la PWA instalada, permiso de
   notificaciones concedido, el aviso activado a las 08:00 y 3 tareas pendientes
   (1 creada desde el último aviso), **When** llegan las 08:00 en su zona horaria,
   **Then** recibe una notificación push nativa cuyo cuerpo indica "1 nueva" y "3
   pendientes en total".
2. **Given** el mismo usuario, **When** pulsa la notificación, **Then** se abre (o
   se enfoca) la app en la pantalla principal.
3. **Given** un usuario sin ninguna tarea pendiente, **When** llega su hora de
   aviso, **Then** recibe una notificación indicando que no tiene tareas
   pendientes (o, según política de ruido, no recibe aviso — ver Edge Cases).
4. **Given** un usuario con el aviso activado en dos dispositivos, **When** llega
   su hora, **Then** ambos dispositivos reciben la notificación.
5. **Given** un usuario que ya recibió su aviso hoy, **When** el proceso vuelve a
   ejecutarse ese mismo día, **Then** no recibe un segundo aviso ese día.

---

### User Story 2 - Activar y desactivar las notificaciones (Priority: P1)

Como usuario, desde los ajustes de la app puedo activar las notificaciones
diarias (lo que pide permiso al navegador y registra este dispositivo para recibir
push) y desactivarlas (lo que deja de enviarme avisos). Puedo elegir la hora del
aviso.

**Why this priority**: Sin un flujo de alta/baja de suscripción y consentimiento,
el servidor no tiene a quién ni cuándo notificar. Es requisito imprescindible de
la US1.

**Independent Test**: Activar el aviso en un dispositivo, comprobar que queda
registrado para recibir push; desactivarlo y comprobar que deja de recibir.

**Acceptance Scenarios**:

1. **Given** un usuario con sesión iniciada en un dispositivo compatible, **When**
   activa las notificaciones diarias y concede el permiso, **Then** el dispositivo
   queda registrado para recibir avisos y la preferencia (activado + hora) se
   guarda de forma que el servidor pueda usarla.
2. **Given** un usuario con las notificaciones activadas, **When** las desactiva,
   **Then** ese dispositivo deja de recibir avisos.
3. **Given** un usuario en un dispositivo/navegador no compatible o sin sesión
   iniciada, **When** abre los ajustes, **Then** ve un estado honesto de "no
   disponible" en lugar de un interruptor que no hará nada.
4. **Given** un usuario con el aviso activado, **When** cambia la hora del aviso,
   **Then** los siguientes avisos se entregan a la nueva hora.

---

### User Story 3 - Retirada limpia del mecanismo local anterior (Priority: P2)

Como usuario, no quiero recibir avisos duplicados ni comportamientos residuales
del mecanismo local anterior (feature 016). El sistema debe migrar de forma
transparente al nuevo mecanismo de servidor.

**Why this priority**: Evita una mala experiencia (doble notificación o avisos
erráticos) durante la transición, pero no bloquea la entrega del valor principal.

**Independent Test**: En un dispositivo que tenía el aviso local (016) activo,
tras actualizar a esta feature, comprobar que no se disparan avisos por Periodic
Background Sync y que solo llega el aviso de servidor.

**Acceptance Scenarios**:

1. **Given** un dispositivo con el aviso local 016 registrado, **When** se
   despliega esta feature, **Then** el registro de Periodic Background Sync se
   cancela y no vuelve a producir notificaciones.
2. **Given** un usuario que tenía el aviso local activado, **When** actualiza,
   **Then** su preferencia de "activado" y de hora se conserva y pasa a regir el
   aviso de servidor (sin tener que volver a configurarlo), en dispositivos donde
   sea posible.

---

### Edge Cases

- **Sin tareas pendientes**: el aviso indica "No tienes tareas pendientes 🎉".
  (Política por defecto: se envía igualmente para dar señal de vida diaria; ver
  Assumptions si se decide silenciar.)
- **Primer aviso de un usuario** (nunca se le ha notificado): el conteo de
  "nuevas" es 0, para no marcar todo lo existente como nuevo.
- **Suscripción push caducada o revocada** (el usuario desinstaló la PWA, limpió
  datos, o el navegador invalidó el endpoint): el envío falla con un error de
  suscripción no válida; el sistema debe eliminar esa suscripción y no reintentar
  indefinidamente.
- **Tarea compartida de un núcleo**: cuenta para todos los miembros que la ven;
  por tanto, varios miembros pueden recibir aviso de la misma tarea pendiente.
  Consecuencia aceptada del alcance "propias + compartidas" (FR-008/FR-014).
- **Usuario en varias zonas horarias / viaje**: el aviso se entrega según la zona
  horaria registrada del dispositivo/usuario en el momento de configurar.
- **El dispositivo está apagado o sin red a la hora del aviso**: la entrega la
  gestiona el servicio de push del navegador (Google/Apple), que reintenta según
  su TTL; el aviso puede llegar con retraso al reconectar, o expirar.
- **El proceso programado no llega a ejecutarse un día** (incidencia del
  servidor): ese día no hay aviso; el sistema no acumula ni duplica al día
  siguiente.
- **El usuario desactiva el permiso del sistema operativo** sin usar el
  interruptor de la app: los envíos fallan; el sistema trata el endpoint como no
  entregable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST permitir a un usuario con sesión iniciada activar
  las notificaciones diarias desde los ajustes, solicitando el permiso de
  notificaciones del navegador dentro del gesto del usuario.
- **FR-002**: Al activar, el sistema MUST registrar el dispositivo actual como
  destinatario de push, asociándolo al usuario autenticado.
- **FR-003**: El sistema MUST permitir desactivar las notificaciones, tras lo cual
  ese dispositivo MUST dejar de recibir avisos.
- **FR-004**: El sistema MUST permitir configurar la hora del aviso y MUST
  entregar el aviso a esa hora en la zona horaria del usuario.
- **FR-005**: El sistema MUST persistir la preferencia del usuario (activado/
  desactivado, hora y zona horaria) de forma accesible por el proceso de servidor.
- **FR-006**: Un proceso programado en el servidor MUST ejecutarse de forma
  recurrente y, para cada usuario cuya hora local de aviso se haya alcanzado y que
  no haya sido avisado ese día, MUST enviar una notificación push a todos sus
  dispositivos registrados.
- **FR-007**: El contenido del aviso MUST incluir (1) el número de tareas
  pendientes nuevas desde el último aviso de ese usuario y (2) el número total de
  tareas pendientes.
- **FR-008**: El sistema MUST calcular "tareas pendientes" como las tareas no
  completadas **visibles para el usuario** (las suyas propias y las de los núcleos
  compartidos de los que es miembro), y "nuevas" como las pendientes creadas
  después del último aviso entregado; en el primer aviso, "nuevas" MUST ser 0.
- **FR-009**: El sistema MUST entregar como máximo un aviso por usuario y día
  natural (en su zona horaria).
- **FR-010**: Al pulsar la notificación, el sistema MUST abrir o enfocar la app en
  la pantalla principal.
- **FR-011**: El sistema MUST detectar suscripciones push no válidas o caducadas
  al enviar y MUST eliminarlas para no reintentar indefinidamente.
- **FR-012**: En dispositivos o navegadores no compatibles, o sin sesión iniciada,
  el sistema MUST mostrar un estado honesto de "no disponible" y no ofrecer un
  interruptor sin efecto.
- **FR-013**: El sistema MUST retirar de forma limpia el mecanismo local anterior
  (Periodic Background Sync de la feature 016), cancelando su registro para no
  producir avisos duplicados.
- **FR-014**: El sistema MUST restringir el envío de avisos exclusivamente a
  usuarios con sesión iniciada, y cada usuario MUST recibir únicamente el resumen
  de las tareas **visibles para él** (propias y de sus núcleos compartidos), nunca
  de tareas de núcleos a los que no pertenece.
- **FR-015**: El material de credenciales necesario para el envío push MUST
  gestionarse como secreto del servidor y no exponerse al cliente más allá de la
  clave pública necesaria para suscribirse.

### Key Entities *(include if feature involves data)*

- **Suscripción push**: representa un dispositivo/navegador concreto de un usuario
  habilitado para recibir avisos. Atributos: usuario propietario, endpoint del
  servicio de push, claves de cifrado del cliente, fecha de alta, estado de
  validez. Pertenece a un único usuario; un usuario puede tener varias.
- **Preferencia de aviso diario**: activado/desactivado, hora del aviso y zona
  horaria del usuario. Asociada al usuario (o a cada dispositivo, según decisión
  de plan). Necesaria para que el servidor sepa a quién y cuándo notificar.
- **Marca de último aviso**: por usuario, el instante del último aviso entregado
  (para calcular "nuevas") y el día natural del último aviso (para no duplicar).
- **Tarea**: entidad existente; el aviso solo la lee (estado de completado, fecha
  de creación) para derivar los conteos. Sin cambios en su esquema.

## Offline Behavior *(mandatory — Constitution Principle I)*

Esta feature es **inherentemente dependiente del servidor** (no existe alternativa
local fiable para push a una hora dada; ese es el motivo de la reescritura). No
obstante, respeta el carácter local-first del resto de la app:

**What data is readable offline?**
Todas las tareas y su historial siguen siendo legibles sin conexión desde la caché
local (IndexedDB), igual que hoy. Los ajustes de notificaciones (activado + hora)
se muestran desde el estado local.

**What writes are queued locally?**
El cambio del interruptor y de la hora se reflejan localmente al instante. La alta
de la suscripción push y la sincronización de la preferencia hacia el servidor
requieren conexión: si no hay red al activar, la activación queda pendiente y se
completa al reconectar (el usuario recibe un estado claro de "pendiente de
conexión"). La entrega de la notificación en sí no es una escritura del cliente.

**Conflict-resolution rule on sync:**
La preferencia de aviso (activado + hora + zona horaria) se resuelve por
last-write-wins según su marca de actualización. Las suscripciones push son
aditivas por dispositivo (cada dispositivo gestiona la suya); una suscripción
inválida detectada en el envío se elimina en el servidor de forma autoritativa.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario con el aviso activado y tareas pendientes recibe una
  notificación cada día a la hora configurada (±15 minutos respecto a la hora
  fijada), tanto en Android como en iPhone con la PWA instalada.
- **SC-002**: El 100% de los avisos entregados muestran el número correcto de
  tareas pendientes totales y de nuevas desde el último aviso.
- **SC-003**: Ningún usuario recibe más de un aviso por día natural.
- **SC-004**: Tras activar las notificaciones, el usuario recibe su primer aviso
  en el siguiente ciclo diario sin pasos manuales adicionales.
- **SC-005**: Tras la actualización, ningún usuario recibe avisos duplicados
  procedentes del mecanismo local anterior.
- **SC-006**: Las suscripciones caducadas se depuran automáticamente, de modo que
  no se acumulan endpoints muertos ni se generan reintentos indefinidos.

## Assumptions

- **Sesión iniciada obligatoria**: la feature solo aplica a usuarios autenticados
  (Google SSO) cuyas tareas ya se sincronizan al backend. Los usuarios anónimos
  (solo local) no reciben push; ven el estado "no disponible / requiere sesión".
- **Zona horaria por usuario**: se registra la zona horaria del dispositivo al
  configurar el aviso, para entregar a la hora local correcta. El proceso de
  servidor se ejecuta con granularidad suficiente (cada 15 min) para cubrir todas
  las zonas horarias cumpliendo la precisión de SC-001 (±15 min).
- **Envío a todos los dispositivos**: si un usuario activó el aviso en varios
  dispositivos, se notifica a todos.
- **Política de "sin tareas"**: por defecto se envía igualmente un aviso "sin
  pendientes" (misma decisión que la feature 016). Puede revisarse si resulta
  ruidoso.
- **Reutilización de lógica existente**: la derivación de conteos (pendientes,
  nuevas) reutiliza la lógica pura ya existente del resumen diario (feature 016).
- **La preferencia de hora pasa a sincronizarse**: a diferencia de la 016 (donde
  era estrictamente local por dispositivo), ahora la preferencia debe llegar al
  servidor para poder disparar el aviso.
- **Migración de la preferencia previa**: cuando sea posible, se conserva la
  preferencia (activado + hora) que el usuario tuviera en la 016, para no obligar
  a reconfigurar.
- **Infraestructura existente**: se aprovechan el backend y la base de datos ya en
  uso por el proyecto para tareas y autenticación; no se introduce un proveedor de
  push de pago (se usa Web Push estándar de los navegadores).
