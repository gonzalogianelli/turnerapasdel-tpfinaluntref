# Design

## Decisions

1. La grilla de turnos filtra por `estado === 'disponible'`, por fecha actual y hora de inicio, y oculta el turno ya seleccionado; la selección persiste en `sessionStorage` y se descarta si el turno dejó de estar libre.
2. `GuestShell` conserva solo “Crear cuenta” e “Iniciar sesión”; `LoginPage`, `RegisterPage` y el logout de `AppShell` navegan a `/`.
3. `NotificationContext` consulta `/api/notificaciones` para administradores y `/api/reservas?estado=pendiente` para jugadores, expone la cantidad pendiente y se refresca después de crear, aprobar, rechazar o cancelar reservas.
4. Los avisos administrativos muestran botones “Aprobar” y “Rechazar” que llaman a los endpoints existentes de decisión; el backend ya dispara el correo correspondiente y el turno se actualiza en la misma transacción.
5. `GET /api/partidos` deja de exigir sesión: visitantes y jugadores reciben solo `incompleto`; el administrador conserva todos los estados. La portada muestra un aviso con los partidos abiertos y enlace a `/partidos`.
6. El modal usa `display: flex`, cabecera fija, cuerpo con scroll y altura basada en `100dvh`, con margen superior seguro.
7. Se unifica la tipografía en una sola pila de sistema y se agregan tokens verdes del logo para combinarlos con el azul existente en fondos, botones y cancha ilustrada.
8. El seeder conecta antes de sincronizar modelos y cierra la conexión en `finally`; el servidor registra el error de arranque, cierra recursos y termina con código explícito.

## Risks

- El contador de notificaciones se basa en Reservas `pendiente`, no en un buzón con estado leído/no leído; es suficiente para el TP y no agrega tablas.
- El store del limitador de login es en memoria; se documentó en el cambio específico de rate limit.
