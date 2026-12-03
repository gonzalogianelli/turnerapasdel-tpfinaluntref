# Spec Delta

## Purpose

Permite que un jugador o administrador recupere el acceso cuando olvidó su contraseña, mediante un código temporario enviado por correo y canjeable sin sesión activa.

## ADDED Requirements

### Requirement: Solicitud de código de restablecimiento

El sistema SHALL exponer `POST /api/auth/recuperar` con un `email`, generar un código de un solo uso y enviarlo por correo al usuario activo correspondiente. La respuesta SHALL ser genérica e idéntica tanto si el email existe como si no, sin revelar la existencia de la cuenta, y NO SHALL incluir el código ni el token.

#### Scenario: Email existente

- **WHEN** se solicita recuperación con el email de un usuario activo
- **THEN** el sistema responde `200` con un mensaje genérico, envía el código a ese email y no devuelve el código en la respuesta

#### Scenario: Email inexistente o bajado

- **WHEN** se solicita recuperación con un email inexistente o de un usuario dado de baja lógicamente
- **THEN** el sistema responde el mismo `200` genérico y no envía ningún correo

#### Scenario: Email inválido

- **WHEN** el cuerpo no incluye un email con formato válido
- **THEN** el sistema responde `400` con un error legible y no genera ningún código

### Requirement: Código temporario de un solo uso

El sistema SHALL almacenar el código de recuperación de forma no reversible, con vigencia máxima de 10 minutos, un máximo de 5 verificaciones fallidas y un solo uso por usuario. Emitir un nuevo código SHALL invalidar el anterior.

#### Scenario: Código vencido

- **WHEN** se intenta canjear un código después de 10 minutos
- **THEN** el sistema responde `400` indicando que el código venció y no cambia la contraseña

#### Scenario: Código ya usado

- **WHEN** se intenta reutilizar un código que ya permitió cambiar la contraseña
- **THEN** el sistema responde `400` y no aplica ningún cambio

#### Scenario: Nuevo código emitido

- **WHEN** se solicita un segundo código antes de que venza el primero
- **THEN** solo el segundo código puede canjearse y el primero queda inválido

#### Scenario: Demasiadas verificaciones fallidas

- **WHEN** se envían 5 códigos incorrectos para la misma cuenta dentro de la ventana
- **THEN** el código queda invalidado y la siguiente verificación responde `400`

### Requirement: Canje del código y nueva contraseña

El sistema SHALL exponer `POST /api/auth/restablecer` con `email`, `codigo` y `nuevaPassword`, validar que la contraseña tenga al menos 8 caracteres, reemplazar el hash existente con `bcryptjs`, invalidar el código y NO SHALL iniciar sesión ni devolver el hash.

#### Scenario: Restablecimiento exitoso

- **WHEN** se envían un email válido, un código vigente y una contraseña de al menos 8 caracteres
- **THEN** el sistema responde `200`, guarda el nuevo hash, inutiliza el código y no emite cookie

#### Scenario: Contraseña demasiado corta

- **WHEN** la nueva contraseña tiene menos de 8 caracteres
- **THEN** el sistema responde `400`, conserva la contraseña anterior y mantiene el código vigente

#### Scenario: Código incorrecto

- **WHEN** el código no coincide con el emitido para ese email
- **THEN** el sistema responde `400`, no modifica la contraseña y descuenta un intento de verificación

#### Scenario: Login posterior con la nueva contraseña

- **WHEN** el usuario intenta iniciar sesión después de restablecer
- **THEN** la contraseña nueva funciona y la anterior deja de ser válida

### Requirement: Contenido del correo de recuperación

El correo SHALL contener el código de recuperación y una indicación de caducidad, y NO SHALL incluir contraseñas, hashes, tokens JWT ni credenciales SMTP. El envío SHALL ser tolerante a fallos: si SMTP está deshabilitado o rechaza el mensaje, la operación de negocio continúa y el cliente recibe `codigoEnviado: false`.

#### Scenario: Correo entregado

- **WHEN** SMTP está configurado y acepta el mensaje
- **THEN** el destinatario recibe el código y la respuesta indica `codigoEnviado: true`

#### Scenario: SMTP deshabilitado

- **WHEN** faltan variables SMTP o el transporte falla
- **THEN** el código queda emitido, la respuesta indica `codigoEnviado: false` y la solicitud no falla

#### Scenario: Sin secretos en el correo

- **WHEN** se inspecciona el correo de recuperación
- **THEN** no contiene la contraseña anterior, su hash, tokens JWT ni credenciales SMTP
