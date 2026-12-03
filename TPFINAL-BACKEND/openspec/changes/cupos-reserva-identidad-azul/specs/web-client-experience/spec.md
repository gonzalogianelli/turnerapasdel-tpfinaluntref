# Spec Delta

## Purpose

Define la experiencia web del complejo: grilla horaria compacta, cupos abiertos visibles, alta de reservas con jugadores y categoría, navegación sin vista separada de Partidos e identidad visual azul/verde con logo presente desde el primer render.

## ADDED Requirements

### Requirement: Grilla horaria compacta y responsive
El cliente SHALL mostrar las celdas de horario con un ancho compacto en todas las pantallas donde aparezcan turnos, conservando legibilidad, selección y scroll horizontal en pantallas angostas.

#### Scenario: Casilleros en la vista de reserva
- **WHEN** se abre la grilla de reserva en cualquier ancho de ventana
- **THEN** los casilleros son más angostos que el ancho de una columna completa, mantienen etiqueta legible y permiten desplazamiento horizontal sin romper la selección

#### Scenario: Otras superficies con horarios
- **WHEN** se muestra un horario en perfil, panel administrativo o avisos
- **THEN** usa la misma escala compacta de casilleros y etiquetas que la grilla principal

### Requirement: Confirmación con cantidad de jugadores y categoría
El cliente SHALL permitir indicar entre 1 y 4 jugadores al confirmar una reserva y SHALL solicitar la categoría del partido cuando la cantidad sea menor a 4.

#### Scenario: Reserva con cuatro jugadores
- **WHEN** el jugador confirma una reserva con `4` jugadores
- **THEN** el cliente envía `cuposOcupados: 4` y la categoría seleccionada o la del jugador, y el horario deja de ofrecerse como libre

#### Scenario: Reserva con cupos abiertos
- **WHEN** el jugador confirma una reserva con `1`, `2` o `3` jugadores
- **THEN** el cliente exige una categoría válida y envía `cuposOcupados` junto con `categoria`

#### Scenario: Cantidad fuera de rango
- **WHEN** el formulario intenta enviar una cantidad fuera de 1 a 4 o sin categoría cuando hace falta
- **THEN** el cliente muestra un error de validación y no envía la petición

### Requirement: Cupos abiertos visibles en la grilla pública
El cliente SHALL mostrar dentro de cada horario disponible con partido abierto la categoría y cuántos jugadores faltan para completar cuatro, y SHALL permitir sumarse al mismo turno.

#### Scenario: Horario con lugares faltantes
- **WHEN** un visitante consulta la grilla y un turno tiene `lugaresFaltantes` mayor que cero
- **THEN** la celda muestra la categoría y la cantidad de jugadores faltantes sin revelar estados ocupados

#### Scenario: Sumarse al horario
- **WHEN** un jugador autenticado con categoría compatible elige un horario con cupos abiertos
- **THEN** el cliente envía la inscripción al partido asociado y actualiza la grilla al responderse la operación

#### Scenario: Visitante sin sesión
- **WHEN** un visitante intenta sumarse a un horario con cupos abiertos
- **THEN** el cliente lo lleva a iniciar sesión conservando el horario elegido

### Requirement: Navegación sin vista separada de Partidos
El cliente NO SHALL exponer una vista ni un ítem de menú independiente llamado `Partidos`; las acciones administrativas sobre partidos SHALL estar disponibles dentro de la vista de Reserva.

#### Scenario: Menú principal
- **WHEN** se abre la aplicación con cualquier rol
- **THEN** no aparece `Partidos` como ruta ni como enlace de navegación separado

#### Scenario: Gestión administrativa
- **WHEN** un administrador necesita crear, cerrar o cancelar un partido
- **THEN** realiza la acción desde los controles integrados en la vista de Reserva o desde la API

### Requirement: Identidad azul e logo inmediato
El cliente SHALL aplicar un azul intenso como color dominante en fondos, encabezados, superficies y acentos, combinado con los verdes del logo, y SHALL mostrar el logo original desde el primer renderizado.

#### Scenario: Primera carga
- **WHEN** se carga cualquier pantalla antes de resolver la sesión
- **THEN** el logo original ya está visible y la paleta Azul/verde está aplicada

#### Scenario: Todas las pantallas
- **WHEN** se navega a cualquier pantalla de la aplicación
- **THEN** encabezados, fondo, superficies y botones conservan la identidad azul intenso con acentos verdes
