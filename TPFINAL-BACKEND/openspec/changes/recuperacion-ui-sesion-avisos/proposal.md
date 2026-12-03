# Proposal

## Why

La UI actual muestra una tarjeta “Tu selección” que ocupa espacio innecesario, los horarios son demasiado grandes y la paleta requiere ajustes visuales; además, el jugador no recibe avisos claros de reservas confirmadas, el cierre de sesión no distingue jugador de administrador y no existe recuperación de contraseña aunque el enunciado la pide de forma verificable.

## What Changes

- Quitar la tarjeta “Tu selección” de la pantalla de reserva sin alterar la selección de cupos ni el flujo de confirmación.
- Reducir el tamaño de las tarjetas de horarios y canchas para que la grilla sea legible y no desborde.
- Hacer clicable el logo para volver a `/` en todas las pantallas y aplicar una marca de agua institucional azul/verde con opacidad baja.
- Implementar flujo real de recuperación: código enviado por correo al tercer fallo de contraseña y pantalla para canjear código + nueva contraseña.
- Mostrar al jugador solo reservas confirmadas como notificación en perfil/topbar; dejar las solicitudes pendientes exclusivamente en el panel del administrador.
- Cerrar la sesión del jugador al cerrar pestaña/navegar fuera (excluyendo recarga) y mantener la sesión del administrador intacta.
- **BREAKING**: el rol administrador ya no recibe el correo de “reserva confirmada” por duplicar el aviso del jugador; el jugador pasa a recibirlo.

## Capabilities

### New Capabilities

- `password-recovery`: emisión, envío por correo, expiración y canje de un código de un solo uso para restablecer la contraseña.
- `web-client-experience`: comportamiento de la SPA (grilla de reserva, logo/marca de agua, notificaciones por rol, ciclo de sesión y pantallas de login/recuperación).

### Modified Capabilities

- `user-auth`: a partir del tercer password incorrecto se informa la opción de restablecimiento y se dispara el envío del código, manteniendo el bloqueo por cuenta/IP y la cookie HTTPOnly.
- `email-notifications`: el aviso de reserva confirmada se dirige al jugador titular (además del administrativo) y el correo de recuperación se agrega como plantilla tolerante a fallos SMTP.

## Impact

- Backend: `src/routes/auth.routes.js`, `src/controllers/auth.controller.js`, `src/services/auth.service.js`, `src/middlewares/loginRateLimit.js`, `src/middlewares/errorHandler.js`, `src/services/mail.service.js`, `src/templates/email/index.js`, `src/services/notification.service.js`, tests de login/notificaciones y nuevos tests de recuperación.
- Frontend: `src/pages/ReservaPage.jsx`, `src/pages/LoginPage.jsx`, `src/pages/ForgotPasswordPage.jsx`, `src/pages/ProfilePage.jsx`, `src/components/BrandLogo.jsx`, `src/components/AppShell.jsx`, `src/components/GuestShell.jsx`, `src/context/AuthContext.jsx`, `src/context/NotificationContext.jsx`, `src/styles/pages.css`, `src/styles/layout.css`.
- Dependencias sin cambios: `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `react-router-dom`, `lucide-react`.
- Verificación: `npm test` en `TPFINAL-BACKEND` y `npm run build` en `4toset-padel-front`.
