# Tasks

## 1. Normalización en el backend

- [ ] 1.1 Agregar en `src/services/passwordRecovery.service.js` un helper que recorte espacios, acepte cadena o número, rellene con ceros hasta seis dígitos para valores de uno a cinco dígitos y lance `AppError(400, 'El código debe tener 6 dígitos numéricos')` para el resto; verificar que `npm test` conserva en verde las pruebas actuales de recuperación.
- [ ] 1.2 Aplicar el helper en `restablecerConCodigo` antes de la comparación, sin incrementar `intentos` en rechazos por formato; verificar con una prueba unitaria que `012345` enviado como `12345` o como número `12345` canjea correctamente y que un formato inválido no consume intentos.

## 2. Pruebas y contrato OpenAPI del backend

- [ ] 2.1 Ampliar `test/passwordRecovery.test.js` con los escenarios de código con cero inicial, entrada numérica, seis dígitos con ceros, espacios periféricos, caracteres no numéricos, más de seis dígitos, valor vacío/`null`/ausente y cinco formatos inválidos seguidos de un código válido; verificar `npm test` en verde.
- [ ] 2.2 Actualizar el JSDoc de `POST /api/auth/restablecer` en `src/routes/auth.routes.js` y el esquema `ResetPasswordRequest` en `src/config/swagger.js` para documentar cadena o entero, el relleno de ceros y el `400` de formato; verificar que `npm test` mantiene pasando `test/openapi.test.js`.

## 3. Cliente web

- [ ] 3.1 Normalizar `codigo` en `src/pages/ForgotPasswordPage.jsx` antes de `api.post('/api/auth/restablecer', ...)`, validar localmente con el mismo mensaje y evitar la llamada HTTP cuando el formato sea inválido; verificar que los cinco dígitos se envían como seis y que `12ab56` o siete dígitos muestran el error sin petición.
- [ ] 3.2 Ejecutar `npm run build` en `4toset-padel-front` y verificar que compile sin errores y que el bundle incluye la ruta `/recuperar` con el mensaje de formato.

## 4. Verificación integral

- [ ] 4.1 Ejecutar `npm test` en `TPFINAL-BACKEND` y confirmar que no hay regresiones en autenticación, recuperación, límite de login ni contrato OpenAPI.
- [ ] 4.2 Verificar con una petición Supertest sobre la app real que un código con cero inicial se canjea con `200`, que un formato inválido responde `400` con el mensaje exacto sin descontar intentos, y que ninguna respuesta expone el código ni secretos.
