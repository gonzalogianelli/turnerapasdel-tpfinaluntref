# Spec Delta

## ADDED Requirements

### Requirement: Listado público de partidos incompletos
`GET /api/partidos` SHALL ser accesible sin sesión. Para visitantes y jugadores SHALL devolver solo partidos en estado `incompleto`; el administrador SHALL poder filtrar todos los estados.

#### Scenario: Visitante consulta partidos
- **WHEN** un visitante sin cookie consulta `GET /api/partidos?estado=completo`
- **THEN** la respuesta es `200` y no incluye partidos completos

### Requirement: Arranque y seeder resilientes
`npm run seed` SHALL conectar a MySQL antes de sincronizar modelos, ejecutar las cargas idempotentes y cerrar la conexión incluso si falla, devolviendo código de salida distinto de cero sin dejar el proceso colgado. `npm start` SHALL registrar el error de conexión y liberar los recursos antes de terminar.

#### Scenario: Seeder con MySQL disponible
- **WHEN** se ejecuta `npm run seed` con la configuración válida
- **THEN** termina con código cero y las cuentas y canchas quedan cargadas sin duplicados

#### Scenario: Seeder con MySQL caído
- **WHEN** se ejecuta `npm run seed` y MySQL no responde
- **THEN** se registra el error, se cierra la conexión y el proceso termina con código uno
