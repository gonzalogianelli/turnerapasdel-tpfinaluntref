# Spec Delta

## ADDED Requirements

### Requirement: Alta automática del partido desde la reserva
El sistema SHALL crear el partido asociado en la misma transacción que la reserva, con la categoría declarada por el jugador, `incompleto` cuando se declaran entre uno y tres jugadores y `completo` cuando se declaran cuatro.

#### Scenario: Reserva con cupos abiertos
- **WHEN** se crea una reserva con `cuposOcupados: 2` y categoría `quinta`
- **THEN** se crea un partido `incompleto` de categoría `quinta` con dos lugares ocupados y dos faltantes

#### Scenario: Reserva completa
- **WHEN** se crea una reserva con `cuposOcupados: 4`
- **THEN** se crea un partido `completo` con cero lugares faltantes y el turno queda `reservado`

#### Scenario: Alta administrativa existente
- **WHEN** un administrador crea un partido sobre una reserva que aún no tiene partido asociado
- **THEN** el sistema conserva el comportamiento actual sobre reserva confirmada y turno `reservado`

## MODIFIED Requirements

### Requirement: Consulta de huecos disponibles
El sistema SHALL exponer `GET /api/partidos` con filtros de `req.query` `categoria`, `estado`, `fecha`, `page` y `limit`. Visitantes y jugadores SHALL ver solo partidos `incompleto`, incluso cuando el turno asociado siga `disponible`; un administrador SHALL ver todos los estados.

#### Scenario: Visitante consulta huecos
- **WHEN** un visitante solicita el listado de partidos sin cookie de sesión
- **THEN** el sistema responde `200` únicamente con partidos en estado `incompleto`

#### Scenario: Jugador consulta huecos
- **WHEN** un jugador con sesión válida solicita el listado de partidos
- **THEN** el sistema responde `200` únicamente con partidos en estado `incompleto`

#### Scenario: Administrador consulta todos los partidos
- **WHEN** un administrador con sesión válida solicita el listado de partidos
- **THEN** el sistema responde `200` con partidos de todos los estados

#### Scenario: Filtros y paginación aplicados
- **WHEN** la consulta incluye valores válidos de `categoria`, `estado`, `fecha`, `page` o `limit`
- **THEN** el sistema devuelve solo los partidos que cumplen esos filtros con la paginación solicitada

#### Scenario: Filtro inválido
- **WHEN** alguno de los filtros o parámetros de paginación no tiene un valor válido
- **THEN** el sistema responde `400` y no devuelve resultados parciales

### Requirement: Inscripción de jugadores
El sistema SHALL permitir que un jugador autenticado se inscriba en un partido `incompleto` mediante `POST /api/partidos/:id/inscripciones`, siempre que quede un lugar, no esté ya inscripto ni sea el titular, la categoría sea compatible, la reserva esté `confirmada` y el turno siga `disponible` con cupos abiertos o `reservado`.

#### Scenario: Inscripción válida
- **WHEN** un jugador compatible se inscribe en un partido `incompleto` con reserva confirmada y turno `disponible` con cupos abiertos o `reservado`
- **THEN** el sistema responde `201`, registra la inscripción e incrementa en uno el agregado `cuposOcupados` de la reserva

#### Scenario: Partido sin lugares
- **WHEN** el partido ya tiene cuatro jugadores confirmados
- **THEN** el sistema responde `409` y no agrega la inscripción

#### Scenario: Jugador repetido
- **WHEN** el jugador ya tiene una inscripción en ese partido o es el titular de la reserva
- **THEN** el sistema responde `409` y no duplica la inscripción ni los cupos

#### Scenario: Partido o turno inactivo
- **WHEN** el partido está `cancelado` o `jugado`, la reserva no está `confirmada`, o el turno ya no está `disponible` ni `reservado`
- **THEN** el sistema responde `409` y no registra la inscripción

### Requirement: Concurrencia en el último cupo
El sistema SHALL procesar las inscripciones simultáneas al último lugar de forma serializada, aceptando solo la primera y respondiendo `409` a las demás. La transacción ganadora SHALL marcar el partido `completo` y el turno `reservado`.

