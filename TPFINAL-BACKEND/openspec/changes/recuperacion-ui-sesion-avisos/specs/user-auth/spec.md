# Spec Delta

## ADDED Requirements

### Requirement: Aviso de restablecimiento tras tercer fallo

A partir del tercer intento con contraseña incorrecta para una misma cuenta e IP dentro de la ventana de intentos, el sistema SHALL incluir en la respuesta `401` un mensaje que informe la opción de restablecer la contraseña y los campos `debeRestablecer: true` y `codigoEnviado`. El sistema SHALL disparar el envío del código de recuperación como máximo una vez por ventana y SHALL mantener el mensaje genérico para emails inexistentes.

#### Scenario: Tercer password incorrecto

- **WHEN** una cuenta falla la contraseña tres veces desde la misma IP dentro de la ventana
- **THEN** la tercera respuesta `401` incluye `debeRestablecer: true`, un mensaje de restablecimiento y `codigoEnviado` según el resultado del envío

#### Scenario: Email no registrado

- **WHEN** un email inexistente acumula tres fallos desde una IP
- **THEN** la respuesta usa el mismo mensaje genérico y `codigoEnviado: false` sin revelar si la cuenta existe

#### Scenario: Un solo correo por ventana

- **WHEN** se producen cuatro o más fallos para la misma cuenta e IP sin que venza la ventana
- **THEN** el código se envía una sola vez y las respuestas posteriores siguen indicando la opción de restablecimiento

#### Scenario: Login correcto después del aviso

- **WHEN** la cuenta inicia sesión correctamente antes de que venza la ventana
- **THEN** se reinicia el contador y un nuevo ciclo de tres fallos puede enviar otro código
