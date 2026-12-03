# Design

## Context

El servicio de recuperación genera códigos de seis dígitos con `randomInt(1000000)` y `padStart(6, '0')`, guarda solo el hash SHA-256 en un `Map` en memoria y compara el valor recibido tal cual. El cliente envía cualquier texto no vacío. No hay base de datos, dependencias ni variables de entorno nuevas: se mantiene el límite de cinco intentos, la vigencia de diez minutos y el guardado con el hook `bcryptjs` del modelo `User`. Ver `proposal.md` para la motivación y los deltas para el contrato observable.

## Goals / Non-Goals

**Goals:**

- Aceptar el código copiado del correo aunque la persona omita un cero inicial.
- Rechazar formatos imposibles antes de gastar un intento de verificación.
- Mantener una sola regla de normalización observable en API y cliente web, con el mismo mensaje de error.

**Non-Goals:**

- Cambiar la generación, el hash, la vigencia, el un solo uso ni el contador de intentos por código incorrecto.
- Persistir códigos en MySQL ni compartirlos entre instancias del backend.
- Modificar `POST /api/auth/login`, el límite de fallos ni las cookies de sesión.
- Habilitar correos para las cuentas semilla `@padel.example` (el guard de dominios de ejemplo queda intacto).

## Decisions

1. **Normalizar dentro de `restablecerConCodigo`, no en el controlador.** El servicio es llamado por la ruta HTTP y por pruebas directas; poner la regla en el servicio evita dos caminos con comportamientos distintos. Alternativa descartada: normalizar en `auth.controller.js`, que dejaría a otros llamadores sin la corrección.
2. **Regla única de normalización.** Convertir el valor a texto, recortar espacios, aceptar solo `/^\d{1,6}$/` (cadena o número entero) y completar con `padStart(6, '0')`. Todo lo demás produce `AppError(400, 'El código debe tener 6 dígitos numéricos')`. Alternativa descartada: exigir exactamente seis caracteres y solo mejorar el mensaje, porque no resuelve el caso real del cero a la izquierda.
3. **Validar formato antes de incrementar `intentos`.** El contador sigue descontándose solo cuando el código normalizado no coincide con el vigente. Así, cinco errores de tipeo no inutilizan un código válido. Alternativa descartada: tratar el formato inválido como código incorrecto, que agrava el problema reportado.
4. **Repetir la regla en el cliente web con un helper local.** El frontend no importa código del backend; se normaliza en `ForgotPasswordPage.jsx` antes de `api.post` y se muestra el mismo mensaje sin llamar a la API. No se agrega `maxLength` al campo, para que el caso de siete dígitos pueda detectarse y explicarse.
5. **Documentar el contrato en OpenAPI.** `ResetPasswordRequest.codigo` pasa a aceptar cadena o entero con descripción del relleno de ceros, y la respuesta `400` explica el mensaje de formato.

## Risks / Trade-offs

- **Un código de seis dígitos escrito como cinco puede normalizarse a otro valor distinto del emitido** → se contabiliza como código incorrecto; el mensaje de formato y la pista “6 dígitos” reducen la confusión, y el conteo sigue siendo de cinco intentos reales.
- **Duplicación de la regla entre backend y frontend** → se cubre con pruebas de servicio, HTTP y build del cliente; si divergen, el backend sigue siendo la autoridad.
- **Códigos en memoria se pierden al reiniciar** → limitación ya aceptada en el diseño vigente; este cambio no la modifica.

## Migration Plan

Sin migración de datos ni de configuración. Se despliegan backend y frontend juntos; el rollback consiste en revertir ambos cambios. Los códigos emitidos antes del despliegue conservan su vigencia siempre que el proceso no se reinicie.

## Open Questions

Ninguna.
