# Tasks

## 1. Pantalla principal y navegación

- [x] 1.1 Ocultar en `ReservaPage` los turnos pasados del día actual, los no disponibles y el turno seleccionado; descartar selecciones que dejen de estar libres.
- [x] 1.2 Quitar el botón “Reserva” de `GuestShell` y dejar registro, login y logout navegando a `/`.
- [x] 1.3 Verificar con `npm run build` que la grilla y la navegación compilan.

## 2. Avisos, decisiones y partidos

- [x] 2.1 Crear `NotificationContext`, mostrar el contador en el ícono de notificaciones y refrescarlo al crear, aprobar, rechazar o cancelar reservas.
- [x] 2.2 Agregar botones de aprobación y rechazo en los avisos administrativos y verificar que las rutas existentes devuelvan el estado y disparen las notificaciones.
- [x] 2.3 Hacer público `GET /api/partidos` solo para partidos incompletos de visitantes/jugadores, aclarar el alta de partidos con fecha/turno y jugadores faltantes, y mostrar el aviso en la pantalla principal.

## 3. Modal y estilo

- [x] 3.1 Corregir altura, margen superior y scroll del modal para que la cabecera de alta/edición de usuario no se corte.
- [x] 3.2 Unificar tipografía e integrar azul y verde del logo en tokens, fondos, botones e ilustración de cancha.

## 4. Estabilidad y verificación

- [x] 4.1 Corregir orden de conexión y cierre del seeder, y el manejo de errores de arranque del servidor; ejecutar `npm run seed` dos veces.
- [x] 4.2 Ejecutar `npm test` en el backend y `npm run build` en el frontend; verificar rate limit manual/automatizado y no hacer commit ni push.
