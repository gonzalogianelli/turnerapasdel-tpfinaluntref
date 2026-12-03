# Proposal

## Why

El código de recuperación se genera con seis dígitos y `padStart(6, '0')`, pero el canje exige una coincidencia exacta: si el correo muestra `012345` y la persona ingresa `12345`, la API responde `El codigo de recuperacion es incorrecto` aunque haya copiado el código enviado. El frontend tampoco valida el formato antes de enviarlo, así que el error aparece recién después de consumir un intento.

## What Changes

- Normalizar `codigo` en `POST /api/auth/restablecer`: aceptar cadena o número, quitar espacios periféricos y completar con ceros a la izquierda hasta seis dígitos cuando vienen entre uno y cinco dígitos.
- Rechazar con `400` y un mensaje explícito (`El código debe tener 6 dígitos numéricos`) los valores no numéricos o con más de seis dígitos, sin consumir intentos de verificación.
- Aplicar la misma normalización en la pantalla `/recuperar` antes de enviar el código y mostrar el error antes de la llamada HTTP cuando el formato no sea válido.
- Mantener sin cambios la generación, vigencia de 10 minutos, límite de cinco intentos, un solo uso, el hash SHA-256 y el envío por correo.
- Agregar pruebas del caso con cero a la izquierda, entrada numérica, código de seis dígitos y formato inválido; actualizar la documentación OpenAPI del endpoint.

## Capabilities

### New Capabilities

- `password-recovery`: contrato de normalización y validación del código de seis dígitos al canjearlo por una contraseña nueva.
- `web-client-experience`: validación y normalización del campo código en la pantalla de recuperación.

### Modified Capabilities

- Ninguna. La generación, vigencia, reintento y unicidad del código no cambian, y `user-auth` no se modifica.

## Impact

- Backend: `src/services/passwordRecovery.service.js` y, si hace falta, un ayudante en `src/utils/userValidation.js`; el controlador y las rutas conservan su forma actual.
- Frontend: `src/pages/ForgotPasswordPage.jsx`.
- Pruebas: `test/passwordRecovery.test.js` y, si corresponde, pruebas de contrato OpenAPI.
- Documentación: JSDoc de `POST /api/auth/restablecer` en `src/routes/auth.routes.js` y esquema `ResetPasswordRequest` en `src/config/swagger.js`.
- Sin cambios en base de datos, variables de entorno, SMTP, límite de login ni cookies de sesión.
