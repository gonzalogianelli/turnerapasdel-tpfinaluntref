# Tasks

## 1. Persistencia y validación de categoría

- [x] 1.1 Agregar `categoria` al modelo `Reserva` con verificación idempotente de columna en `src/models/index.js`; verificar que `npm test` inicializa la DB de test sin error y que una reserva histórica sin categoría sigue consultable.
- [x] 1.2 Extender `src/utils/reservaValidation.js` para exigir `categoria` válida junto con `cuposOcupados` 1–4; verificar con un test de validación que responde `400` para categoría inválida y `201` para cada categoría válida.

## 2. Reserva con partido automático y cierre a cuatro

- [x] 2.1 Modificar `crearReserva` para crear el `Partido` asociado en la misma transacción, con la categoría elegida y estado `completo` cuando `cuposOcupados === 4`; verificar con test que el turno pasa a `reservado` y que no se crea un segundo partido.
- [x] 2.2 Modificar la creación con menos de cuatro jugadores para conservar el turno `disponible`, rechazar nuevas reservas generales sobre esa reserva vigente y publicar lugares faltantes; verificar con tests de `201`, `409` y concurrencia con `LOCK.UPDATE`.
- [x] 2.3 Documentar en Swagger el cuerpo `categoria` de `POST /api/reservas` y la respuesta con cupos; verificar que `openapi.test.js` y `/api-docs.json` reflejan el nuevo esquema.

## 3. Listado público de cupos abiertos

- [x] 3.1 Enriquecer `GET /api/turnos/disponibles` y el listado de jugadores de `GET /api/turnos` con `partidoId`, `categoria`, `cuposOcupados`, `lugaresFaltantes` y `esCompleta` solo para reservas vigentes incompletas; verificar que los turnos `reservado`, `cancelado`, `jugado` y `bloqueado` siguen fuera del listado.
- [x] 3.2 Actualizar los JSDoc de Swagger de los endpoints de turnos con los metadatos de cupos; verificar con un test de contrato que el esquema público incluye los nuevos campos y que un visitante recibe `200`.

## 4. Inscripción pública al mismo horario

- [x] 4.1 Ajustar `inscribirJugador` para aceptar turno `disponible` con cupos abiertos y reserva `confirmada`, incrementar `cuposOcupados` en la misma transacción y rechazar al titular o a inscriptos previos; verificar con tests de inscripción válida, duplicado y categoría incompatible.
- [x] 4.2 Hacer que la cuarta inscripción cierre atómicamente el partido y pase el turno a `reservado`; verificar con test de dos inscripciones simultáneas que una responde `201`, la otra `409` y el turno queda cerrado sin sobrepasar cuatro.
- [x] 4.3 Ajustar baja y cancelación por quórum para decrementar el agregado y cancelar turnos que estuvieran `disponibles`; verificar con tests que la baja no republica un turno cerrado y que la cancelación por quórum no reaparece en disponibles.
- [x] 4.4 Actualizar Swagger de inscripciones y cancelación, y las plantillas de correo para distinguir cupos abiertos de reserva cerrada; verificar que `adminNotifyEmail.test.js` y `openapi.test.js` pasan sin exponer secretos ni cookies en logs.

## 5. Decisiones administrativas y regresión backend

- [x] 5.1 Ajustar confirmar/rechazar/cancelar reserva para los nuevos estados: confirmar mantiene cupos publicados si faltan jugadores, rechazar cancela el partido, cancelar no republica; verificar con tests actualizados de los tres endpoints y con el test de rechazo concurrente.
- [x] 5.2 Actualizar los tests existentes que esperaban `reservado` tras una solicitud de 1–3 jugadores y el README con la nueva regla de cupos; verificar que `npm test` termina en verde con la suite completa.

## 6. Casilleros compactos en todas las pantallas

- [x] 6.1 Reducir `minmax`, padding, altura y tipografía de `.slot-grid__cell` y contenedores relacionados en `src/styles/pages.css`, reutilizando la escala en perfil y avisos; verificar con `npm run build` que la grilla mantiene selección y scroll horizontal.
- [x] 6.2 Revisar `.court-schedule`, `.reserva-grilla` y media queries para que en móvil no se corten etiquetas ni casilleros; verificar con `npm run build` y revisión de estilos que no queden reglas de ancho fijo que desborden.

## 7. Flujo de reserva y cupos en el cliente

- [x] 7.1 Agregar en el modal de confirmación el selector de 1–4 jugadores y de categoría (obligatoria cuando falte al menos un jugador) y enviar `cuposOcupados` y `categoria` a `POST /api/reservas`; verificar con `npm run build` que el formulario valida rango y categoría antes de enviar.
- [x] 7.2 Mostrar dentro de cada celda pública la categoría y `lugaresFaltantes`, y habilitar "Sumarme" para jugadores autenticados con sesión, conservando la selección para visitantes; verificar con `npm run build` que se llama `POST /api/partidos/:id/inscripciones` y que la grilla se refresca tras la respuesta.

## 8. Navegación, identidad visual y logo

- [x] 8.1 Quitar `Partidos` de `baseNav`, `ROUTE_TITLES`, `App.jsx` y accesos rápidos de `DashboardPage`/`ProfilePage`, dejando las acciones administrativas dentro de Reserva; verificar con `npm run build` que no queda la ruta ni enlaces rotos hacia `/partidos`.
- [x] 8.2 Intensificar el azul en `tokens.css`, `base.css`, `layout.css`, `components.css`, `forms.css` y `pages.css`, combinándolo con `--logo-lime`/`--logo-green` en headers, body, superficies y acentos; verificar con `npm run build` y revisión visual de tokens que no queden superficies claras sin el nuevo azul.
- [x] 8.3 Copiar el logo original a `public/images/` y referenciarlo en `index.html` como marcado estático y preload; verificar con `npm run build` que el logo aparece antes de resolver la sesión y que `BrandLogo` sigue usándolo en todas las pantallas.

## 9. Verificación final y consigna

- [x] 9.1 Actualizar `README.md` con el flujo de cupos, la categoría, la persistencia del agregado y la regla de cierre automático; verificar que las secciones de API y reglas de negocio coinciden con los deltas aprobados.
- [x] 9.2 Revisar y responder el checklist actualizado de los 14 puntos de la consigna con evidencia `file:line`, incluyendo ESM, bcryptjs, cookie HTTPOnly, `.env`, middlewares de rol, 404, error handler global, `req.params`, `req.query`, Helmet, limitador de login y Pino.
- [x] 9.3 Ejecutar `npm test` en `TPFINAL-BACKEND` y `npm run build` en `4toset-padel-front`; verificar que ambos terminan en verde, sin commit ni push.

## Workflow follow-up

- No archivar el cambio hasta que el usuario revise y apruebe la implementación y verifique el comportamiento en MySQL Workbench.
- Sincronizar los deltas a `openspec/specs/` y archivar el cambio recién después de esa aprobación.
- No hacer commit ni push sin una instrucción explícita del usuario.
