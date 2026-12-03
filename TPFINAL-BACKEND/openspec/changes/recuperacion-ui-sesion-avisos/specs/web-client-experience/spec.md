# Spec Delta

## Purpose

Define el comportamiento observable de la interfaz web para la reserva de turnos, la identidad visual, los avisos por rol y el ciclo de vida de la sesión en el navegador.

## ADDED Requirements

### Requirement: Grilla de reserva compacta

La pantalla de reserva SHALL mostrar las canchas y sus horarios en tarjetas compactas y legibles, sin una tarjeta separada que repita “Tu selección”. La selección de cupos y la confirmación de la solicitud SHALL seguir funcionando con los mismos datos.

#### Scenario: Usuario elige un horario

- **WHEN** un jugador hace clic en un horario disponible
- **THEN** el horario queda marcado como seleccionado, la solicitud usa ese turno y no aparece una tarjeta “Tu selección”

#### Scenario: Varios horarios visibles

- **WHEN** se abre la grilla con múltiples canchas y turnos
- **THEN** las tarjetas mantienen un tamaño reducido y el contenido no se desborda ni se superpone

### Requirement: Logo y marca de agua institucional

El logo SHALL ser un enlace a `/` en todas las pantallas que lo muestren. Las pantallas SHALL usar una marca de agua institucional en tonos azul/verde con opacidad baja, sin dejar fondos blancos planos.

#### Scenario: Clic en el logo desde una pantalla pública

- **WHEN** un visitante hace clic en el logo de una pantalla pública
- **THEN** la aplicación navega a `/`

#### Scenario: Clic en el logo con sesión iniciada

- **WHEN** un usuario autenticado hace clic en el logo
- **THEN** la aplicación navega a `/` sin cerrar la sesión

#### Scenario: Fondo de autenticación

- **WHEN** se visualiza login, registro o recuperación
- **THEN** el fondo muestra la marca de agua azul/verde con baja opacidad

### Requirement: Avisos por rol

La interfaz SHALL mostrar al jugador únicamente notificaciones de sus reservas confirmadas, mientras que las solicitudes pendientes SHALL mostrarse solo en el panel del administrador. El jugador NO SHALL ver solicitudes pendientes ajenas a su perfil.

#### Scenario: Jugador con reserva confirmada

- **WHEN** un jugador tiene una reserva en estado `confirmada`
- **THEN** su perfil y su barra de notificaciones muestran el aviso de reserva confirmada

#### Scenario: Solicitud pendiente

- **WHEN** existe una reserva en estado `pendiente`
- **THEN** el aviso aparece para el administrador y no aparece en el perfil del jugador como notificación de confirmación

#### Scenario: Reserva rechazada o cancelada

- **WHEN** una reserva pasa a `rechazada` o `cancelada`
- **THEN** el jugador no la cuenta como reserva confirmada en sus avisos

### Requirement: Sesión del jugador al abandonar la aplicación

La sesión del jugador SHALL finalizar en el cliente al cerrar la pestaña, al navegar hacia fuera de la aplicación o al usar la acción explícita de logout. Una recarga de la misma ruta NO SHALL cerrar la sesión. La sesión del administrador NO SHALL finalizar por estos eventos automáticos.

#### Scenario: Cierre de pestaña del jugador

- **WHEN** un jugador cierra la pestaña con `pagehide` o `beforeunload` y no es una recarga
- **THEN** se envía `POST /api/auth/logout` y se limpia el estado local de autenticación

#### Scenario: Recarga de la página

- **WHEN** un jugador recarga la misma ruta
- **THEN** la sesión permanece y no se envía logout

#### Scenario: Navegación fuera de la aplicación

- **WHEN** un jugador usa el botón de retroceso para salir de la SPA
- **THEN** se limpia la sesión local del jugador

#### Scenario: Administrador cierra la pestaña

- **WHEN** un administrador cierra la pestaña o navega fuera
- **THEN** no se envía logout automático y su sesión persiste

### Requirement: Interfaz de recuperación de contraseña

La pantalla de login SHALL informar la opción de restablecimiento cuando el servidor indique que se superaron dos contraseñas incorrectas o devuelva `429`. La pantalla de recuperación SHALL permitir solicitar el código y canjearlo junto con una nueva contraseña sin simular el envío.

#### Scenario: Tercer intento fallido

- **WHEN** el login responde con la indicación de restablecimiento
- **THEN** la pantalla muestra un mensaje claro y un enlace a la recuperación

#### Scenario: Solicitud de código

- **WHEN** el usuario envía su email en la pantalla de recuperación
- **THEN** la interfaz llama al endpoint real y muestra el mensaje genérico devuelto

#### Scenario: Canje de código

- **WHEN** el usuario envía email, código y nueva contraseña
- **THEN** la interfaz llama al endpoint real, muestra el resultado y ofrece volver al login
