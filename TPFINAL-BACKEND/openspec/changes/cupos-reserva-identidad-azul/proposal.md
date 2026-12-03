# Proposal

## Why

La grilla actual oculta el turno en cuanto llega la primera solicitud y obliga a crear los partidos desde una pantalla separada, por lo que un jugador no puede ver ni completar cupos abiertos en un mismo horario. Además, los casilleros son anchos, el azul de la identidad es poco intenso y el logo tarda en aparecer durante la carga de la sesión.

## What Changes

- **BREAKING** `POST /api/reservas` acepta `turnoId`, `cuposOcupados` (1–4) y `categoria`. Con 4 jugadores el turno pasa a `reservado` al confirmarse la reserva; con menos de 4 permanece `disponible` y se publica como horario con cupos abiertos.
- Se crea automáticamente el `Partido` asociado a la reserva, con la categoría elegida y el agregado `cuposOcupados` como fuente de verdad de jugadores confirmados; las inscripciones posteriores incrementan ese agregado y cierran el turno al llegar a 4.
- `GET /api/turnos/disponibles` y `GET /api/turnos` (jugador) exponen por turno `partidoId`, `categoria`, `cuposOcupados`, `lugaresFaltantes` y `esCompleta`, manteniendo el filtro estricto por `estado = 'disponible'`.
- **BREAKING** `POST /api/partidos/:id/inscripciones` admite partidos incompletos cuyo turno sigue `disponible` con cupos abiertos; la cuarta inscripción transiciona atómicamente el partido a `completo` y el turno a `reservado`.
- Se conservan la confirmación/rechazo administrativo, la cancelación sin republicación automática, la compatibilidad de categoría (±1), la baja lógica y el bloqueo pesimista en MySQL.
- El cliente compacta todas las celdas de horarios con scroll horizontal/responsive, agrega selección de cantidad de jugadores y categoría en la confirmación, muestra los lugares faltantes dentro de cada celda pública y permite sumarse desde la grilla.
- Se elimina la ruta y el ítem de menú independientes de `Partidos`; la gestión administrativa queda integrada en la vista de Reserva.
- Se intensifica el azul en tokens, fondos, encabezados, superficies y acentos, combinado con los verdes del logo, y se muestra el logo original desde el primer renderizado mediante marcado estático en `index.html`.
- Se actualizan Swagger, tests del backend, `README.md` y el checklist de la consigna del TP.

## Capabilities

### New Capabilities

- `web-client-experience`: grilla horaria compacta y responsive, cupos abiertos visibles, confirmación con jugadores/categoría, navegación sin vista separada de Partidos e identidad visual azul/verde con logo inmediato.

### Modified Capabilities

- `reservation-management`: creación con categoría, publicación de reservas incompletas y cierre automático del turno al completar 4 jugadores.
- `slot-management`: los turnos con cupos abiertos siguen en `disponible` y solo pasan a `reservado` al completarse; el listado público incluye metadatos de cupos sin exponer estados ocupados.
- `incomplete-matches`: el partido se genera desde la reserva, las inscripciones pueden usar un turno `disponible` con cupos abiertos y la última inscripción cierra el turno.

## Impact

- Backend: `Reserva.categoria`, validaciones, servicios de reserva/turno/partido con transacciones `LOCK.UPDATE`, serialización pública, Swagger y tests.
- Frontend: `ReservaPage`, API client, estilos globales/tokens, `AppShell`, `App`, `index.html` y asset del logo.
- Documentación: specs delta, checklist de 14 puntos, `README.md`.
- Verificación: `npm test` en `TPFINAL-BACKEND` y `npm run build` en `4toset-padel-front`; sin commit ni push.
