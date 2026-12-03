# Spec Delta

## ADDED Requirements

### Requirement: Listado público de turnos libres con cupos abiertos
El sistema SHALL exponer `GET /api/turnos/disponibles` sin sesión y devolver únicamente turnos `disponible` de canchas habilitadas, incluyendo metadatos del partido abierto cuando el turno tenga una reserva vigente con menos de cuatro jugadores.

#### Scenario: Turno libre sin solicitud
- **WHEN** un visitante consulta los turnos libres de una fecha
- **THEN** el turno `disponible` sin reserva vigente aparece sin metadatos de cupos

#### Scenario: Turno con cupos abiertos
- **WHEN** un turno `disponible` tiene una reserva vigente con menos de cuatro jugadores
- **THEN** el listado incluye `partidoId`, `categoria`, `cuposOcupados`, `lugaresFaltantes` y `esCompleta: false`

#### Scenario: Turno ocupado o cerrado
- **WHEN** un turno está `reservado`, `cancelado`, `jugado` o `bloqueado`
- **THEN** el turno no aparece en el listado público de libres

## MODIFIED Requirements

### Requirement: Estados y consulta de turnos
El sistema SHALL mantener los estados `disponible`, `reservado`, `cancelado`, `jugado` y `bloqueado`, y SHALL exponer `GET /api/turnos` y `GET /api/turnos/:id` con filtros de `req.query` `fecha`, `canchaId`, `estado` y paginación con `page` y `limit`. Para jugadores y visitantes, los turnos `disponible` con cupos abiertos incluyen la categoría y los lugares faltantes del partido asociado.

#### Scenario: Administrador consulta todos los turnos
- **WHEN** un administrador solicita `GET /api/turnos` con su sesión válida
- **THEN** el sistema responde `200` con turnos de todos los estados

#### Scenario: Jugador consulta solo turnos disponibles
- **WHEN** un jugador solicita `GET /api/turnos` con o sin `estado=reservado` en la consulta
- **THEN** el sistema responde `200` únicamente con turnos en estado `disponible`, con metadatos de cupos cuando corresponda

#### Scenario: Turno con cupos completos
- **WHEN** un turno alcanza los cuatro jugadores
- **THEN** el turno pasa a `reservado` y deja de figurar entre los disponibles

#### Scenario: Filtros por fecha y cancha
- **WHEN** un usuario autenticado incluye `fecha`, `canchaId`, `page` o `limit` válidos en la consulta
- **THEN** el sistema devuelve solo los turnos que cumplen esos filtros

#### Scenario: Filtro inválido o turno inexistente
- **WHEN** los filtros no son válidos o el identificador de ruta no corresponde a un turno
- **THEN** el sistema responde `400` o `404` según corresponda

### Requirement: Transiciones de turno validadas contra reservas activas
El sistema SHALL permitir únicamente las transiciones de estado definidas y SHALL rechazar con `409` cualquier cambio manual a `disponible`, `bloqueado` o `cancelado` cuando el turno tenga una reserva activa. La transición automática `disponible → reservado` al completar cuatro jugadores SHALL ejecutarse dentro de la transacción de inscripción, con bloqueo pesimista sobre la reserva y el turno.

#### Scenario: Bloqueo de turno con reserva activa
- **WHEN** un administrador intenta bloquear un turno que tiene una reserva activa, incluso con cupos abiertos
- **THEN** la operación se rechaza con `409` y el turno conserva su estado

#### Scenario: Cancelación de turno con reserva activa
- **WHEN** un administrador intenta cancelar un turno que tiene una reserva activa
- **THEN** la operación se rechaza con `409` y la reserva permanece vinculada

#### Scenario: Cierre automático al completar cupos
- **WHEN** la inscripción que ocupa el cuarto lugar se confirma en una transacción
- **THEN** el turno pasa de `disponible` a `reservado` y deja de publicarse como libre

#### Scenario: Republicación manual sin reserva activa
- **WHEN** un administrador republica manualmente un turno cancelado sin reservas activas
- **THEN** el turno pasa a `disponible` y vuelve a aparecer en el listado de turnos libres

#### Scenario: Transición concurrente sobre el último lugar
- **WHEN** dos operaciones intentan completar simultáneamente los cupos de un mismo turno
- **THEN** solo se aplica la primera transacción confirmada y la otra recibe `409`
