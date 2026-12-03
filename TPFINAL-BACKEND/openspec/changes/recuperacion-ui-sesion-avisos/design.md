# Design

## Context

Ver `proposal.md` para la motivación. El backend ya usa `express-rate-limit` con `skipSuccessfulRequests`, JWT en cookie HTTPOnly, `bcryptjs` y un `mail.service.js` tolerante a SMTP ausente. El frontend ya tiene `AuthContext`, `NotificationContext` y shells con `BrandLogo`. No hay spec ni implementación de recuperación; `openspec/specs/email-notifications` hoy excluye al jugador del aviso de confirmación.

## Goals / Non-Goals

**Goals:**

- Disparar el correo de recuperación exactamente en el tercer fallo de contraseña sin cambiar el umbral existente de `429`.
- Guardar códigos de un solo uso sin persistir secretos en texto claro ni agregar tablas.
- Reutilizar el transporte de correo y el manejo de errores actuales.
- Ajustar la SPA sin cambiar contratos de API distintos de los nuevos endpoints de recuperación.

**Non-Goals:**

- No cambiar el límite de 3 fallos/`429` ni el nombre `LOGIN_RATE_LIMIT_MAX`.
- No agregar verificación obligatoria de email al registro.
- No almacenar códigos en MySQL ni crear modelos nuevos.
- No cerrar la sesión del administrador automáticamente.

## Decisions

- **Tercer fallo sin cambiar el limitador**: `loginLimiter` sigue con `limit = LOGIN_RATE_LIMIT_MAX` (3) y `skipSuccessfulRequests: true`. El middleware expone `req.rateLimit.used` antes de que corra el controller; el controller detecta `used >= 3` en la ruta de credenciales inválidas, dispara el correo una sola vez por clave y agrega los campos de aviso al error. Alternativa descartada: bajar el `limit` a 2, porque rompería los tests y la spec actual de bloqueo.
- **Detalles del error**: `AppError` acepta un objeto `details` y `errorHandler` lo propaga en el JSON. Alternativa descartada: responder directamente desde el controller, porque evade el logger y el formato centralizado.
- **Códigos en memoria**: un servicio de recuperación mantiene un `Map` por email normalizado con hash SHA-256 del código, `expiresAt`, `attempts` y `sent`. OAuth no aplica; no se crea tabla porque los códigos son efímeros y el proyecto ya usa almacenamiento en memoria para el limitador. Se acepta que un reinicio del proceso invalide los códigos pendientes.
- **Plantilla y envío**: nueva plantilla `PASSWORD_RECOVERY_CODE` en el registro existente; se usa `sendEmail` con inyección opcional de transporte para tests. Si SMTP está ausente o falla, el código queda emitido y la respuesta reporta `codigoEnviado: false` sin alterar la operación.
- **Avisos por rol**: el frontend del jugador consulta `GET /api/reservas?estado=confirmada&limit=100`; el panel administrativo conserva `/api/notificaciones`. El backend incluye al jugador en el correo de confirmación, eliminando la duplicación que la spec actual describía como admin-only.
- **Sesión del jugador**: `AuthContext` registra `pagehide`, `beforeunload` y `popstate`. `beforeunload` ignora recargas detectando `performance.getEntriesByType('navigation')[0]?.type === 'reload'`; `pagehide` ignora `event.persisted` (bfcache). Solo ejecuta logout si `user.rol === 'jugador'`.
- **UI**: sin librerías nuevas; se reducen paddings/fuentes de las celdas en `pages.css`, se elimina el bloque JSX de “Tu selección”, se envuelve `BrandLogo` en `Link` allí donde no haya ya un enlace, y se agrega una capa decorativa CSS con gradiente azul/verde de baja opacidad.

## Risks / Trade-offs

- [Los códigos se pierden al reiniciar el backend] → Aceptado para alcance académico; el correo indica vigencia corta y el usuario puede solicitar otro.
- [Envío fallido deja al usuario sin código] → La respuesta expone `codigoEnviado: false` y la UI lo comunica; no se simula entrega.
- [`req.rateLimit.used` depende de express-rate-limit] → Se verifica en tests con el mismo middleware real; si cambia de versión, el test de tercer fallo lo detecta.
- [Cambio de destinatario de confirmación] → Se actualizan el delta de spec y los tests que hoy esperan admin-only.
- [Lifecycle del jugador puede cerrar sesión en navegación interna] → Se usa `popstate` solo cuando la ruta resultante sale del prefijo de la SPA; las recargas quedan excluidas explícitamente.

## Migration Plan

- No hay migración de base de datos: los códigos viven en memoria y no se agregan columnas.
- Implementar backend, actualizar tests de login/notificaciones y agregar tests de recuperación.
- Implementar frontend y ejecutar `npm test` en `TPFINAL-BACKEND` y `npm run build` en `4toset-padel-front`.
- Rollback: revertir los archivos listados en `tasks.md`; no hay datos persistentes nuevos que limpiar.
