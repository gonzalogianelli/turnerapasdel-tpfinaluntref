# Spec Delta

## Purpose

Define la conducta de la pantalla de recuperación al validar y enviar el código de seis dígitos, para que un valor con ceros a la izquierda no se rechace por un error de formato.

## ADDED Requirements

### Requirement: Normalización del código en la pantalla de recuperación

El cliente web SHALL normalizar el campo `codigo` antes de enviarlo a `POST /api/auth/restablecer`: recortar espacios periféricos y completar con ceros a la izquierda hasta seis dígitos cuando ingresa entre uno y cinco dígitos. El cliente SHALL mostrar `El código debe tener 6 dígitos numéricos` y NO SHALL enviar la solicitud cuando el valor contenga caracteres no numéricos, esté vacío o supere seis dígitos.

#### Scenario: Ingreso de cinco dígitos para un código con cero inicial

- **WHEN** el correo indica `012345` y la persona escribe `12345` en el campo código
- **THEN** el cliente envía `"012345"` a `POST /api/auth/restablecer` y muestra el resultado del canje

#### Scenario: Ingreso con espacios periféricos

- **WHEN** la persona escribe `" 123456 "` y confirma
- **THEN** el cliente envía `"123456"` sin espacios

#### Scenario: Formato inválido detectado localmente

- **WHEN** la persona escribe `12ab56`, deja el campo vacío o escribe siete dígitos
- **THEN** el cliente muestra `El código debe tener 6 dígitos numéricos` y no realiza ninguna llamada HTTP de restablecimiento
