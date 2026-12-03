# Spec Delta

## ADDED Requirements

### Requirement: Límite de intentos fallidos de login
El sistema SHALL limitar únicamente `POST /api/auth/login` por cuenta e IP: la clave combina la IP con el identificador normalizado (`email`, `usuario`, `username` o `dni`). Después de 3 respuestas `401` dentro de una ventana de 15 minutos, ese par cuenta/IP SHALL recibir `429` en el login hasta que venza la ventana. Un login correcto SHALL limpiar el contador de esa cuenta/IP. El límite NO SHALL aplicarse a otras cuentas, a otras IP ni a otras rutas.

#### Scenario: Tres fallos consecutivos
- **WHEN** una cuenta envía tres veces credenciales inválidas a `POST /api/auth/login` desde una IP dentro de la ventana
- **THEN** las tres respuestas son `401` con el mensaje genérico de credenciales inválidas

#### Scenario: Bloqueo temporal tras el tercer fallo
- **WHEN** la misma cuenta realiza un cuarto intento de login desde esa IP antes de que venza la ventana de 15 minutos
- **THEN** el sistema responde `429` con `{ "status": "error", "message": "..." }` sin emitir cookie, aunque las credenciales sean correctas

#### Scenario: Login correcto limpia el contador
- **WHEN** una cuenta con uno o dos fallos previos desde esa IP envía credenciales válidas y obtiene `200`
- **THEN** el contador de esa cuenta/IP queda en cero y necesita tres nuevos fallos para volver a ser bloqueada

#### Scenario: Expiración de la ventana
- **WHEN** transcurre la ventana de 15 minutos desde los fallos registrados para una cuenta/IP
- **THEN** esa cuenta puede volver a intentar login desde esa IP y un intento fallido responde `401` en lugar de `429`

#### Scenario: Aislamiento por cuenta, IP y endpoint
- **WHEN** otra cuenta intenta login desde la misma IP, la misma cuenta lo intenta desde otra IP, o cualquier cliente consulta otra ruta de la API
- **THEN** no se aplica el contador de intentos fallidos ni se devuelve `429` por este motivo
