# Spec Delta

## Purpose

Define el contrato observable del canje de códigos de recuperación, incluida la normalización del valor ingresado para aceptar ceros a la izquierda sin perder el código emitido.

## ADDED Requirements

### Requirement: Normalización del código al canjear

El sistema SHALL normalizar el `codigo` enviado a `POST /api/auth/restablecer` antes de compararlo con el código vigente: aceptar cadena o número, eliminar espacios periféricos y completar con ceros a la izquierda hasta seis dígitos cuando el valor tenga entre uno y cinco dígitos. La normalización SHALL preservar los códigos emitidos con ceros iniciales.

#### Scenario: Código con cero a la izquierda ingresado como cinco dígitos

- **WHEN** se emitió el código `012345` y se envía `codigo` como `"12345"` o como el número `12345`
- **THEN** el sistema lo interpreta como `012345`, canjea el código vigente y responde `200`

#### Scenario: Código completo con ceros iniciales

- **WHEN** se envía `codigo` como `"012345"` sin normalización previa del cliente
- **THEN** el sistema conserva los seis dígitos y realiza el canje

#### Scenario: Espacios periféricos

- **WHEN** se envía `codigo` como `"  123456  "`
- **THEN** el sistema elimina los espacios y realiza el canje con `123456`

### Requirement: Formato inválido de código en el canje

El sistema SHALL rechazar con `400` y el mensaje `El código debe tener 6 dígitos numéricos` todo valor de `codigo` que, después de recortar espacios, no contenga entre uno y seis dígitos. Este rechazo NO SHALL consumir intentos de verificación, NO SHALL modificar la contraseña y NO SHALL invalidar el código vigente.

#### Scenario: Valor no numérico

- **WHEN** se envía `codigo` como `"12ab56"`
- **THEN** el sistema responde `400` con `El código debe tener 6 dígitos numéricos` y conserva el código vigente

#### Scenario: Más de seis dígitos

- **WHEN** se envía `codigo` como `"1234567"`
- **THEN** el sistema responde `400` con el mensaje de formato y no modifica la contraseña

#### Scenario: Código vacío

- **WHEN** se envía `codigo` como `""`, `null` o sin el campo
- **THEN** el sistema responde `400` con el mensaje de formato sin consumir un intento

#### Scenario: Rechazos por formato no agotan los intentos

- **WHEN** se envían cinco códigos con formato inválido y después el código vigente correcto
- **THEN** el canje final responde `200` porque los rechazos por formato no descontaron intentos
