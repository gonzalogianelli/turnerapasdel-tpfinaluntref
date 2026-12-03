# Design

## Context

El backend ya persiste `Turno`, `Reserva`, `Partido` e `Inscripcion` con transacciones y `LOCK.UPDATE`, pero la primera solicitud de reserva pasa el turno a `reservado` y el cliente oculta el horario. La categoría vive en `User` y `Partido`, y los partidos se crean por separado desde el rol administrador. El frontend ya tiene una grilla única de reserva, pero con casilleros anchos, paleta azul tenue y logo que aparece recién después de resolver la sesión. Ver `proposal.md` para la motivación y los deltas de specs para el contrato observable.

## Goals / Non-Goals

**Goals:**

- Unificar reserva y armado de partido en una sola operación persistsente.
- Mantener un único agregado de cupos y una transición atómica a `reservado` al llegar a cuatro.
- Publicar cupos abiertos sin exponer turnos ocupados ni romper RBAC.
- Dar identidad visual azul intenso con acentos verdes y logo visible desde el primer render.
- conservar las pruebas y la documentación de la consigna del TP en verde.

**Non-Goals:**

- No cambiar el par de roles (`administrador`/`jugador`) ni permitir que un jugador cree, edite o cancele partidos por endpoints administrativos.
- No implementar torneos, cuadros, rankings ni multi-complejo.
- No automatizar la cancelación por quórum con temporizador de una hora (la operación administrativa existente se mantiene y se ajusta a los nuevos estados).
- No hacer commit ni push.

## Decisions

1. **`Reserva.cuposOcupados` como única fuente de verdad.** El valor lo declara quien reserva (1–4, incluye al titular y acompañantes no registrados) y las inscripciones posteriores lo incrementan; las bajas lo decrementan. `Inscripcion` sigue registrando solo jugadores con sesión que se suman. Se descartó contar solo inscripciones porque perdería a los acompañantes declarados que no tienen usuario.

2. **Nueva columna `categoria` en `Reserva`.** Se persiste en la misma transacción y se replica en `Partido`. Se descartó usar solo la categoría del jugador porque la reserva puede declarar acompañantes de categoría distinta y el partido necesita una categoría canonónica para validar inscripciones (±1). La columna se agrega con el mismo patrón idempotente usado para `deletedAt` en `src/models/index.js`, dado que `sequelize.sync()` no altera tablas existentes.

3. **Transición de turno.** Con cuatro jugadores el turno pasa a `reservado` en la creación de la reserva; con menos de cuatro permanece `disponible` y se publica con metadatos de cupos. Esto modifica la regla actual de "primera solicitud ⇒ `reservado`" de `AGENTS.md` y de `openspec/specs/`, por lo que el cambio queda explicitado en los deltas y requiere aprobación. Se descartó un estado nuevo `cupos_abiertos` porque obligaría a migrar el ENUM, ampliar el filtro público y actualizar todas las transiciones sin beneficio observable.

4. **Partido automático, decisión administrativa conservada.** `POST /api/reservas` crea reserva `pendiente` y partido en la misma transacción. `PATCH /api/reservas/:id/confirmar` mantiene `reservado` si ya hay cuatro y mantiene `disponible` con cupos publicados si faltan; el rechazo cancela el partido y libera el turno. Las inscripciones requieren reserva `confirmada`. Se descartó auto-confirmar la reserva porque `AGENTS.md` reserva confirmar/rechazar/cancelar al administrador.

5. **Concurrencia.** Se reutilizan las transacciones con `Transaction.LOCK.UPDATE` sobre `Turno` y `Reserva`; el conteo de cupos y el cambio a `reservado` ocurren antes del commit. La última inscripción gana y las demás reciben `409`. El índice único de `Inscripcion` y la búsqueda con `paranoid: false` evitan duplicados, incluso tras bajas lógicas.

6. **Serialización pública sin entidad nueva.** `listTurnosDisponiblesPublicos` y el listado de jugadores enriquecen cada `Turno` con `partidoId`, `categoria`, `cuposOcupados`, `lugaresFaltantes` y `esCompleta`, solo cuando existe una reserva vigente incompleta. Se descartó crear un endpoint nuevo porque la grilla ya consume `/api/turnos/disponibles`.

7. **Cliente.** Se introducen clases de celda compactas reutilizables con `minmax` angosto, padding reducido y scroll horizontal; la confirmación agrega selector de jugadores y categoría; la celda pública muestra faltantes y el botón de sumarse. Se eliminan la ruta `/partidos`, el enlace del menú y el acceso rápido del dashboard, conservando las acciones administrativas dentro de Reserva. Los tokens pasan a un azul dominante con acentos `--logo-lime`/`--logo-green`, y `index.html` incluye el logo original como marcado estático previo al montaje de React.

8. **Documentación y QA.** Swagger incorpora `categoria` y los metadatos de cupos; los tests existentes que esperan `reservado` tras una solicitud de 1–3 jugadores se ajustan y se agregan casos de cierre automático, inscripción, categoría y concurrencia. El checklist de 14 puntos se revalida sobre el código final.

## Risks / Trade-offs

- [Cambio de semántica de `disponible`] → Mitigación: el listado sigue filtrando estrictamente por `disponible` y se publican solo metadatos de cupos; nunca se exponen turnos `reservado`, `cancelado`, `jugado` o `bloqueado`.
- [Dos solicitudes sobre un turno con cupos abiertos] → Mitigación: `crearReserva` busca reservas activas además del estado del turno y responde `409` bajo `LOCK.UPDATE`.
- [Cupos declarados vs. inscripciones] → Mitigación: documentar en Swagger/README que `cuposOcupados` agrega acompañantes no registrados y que `Inscripcion` contiene solo jugadores con sesión; el titular nunca se inscribe dos veces.
- [Plantillas de correo con texto de "solicitud pendiente"] → Mitigación: actualizar textos y tests para distinguir reserva con cupos abiertos de reserva cerrada sin cambiar el disparo fire-and-forget.
- [Divergencia con cambios no commiteados ya presentes] → Mitigación: trabajar sobre el estado actual del árbol, no sobre HEAD, y ejecutar la suite completa antes de reportar.
- [Reinscripción tras baja] → Mitigación: se mantiene el `409` actual; los jugadores que se bajan no pueden volver a sumarse salvo que se cambie explícitamente otra spec.

## Migration Plan

1. Agregar `Reserva.categoria` (ENUM de ocho valores, nullable para históricas) con verificación idempotente de columna al inicializar modelos.
2. Backfill: las reservas históricas sin categoría conservan `null`; solo las vigentes deben tener valor para publicar cupos.
3. Ajustar validaciones, servicios, Swagger y tests en una sola rama de trabajo sin commit.
4. Verificar con `npm test` y `npm run build`; el rollback consiste en revertir los archivos del cambio y eliminar la columna recién agregada, conservando el histórico de reservas.

## Open Questions

Ninguna: las decisiones que afectan specs, enfoque o tareas quedaron resueltas arriba y en los deltas para su aprobación.
