const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  );

const formatFecha = (value) => {
  if (!value) return 'sin fecha';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' });
};

const buildEmail = (subject, rows) => ({
  subject,
  text: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
  html: `<div><h1>${escapeHtml(subject)}</h1><ul>${rows
    .map(([label, value]) => `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`)
    .join('')}</ul></div>`,
});

const templates = {
  USER_REGISTERED: ({ nombre }) =>
    buildEmail('Confirmacion de registro - 4to Set Padel', [
      ['Hola', nombre || 'jugador'],
      ['Mensaje', 'Tu registro en el complejo se realizo correctamente'],
      ['Estado', 'Ya podes iniciar sesion y consultar turnos disponibles'],
    ]),

  PASSWORD_RECOVERY_CODE: ({ nombre, codigo, minutos }) =>
    buildEmail('Codigo para restablecer tu contrasena - 4to Set Padel', [
      ['Hola', nombre || 'jugador'],
      ['Codigo', codigo || 'sin codigo'],
      ['Vigencia', `Vence en ${minutos ?? 10} minutos`],
      ['Instruccion', 'Ingresá el codigo en la pantalla de recuperación para elegir una contrasena nueva'],
      ['Nota', 'Si no solicitaste este codigo, ignorá este correo'],
    ]),

  RESERVA_SOLICITADA: ({
    nombre,
    cancha,
    fechaHora,
    categoria,
    cuposOcupados,
    lugaresFaltantes,
  }) =>
    buildEmail('Nueva solicitud de reserva - 4to Set Padel', [
      ['Jugador', nombre || 'sin nombre'],
      ['Cancha', cancha || 'sin cancha'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Categoria', categoria || 'sin categoria'],
      ['Lugares ocupados', cuposOcupados ?? 0],
      ['Lugares faltantes', lugaresFaltantes ?? 0],
      [
        'Estado',
        lugaresFaltantes > 0
          ? 'Solicitud pendiente con cupos abiertos publicados'
          : 'Solicitud pendiente con el turno cerrado',
      ],
    ]),

  RESERVA_CONFIRMADA: ({
    nombre,
    cancha,
    fechaHora,
    categoria,
    cuposOcupados,
    lugaresFaltantes,
    estadoTurno,
  }) =>
    buildEmail('Reserva confirmada - 4to Set Padel', [
      ['Jugador', nombre || 'sin nombre'],
      ['Cancha', cancha || 'sin cancha'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Categoria', categoria || 'sin categoria'],
      ['Lugares ocupados', cuposOcupados ?? 0],
      ['Lugares faltantes', lugaresFaltantes ?? 0],
      ['Estado de la reserva', 'confirmada'],
      ['Estado del turno', estadoTurno || 'reservado'],
      [
        'Nota',
        lugaresFaltantes > 0
          ? 'El turno sigue publicado con cupos abiertos'
          : 'El turno quedo cerrado con cuatro jugadores',
      ],
    ]),

  RESERVA_RECHAZADA: ({ nombre, cancha, fechaHora, categoria, estadoTurno }) =>
    buildEmail('Reserva rechazada - 4to Set Padel', [
      ['Jugador', nombre || 'sin nombre'],
      ['Cancha', cancha || 'sin cancha'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Categoria', categoria || 'sin categoria'],
      ['Estado de la reserva', 'rechazada'],
      ['Estado del turno', estadoTurno || 'disponible'],
    ]),

  RESERVA_CANCELADA: ({ nombre, cancha, fechaHora, categoria, estadoTurno, motivo }) => {
    const rows = [
      ['Jugador', nombre || 'sin nombre'],
      ['Cancha', cancha || 'sin cancha'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Categoria', categoria || 'sin categoria'],
      ['Estado de la reserva', 'cancelada'],
      ['Estado del turno', estadoTurno || 'cancelado'],
    ];

    if (motivo === 'liberada por el jugador') {
      rows.push(['Motivo', 'liberada por el jugador']);
      rows.push(['Nota', 'El turno volvio a estar disponible']);
    } else {
      rows.push(['Nota', 'El turno no se republico automaticamente']);
    }

    return buildEmail('Reserva cancelada - 4to Set Padel', rows);
  },

  PARTIDO_INSCRIPCION: ({
    nombre,
    categoria,
    fechaHora,
    lugaresOcupados,
    lugaresFaltantes,
  }) =>
    buildEmail('Inscripcion a partido - 4to Set Padel', [
      ['Jugador', nombre || 'sin nombre'],
      ['Categoria del partido', categoria || 'sin categoria'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Lugares ocupados', lugaresOcupados ?? 0],
      ['Lugares faltantes', lugaresFaltantes ?? 0],
    ]),

  PARTIDO_BAJA: ({ nombre, categoria, fechaHora }) =>
    buildEmail('Baja de partido - 4to Set Padel', [
      ['Jugador', nombre || 'sin nombre'],
      ['Categoria del partido', categoria || 'sin categoria'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Nota', 'El turno no se republico automaticamente'],
    ]),

  PARTIDO_CANCELADO_QUORUM: ({ categoria, fechaHora }) =>
    buildEmail('Partido cancelado por falta de quorum - 4to Set Padel', [
      ['Categoria del partido', categoria || 'sin categoria'],
      ['Fecha y hora', formatFecha(fechaHora)],
      ['Motivo', 'No se completaron los cuatro jugadores'],
      ['Nota', 'El turno quedo cancelado y no se republico automaticamente'],
    ]),
};

const renderEmail = (event, context = {}) => {
  const template = templates[event];
  if (!template) {
    throw new Error(`Plantilla de correo desconocida: ${event}`);
  }
  return template(context);
};

export { templates as emailTemplates, renderEmail };
