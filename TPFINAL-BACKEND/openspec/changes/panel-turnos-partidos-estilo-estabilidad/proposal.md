# Proposal

## Why

La pantalla principal muestra turnos vencidos y no explica los partidos incompletos; el administrador solo ve avisos de reservas sin poder aprobarlos ni rechazarlos; el modal de usuarios se corta en pantallas chicas; hay dos tipografías y falta el verde del logo; el seeder y el servidor pueden terminar de forma confusa cuando falla MySQL.

## What Changes

- Ocultar turnos pasados o ya seleccionados en la grilla de libres, quitar el botón “Reserva” del navbar de invitados y llevar registro/login/logout a la pantalla de turnos.
- Permitir aprobar o rechazar solicitudes desde los avisos del administrador, recargando turnos y avisos y conservando las notificaciones por mail del backend.
- Mostrar un contador en el ícono de notificaciones y un aviso de partidos incompletos en la pantalla principal; aclarar el alta de partidos indicando turno, fecha y jugadores faltantes.
- Corregir el scroll del modal de alta/edición de usuarios y unificar tipografía y paleta azul/verde del logo.
- Publicar el listado de partidos incompletos para visitantes y corregir el orden y cierre de conexiones del seeder y del servidor frente a errores de MySQL.

## Capabilities

### Modified Capabilities

- `web-client-experience`: grilla de turnos, navegación, avisos, aprobación de solicitudes, partidos y estilo visual.
- `database-connection`: arranque del servidor y ejecución del seeder con MySQL.

## Impact

Frontend React/Vite y backend Express/Sequelize. Sin cambios de esquema ni nuevos endpoints; `GET /api/partidos` pasa a ser público pero solo devuelve partidos incompletos para visitantes.
