# Spec Delta

## MODIFIED Requirements

### Requirement: Avisos de decisión sobre reservas

El sistema SHALL enviar un aviso al confirmar, rechazar o cancelar una reserva, indicando el estado resultante y si el turno permanece reservado, vuelve a disponible o queda cancelado. El aviso de confirmación SHALL entregarse al jugador titular y al destinatario administrativo; los avisos de rechazo y cancelación SHALL entregarse al jugador titular y al destinatario administrativo.

#### Scenario: Reserva confirmada

- **WHEN** un administrador confirma una reserva
- **THEN** el jugador titular y los administradores reciben el aviso con el turno reservado

#### Scenario: Reserva rechazada

- **WHEN** un administrador rechaza una reserva
- **THEN** los destinatarios reciben el aviso indicando que el turno volvió a disponible

#### Scenario: Reserva cancelada

- **WHEN** un administrador cancela una reserva
- **THEN** los destinatarios reciben el aviso indicando que el turno quedó cancelado y no se republicó automáticamente
