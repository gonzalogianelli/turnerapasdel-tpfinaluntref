# Spec Delta

## ADDED Requirements

### Requirement: Categoría de la reserva
El sistema SHALL exigir una categoría válida en `POST /api/reservas` y SHALL usarla para crear el partido asociado, incluso cuando la reserva se solicite con cuatro jugadores.

#### Scenario: Categoría inválida
- **WHEN** la `categoria` enviada no pertenece a las ocho categorías definidas
- **THEN** el sistema responde `400` y no crea la reserva ni el partido

#### Scenario: Categoría válida
- **WHEN** la `categoria` enviada pertenece a las ocho categorías definidas
- **THEN** el sistema persiste la categoría en el partido asociado a la reserva

### Requirement: Cierre automático al completar los cupos
El sistema SHALL cerrar automáticamente el partido y el turno cuando el agregado `cuposOcupados` alcance cuatro, ya sea por la cantidad declarada al solicitar o por inscripciones posteriores.

#### Scenario: Inscripción que completa los cupos
- **WHEN** se registra una inscripción cuando `cuposOcupados` era 3
- **THEN** el agregado pasa a 4, el partido pasa a `completo` y el turno pasa a `reservado`

### Requirement: Titular de la reserva no se inscribe dos veces
El sistema NO SHALL registrar una inscripción para el jugador titular en el partido creado por su propia reserva.

#### Scenario: Titular no se inscribe dos veces
- **WHEN** el jugador titular intenta inscribirse en el partido creado por su propia reserva
- **THEN** el sistema responde `409` y no agrega una inscripción ni incrementa los cupos

## MODIFIED Requirements

### Requirement: Solicitud de reserva sobre turno disponible
El sistema SHALL permitir que un jugador autenticado solicite una reserva mediante `POST /api/reservas` indicando `turnoId`, `cuposOcupados` entre 1 y 4 y `categoria`. Con 4 jugadores el turno pasa a `reservado` automáticamente; con menos de 4 permanece `disponible` mientras exista la solicitud, sin admitir otra solicitud general sobre el mismo turno.

#### Scenario: Solicitud válida
- **WHEN** un jugador solicita un turno `disponible` con `cuposOcupados` válido y categoría válida
- **THEN** el sistema responde `201`, crea la reserva `pendiente` y el partido asociado; con 4 jugadores el turno pasa a `reservado` y con menos de 4 sigue `disponible` con lugares faltantes publicados

#### Scenario: Turno ya reservado
- **WHEN** un jugador intenta solicitar un turno que ya está `reservado`
- **THEN** el sistema responde `409` y no crea otra reserva sobre ese turno

#### Scenario: Turno inexistente
- **WHEN** el `turnoId` enviado no corresponde a un turno existente
- **THEN** el sistema responde `404`

#### Scenario: Cupos fuera de rango
- **WHEN** `cuposOcupados` no está entre 1 y 4
- **THEN** el sistema responde `400` y no crea la reserva

#### Scenario: Solicitud sin sesión
- **WHEN** una solicitud de reserva no incluye una cookie de sesión válida
- **THEN** el sistema responde `401`

### Requirement: Control de doble reserva por turno
El sistema SHALL garantizar que un turno admita una sola solicitud vigente, incluso cuando con cupos abiertos siga en estado `disponible`, rechazando cualquier nueva solicitud general con `409`. Las incorporaciones posteriores SHALL realizarse como inscripciones al partido asociado, no como nuevas reservas.

#### Scenario: Dos solicitudes simultáneas
- **WHEN** dos jugadores solicitan el mismo turno `disponible` al mismo tiempo
- **THEN** una solicitud responde `201` y la otra responde `409`

#### Scenario: Historial conservado
- **WHEN** un turno ya tiene una solicitud aceptada, incluso con cupos abiertos
- **THEN** el sistema conserva esa reserva en DB y rechaza nuevas solicitudes generales sobre el mismo turno

#### Scenario: Intento del administrador de duplicar
- **WHEN** se intenta crear una segunda reserva sobre el mismo turno con solicitud vigente
- **THEN** el sistema responde `409` y no modifica la reserva existente ni el partido asociado

### Requirement: Cupos de la reserva
El sistema SHALL registrar `cupoMaximo = 4` y `cuposOcupados` como agregado de jugadores confirmados. El valor inicial lo declara quien solicita; cada inscripción posterior al partido asociado lo incrementa dentro de la misma transacción, y una baja lo decrementa sin reactivar turnos cerrados.

#### Scenario: Reserva incompleta
- **WHEN** una reserva tiene `cuposOcupados` menor que 4
- **THEN** la respuesta informa los lugares ocupados y los faltantes hasta completar 4

#### Scenario: Reserva completa
- **WHEN** una reserva tiene `cuposOcupados` igual a 4, ya sea por declaración inicial o por inscripciones posteriores
- **THEN** la respuesta la marca como completa, informa cero lugares faltantes y el turno queda `reservado`

#### Scenario: Actualización de cupos por el administrador
- **WHEN** un administrador actualiza `cuposOcupados` de una reserva con un valor entre 1 y 4
- **THEN** el sistema persiste el nuevo valor, recalcula lugares faltantes y ajusta el estado del partido y del turno según corresponda

