# Tasks

## 1. Backend: recuperación de contraseña

- [x] 1.1 Crear `src/services/passwordRecovery.service.js` con emisión, hash SHA-256, expiración de 10 minutos, 5 intentos, invalidación por nuevo código y canje con `bcryptjs`; verificar con tests unitarios de expiración, reutilización y contraseña corta.
- [x] 1.2 Agregar plantilla `PASSWORD_RECOVERY_CODE` en `src/templates/email/index.js` y usar `sendEmail` desde el servicio; verificar que el correo contenga el código y no contenga secretos mediante test con transporte inyectado.
- [x] 1.3 Exponer `POST /api/auth/recuperar` y `POST /api/auth/restablecer` en `src/routes/auth.routes.js` y `src/controllers/auth.controller.js`, con documentación Swagger; verificar respuestas `200`/`400` y ausencia de cookie con tests de integración.
- [x] 1.4 Propagar `details` de `AppError` en `src/middlewares/errorHandler.js`; verificar que `debeRestablecer` y `codigoEnviado` aparecen en el JSON con un test del manejador.

## 2. Backend: aviso en tercer fallo y destinatarios

- [x] 2.1 Disparar el correo de recuperación cuando `req.rateLimit.used >= 3` en la ruta de login fallido, una sola vez por ventana, sin cambiar `LOGIN_RATE_LIMIT_MAX`; verificar con test que la tercera respuesta `401` incluye el aviso y que el cuarto intento sigue dando `429`.
- [x] 2.2 Incluir al jugador titular como destinatario del correo de confirmación en `src/services/notification.service.js`; actualizar `test/adminNotifyEmail.test.js` y verificar que confirmación llega a jugador y administrador sin romper rechazo/cancelación.

## 3. Frontend: reserva, identidad visual y sesión

- [x] 3.1 Quitar la tarjeta “Tu selección” de `src/pages/ReservaPage.jsx` y compactar `.slot-grid__cell`, `.reserva-grilla` y `.court-schedule` en `src/styles/pages.css`; verificar con `npm run build` que la grilla conserva selección y confirmación.
- [x] 3.2 Convertir `BrandLogo` en enlace a `/` donde corresponda y aplicar marca de agua azul/verde de baja opacidad en `src/styles/layout.css`; verificar con `npm run build` que login, registro y recuperación muestran el fondo y que no hay enlaces anidados.
- [x] 3.3 Conectar `LoginPage.jsx` y `ForgotPasswordPage.jsx` a los endpoints reales, mostrando aviso/enlace de restablecimiento tras tercer fallo o `429`; verificar con `npm run build` que ya no existe el texto “no realiza peticiones”.
- [x] 3.4 Cambiar `NotificationContext.jsx` y `ProfilePage.jsx` para consultar reservas `confirmada` del jugador y dejar solicitudes pendientes en el panel administrativo; verificar con `npm run build` que el contador del jugador excluye pendientes.
- [x] 3.5 Agregar ciclo de sesión del jugador en `AuthContext.jsx` para `pagehide`/`beforeunload` excluyendo recargas y `popstate` saliendo de la SPA, sin afectar al administrador; verificar con `npm run build` y revisión de que la rama administrativa no llama a logout.

## 4. Verificación final

- [x] 4.1 Ejecutar `npm test` en `TPFINAL-BACKEND` y verificar que toda la suite, incluidos los nuevos tests de recuperación y notificaciones, termina en verde.
- [x] 4.2 Ejecutar `npm run build` en `4toset-padel-front` y verificar que compile sin errores ni warnings bloqueantes.
- [x] 4.3 Redactar el checklist de los 14 puntos de la consigna del TP marcando evidencia de implementación, tests y build, sin incluir commit ni push.

## Workflow follow-up

- No archivear el cambio hasta que la revisión/aprobación exigida por `AGENTS.md` esté completa.