#### Scenario: Dos inscripciones simultáneas al último lugar
- **WHEN** dos jugadores intentan inscribirse al mismo tiempo cuando queda un solo lugar
- **THEN** una inscripción responde `201`, la otra responde `409`, el partido queda `completo` y el turno queda `reservado`

#### Scenario: Intento posterior sobre partido completo
- **WHEN** otro jugador intenta inscribirse después de que se ocupó el último lugar
- **THEN** el sistema responde `409`, el partido sigue `completo` y el turno no reaparece como disponible

### Requirement: Baja de jugadores sin republicación
El sistema SHALL permitir que un jugador se dé de baja de su propia inscripción y que un administrador retire cualquier inscripción mediante `DELETE /api/partidos/:id/inscripciones/:usuarioId`, marcando la inscripción como dada de baja lógicamente, decrementando el agregado de cupos cuando corresponda y sin devolver el turno a `disponible`.

#### Scenario: Baja propia
- **WHEN** un jugador solicita la baja de su inscripción en un partido
- **THEN** el sistema responde `200`, marca la inscripción con `deletedAt` no nulo, decrementa `cuposOcupados` y el partido pasa a `incompleto` si estaba `completo`

#### Scenario: Baja dispuesta por el administrador
- **WHEN** un administrador quita la inscripción de otro jugador
- **THEN** el sistema responde `200`, marca la inscripción con `deletedAt` no nulo y actualiza los lugares ocupados del partido y de la reserva

#### Scenario: Baja a último momento
- **WHEN** un jugador se da de baja cerca del inicio del turno, incluso si el partido estaba completo
- **THEN** el partido vuelve a `incompleto`, el turno permanece ocupado o `jugado` y no se publica nuevamente como disponible

#### Scenario: Jugador intenta quitar a otro
- **WHEN** un jugador intenta bajar la inscripción de un tercero
- **THEN** el sistema responde `403` y no modifica la inscripción

#### Scenario: Reinscripción luego de una baja
- **WHEN** un jugador dado de baja intenta inscribirse nuevamente en el mismo partido
- **THEN** el sistema responde `409` y no crea una segunda inscripción

#### Scenario: Inscripción inexistente
- **WHEN** el jugador indicado no tiene una inscripción vigente en el partido
- **THEN** el sistema responde `404` y no modifica los cupos

#### Scenario: Baja sobre partido terminal
- **WHEN** un jugador o administrador intenta bajar una inscripción de un partido `jugado` o `cancelado`
- **THEN** el sistema responde `409` y conserva la inscripción

### Requirement: Cancelación por falta de quórum
El sistema SHALL permitir que un administrador cancele un partido `incompleto` mediante `PATCH /api/partidos/:id/cancelar`, marcando todas las inscripciones como dadas de baja lógicamente y cancelando la reserva y el turno sin republicación automática, tanto si el turno estaba `disponible` con cupos abiertos como `reservado`.

#### Scenario: Cancelación de partido incompleto
- **WHEN** un administrador cancela un partido incompleto con turno `disponible` con cupos abiertos o `reservado`
- **THEN** el sistema responde `200`, da de baja las inscripciones, cancela el partido y la reserva, y el turno pasa a `cancelado`

#### Scenario: Turno cancelado no reaparece
- **WHEN** un jugador consulta los turnos disponibles después de la cancelación por quórum
- **THEN** el turno cancelado no aparece en el listado de disponibles

#### Scenario: Partido completo
- **WHEN** un administrador intenta cancelar por quórum un partido con cuatro jugadores confirmados
- **THEN** el sistema responde `409` y no modifica el partido ni el turno

#### Scenario: Cancelación sin sesión o por un jugador
- **WHEN** la cancelación la solicita un jugador o una solicitud sin cookie válida
- **THEN** el sistema responde `403` o `401` según corresponda y no aplica la cancelación

#### Scenario: Historial de inscripciones conservado
- **WHEN** se cancela un partido por quórum
- **THEN** las inscripciones permanecen en MySQL con `deletedAt` no nulo y dejan de contarse como lugares ocupados
