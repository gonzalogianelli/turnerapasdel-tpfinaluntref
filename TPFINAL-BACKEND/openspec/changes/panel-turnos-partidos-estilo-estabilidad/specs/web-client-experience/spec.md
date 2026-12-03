# Spec Delta

## ADDED Requirements

### Requirement: Grilla y navegación de la pantalla principal
La pantalla principal SHALL ocultar turnos libres cuya hora de inicio ya pasó cuando la fecha seleccionada es hoy, ocultar turnos no disponibles y ocultar de la grilla el turno ya seleccionado por el usuario. El navbar de visitantes NO SHALL mostrar un botón “Reserva”. Registro, login y logout SHALL redirigir a la pantalla principal de turnos.

#### Scenario: Turno vencido
- **WHEN** un jugador abre la grilla de hoy después de la hora de inicio de un turno libre
- **THEN** ese turno no aparece entre los horarios disponibles

#### Scenario: Selección vigente
- **WHEN** un usuario selecciona un turno libre y se recarga la grilla
- **THEN** el turno sigue figure en “Tu selección” pero no en la grilla de libres

### Requirement: Avisos y decisiones del administrador
El administrador SHALL poder aprobar o rechazar cada solicitud pendiente desde los avisos de la pantalla principal. Al decidir, la API SHALL actualizar la reserva y el turno, disparar la notificación por correo correspondiente y el cliente SHALL recargar avisos y turnos.

#### Scenario: Aprobación
- **WHEN** el administrador aprueba una solicitud pendiente
- **THEN** la reserva pasa a `confirmada`, el turno sigue `reservado` y se envía el aviso de confirmación

#### Scenario: Rechazo
- **WHEN** el administrador rechaza una solicitud pendiente
- **THEN** la reserva pasa a `rechazada`, el turno vuelve a `disponible` y se envía el aviso de rechazo

### Requirement: Contador de notificaciones y partidos incompletos
El ícono de notificaciones SHALL mostrar la cantidad de reservas pendientes al administrador (y las propias al jugador) después de una nueva reserva. La pantalla principal SHALL mostrar un aviso visible cuando existan partidos incompletos, con fecha/horario, categoría y lugares faltantes.

#### Scenario: Nueva reserva
- **WHEN** un jugador registra una reserva
- **THEN** el contador del ícono de notificaciones del administrador aumenta en uno al actualizar

#### Scenario: Partido incompleto
- **WHEN** hay un partido en estado `incompleto` con fecha futura
- **THEN** la pantalla principal muestra el aviso y un enlace a la sección Partidos

### Requirement: Modal de usuario y estilo unificado
El modal de alta o edición de usuario SHALL mantener visible su cabecera y permitir recorrer todo el formulario sin cortes en pantallas pequeñas. La interfaz SHALL usar una única tipografía y combinar azul con el verde del logo.