### Requirement: Partido asociado con inscripciones individuales
El sistema SHALL crear automáticamente un único partido asociado al solicitar la reserva, con la `categoria` indicada, y SHALL mantener `cuposOcupados` sincronizado con la solicitud inicial y las inscripciones posteriores vigentes, sin permitir más de cuatro jugadores.

#### Scenario: Partido creado sobre reserva confirmada
- **WHEN** se crea una reserva con categoría válida y entre 1 y 4 jugadores
- **THEN** el sistema crea el partido asociado con esa categoría, `incompleto` si falta al menos un jugador y `completo` si son cuatro

#### Scenario: Inscripciones del partido no alteran el agregado de la reserva
- **WHEN** los jugadores se inscriben o se dan de baja del partido asociado
- **THEN** `GET /api/reservas` y `GET /api/reservas/:id` reflejan el agregado vigente sin duplicar al titular ni superar cuatro jugadores

#### Scenario: Reserva inactiva
- **WHEN** la reserva asociada a un partido deja de estar confirmada o rechazada
- **THEN** el partido no admite nuevas inscripciones y responde `409`

### Requirement: Confirmación y rechazo por el administrador
El sistema SHALL permitir que un administrador confirme o rechace una reserva pendiente mediante `PATCH /api/reservas/:id/confirmar` y `PATCH /api/reservas/:id/rechazar`. La confirmación mantiene `reservado` cuando los cupos están completos y mantiene `disponible` con cupos publicados cuando faltan jugadores; el rechazo deja el turno `disponible` y cancela el partido asociado.

#### Scenario: Confirmación de reserva
- **WHEN** un administrador confirma una reserva pendiente
- **THEN** la reserva pasa a `confirmada`; con cuatro jugadores el turno permanece `reservado` y con cupos abiertos permanece `disponible` informando los lugares faltantes

#### Scenario: Rechazo de reserva
- **WHEN** un administrador rechaza una reserva pendiente
- **THEN** la reserva pasa a `rechazada`, el partido se marca `cancelado` y el turno vuelve a `disponible` sin cupos publicados

#### Scenario: Jugador intenta confirmar o rechazar
- **WHEN** un jugador solicita confirmar o rechazar una reserva
- **THEN** el sistema responde `403` y no modifica la reserva ni el turno

#### Scenario: Reserva inexistente o ya resuelta
- **WHEN** el identificador no existe o la reserva ya estaba confirmada o rechazada
- **THEN** el sistema responde `404` o `409` según corresponda

### Requirement: Cancelación sin republicación automática
El sistema SHALL permitir que un administrador cancele una reserva confirmada mediante `PATCH /api/reservas/:id/cancelar`, dejando el turno en estado `cancelado` y NO SHALL volverlo a `disponible` sin una republicación explícita del administrador, incluso si la reserva tenía cupos abiertos.

#### Scenario: Cancelación de reserva confirmada
- **WHEN** un administrador cancela una reserva confirmada, completa o con cupos abiertos
- **THEN** la reserva pasa a `cancelada`, el partido se cancela con baja lógica de inscripciones y el turno pasa a `cancelado`

#### Scenario: Turno cancelado no aparece como disponible
- **WHEN** un jugador consulta el listado de turnos disponibles después de una cancelación confirmada
- **THEN** el turno cancelado no aparece en la respuesta

#### Scenario: Republicación manual requerida
- **WHEN** el administrador no ha republicado explícitamente el turno cancelado
- **THEN** el turno permanece fuera del listado de disponibles

#### Scenario: Jugador intenta cancelar
- **WHEN** un jugador solicita `PATCH /api/reservas/:id/cancelar` sobre una reserva confirmada
- **THEN** el sistema responde `403` y no modifica la reserva ni el turno; el alta pendiente propia conserva su regla de baja existente

#### Scenario: Cancelación por falta de quórum de un partido asociado
- **WHEN** un administrador cancela por quórum el partido asociado a una reserva confirmada con turno `disponible` o `reservado`
- **THEN** la reserva pasa a `cancelada`, el turno a `cancelado` y ninguno vuelve a `disponible` sin una republicación manual explícita

### Requirement: Rechazo de reserva solo desde turno reservado
El sistema SHALL confirmar dentro de la transacción de rechazo que el turno asociado sigue en `reservado` o en `disponible` con cupos abiertos de esa misma reserva. Si el turno ya fue cancelado, jugado, bloqueado o republicado para otra solicitud, el rechazo SHALL fallar con `409` sin modificar la reserva ni el turno.

#### Scenario: Rechazo válido
- **WHEN** un administrador rechaza una solicitud cuyo turno sigue `reservado` o `disponible` con cupos abiertos de esa reserva
- **THEN** la solicitud pasa a `rechazada`, el partido se cancela, el turno vuelve o permanece `disponible` y se envía el aviso por correo

#### Scenario: Rechazo sobre turno ya cancelado
- **WHEN** un administrador intenta rechazar una solicitud cuyo turno ya está `cancelado`
- **THEN** la operación devuelve `409` y la reserva conserva su estado anterior

#### Scenario: Rechazo sobre turno republicado
- **WHEN** un administrador intenta rechazar una solicitud después de que el turno fue republicado manualmente para otra solicitud
- **THEN** la operación devuelve `409` y no se altera el listado de turnos disponibles

#### Scenario: Rechazo concurrente
- **WHEN** dos rechazos llegan simultáneamente para la misma solicitud
- **THEN** solo el primero se confirma y el segundo recibe `409`
