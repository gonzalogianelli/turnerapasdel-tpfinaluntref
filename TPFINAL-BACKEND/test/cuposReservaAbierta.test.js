import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import {
  app,
  cleanDatabase,
  closeTestEnvironment,
  User,
  Cancha,
  Turno,
  Reserva,
  Partido,
} from '../test-support/setup.js';
import { CATEGORIAS } from '../src/models/User.js';
import { HORARIOS_TURNO } from '../src/models/Turno.js';

before(async () => {
  await cleanDatabase();
});

beforeEach(async () => {
  await cleanDatabase();
});

after(async () => {
  await closeTestEnvironment();
});

const PASSWORD = 'DemoTestPass!2026';
const FECHA = '2026-12-15';

const inicioPara = (hora) => {
  const [anio, mes, dia] = FECHA.split('-').map(Number);
  const [horas, minutos] = hora.split(':').map(Number);
  return new Date(anio, mes - 1, dia, horas, minutos, 0, 0);
};

const crearUsuario = (email, rol = 'jugador', categoria = 'cuarta') =>
  User.create({
    nombre: `Usuario ${rol} ${email.split('@')[0]}`,
    email,
    password: PASSWORD,
    categoria,
    posicionHabitual: 'drive',
    manoDominante: 'diestro',
    sexo: 'masculino',
    telefono: '123456789',
    rol,
  });

const cookieFor = async (email) => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
  return response.headers['set-cookie'][0].split(';')[0];
};

const crearEscenario = async ({
  categoria = 'cuarta',
  cuposOcupados = 2,
  hora = '10:00',
  conAdmin = true,
} = {}) => {
  const admin = conAdmin
    ? await crearUsuario('admin-cupos-demo@padel.test', 'administrador')
    : null;
  const titular = await crearUsuario('titular-cupos-demo@padel.test', 'jugador', categoria);
  const cancha = await Cancha.create({ nombre: `Cancha cupos ${hora}` });
  const inicio = inicioPara(hora);
  const turno = await Turno.create({
    canchaId: cancha.id,
    fechaHoraInicio: inicio,
    fechaHoraFin: new Date(inicio.getTime() + 90 * 60 * 1000),
    estado: 'disponible',
  });

  return {
    admin,
    titular,
    cancha,
    turno,
    cookieAdmin: admin ? await cookieFor(admin.email) : null,
    cookieTitular: await cookieFor(titular.email),
  };
};

const solicitarReserva = (turnoId, cookie, categoria, cuposOcupados) =>
  request(app)
    .post('/api/reservas')
    .set('Cookie', cookie)
    .send({ turnoId, cuposOcupados, categoria });

const publicarYBuscar = async (turnoId) => {
  const response = await request(app)
    .get('/api/turnos/disponibles')
    .query({ fecha: FECHA, limit: 100 })
    .expect(200);
  return response.body.data.find((turno) => turno.id === turnoId);
};

test('POST /api/reservas rechaza categoria invalida o ausente', async () => {
  const { turno, cookieTitular } = await crearEscenario();

  const invalida = await solicitarReserva(turno.id, cookieTitular, 'inexistente', 2).expect(400);
  assert.match(invalida.body.message, /categoria/);

  const ausente = await request(app)
    .post('/api/reservas')
    .set('Cookie', cookieTitular)
    .send({ turnoId: turno.id, cuposOcupados: 2 })
    .expect(400);
  assert.match(ausente.body.message, /categoria/);
  assert.equal(await Reserva.count(), 0);
  assert.equal(await Partido.count(), 0);
});

test('POST /api/reservas acepta las ocho categorias y persiste la categoria en el partido', async () => {
  for (const categoria of CATEGORIAS) {
    const { turno, cookieTitular } = await crearEscenario({ categoria });
    const response = await solicitarReserva(turno.id, cookieTitular, categoria, 1).expect(201);

    assert.equal(response.body.data.categoria, categoria);
    const partido = await Partido.findOne();
    assert.equal(partido.categoria, categoria);
    assert.equal(partido.estado, 'incompleto');
    assert.equal((await Turno.findByPk(turno.id)).estado, 'disponible');

    await cleanDatabase();
  }
});

test('una reserva con menos de cuatro jugadores publica cupos y rechaza otra solicitud general', async () => {
  const { turno, cookieTitular } = await crearEscenario();
  const primera = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 2).expect(201);

  assert.equal(primera.body.data.cuposOcupados, 2);
  assert.equal(primera.body.data.lugaresFaltantes, 2);
  assert.equal(primera.body.data.esCompleta, false);
  assert.equal((await Turno.findByPk(turno.id)).estado, 'disponible');
  assert.equal(await Partido.count(), 1);

  await solicitarReserva(turno.id, cookieTitular, 'cuarta', 1).expect(409);

  const publicado = await publicarYBuscar(turno.id);
  assert.ok(publicado);
  assert.equal(publicado.partidoId, (await Partido.findOne()).id);
  assert.equal(publicado.categoria, 'cuarta');
  assert.equal(publicado.cuposOcupados, 2);
  assert.equal(publicado.lugaresFaltantes, 2);
  assert.equal(publicado.esCompleta, false);
});

test('los turnos reservados, cancelados, jugados y bloqueados no aparecen como libres', async () => {
  for (const estado of ['reservado', 'cancelado', 'jugado', 'bloqueado']) {
    const { turno } = await crearEscenario({ hora: HORARIOS_TURNO[0] });
    await turno.update({ estado });

    const publicado = await publicarYBuscar(turno.id);
    assert.equal(publicado, undefined, `el turno ${estado} no debe publicarse`);

    await cleanDatabase();
  }
});

test('una reserva con cuatro jugadores cierra el turno y crea un solo partido completo', async () => {
  const { turno, cookieTitular } = await crearEscenario();
  const response = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 4).expect(201);

  assert.equal(response.body.data.esCompleta, true);
  assert.equal(response.body.data.lugaresFaltantes, 0);
  assert.equal((await Turno.findByPk(turno.id)).estado, 'reservado');

  const partidos = await Partido.findAll();
  assert.equal(partidos.length, 1);
  assert.equal(partidos[0].estado, 'completo');
  assert.equal((await publicarYBuscar(turno.id)), undefined);
});

test('la inscripcion incrementa cupos, rechaza duplicados, titulares y categorias incompatibles', async () => {
  const { turno, cookieAdmin, cookieTitular } = await crearEscenario({ cuposOcupados: 2 });
  const reservaResponse = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 2).expect(201);
  const partidoId = (await Partido.findOne()).id;

  await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}/confirmar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  await request(app)
    .post(`/api/partidos/${partidoId}/inscripciones`)
    .set('Cookie', cookieTitular)
    .expect(409);

  const incompatible = await crearUsuario('incompatible-cupos-demo@padel.test', 'jugador', 'primera');
  await request(app)
    .post(`/api/partidos/${partidoId}/inscripciones`)
    .set('Cookie', await cookieFor(incompatible.email))
    .expect(409);

  const compatible = await crearUsuario('compatible-cupos-demo@padel.test', 'jugador', 'quinta');
  const cookieCompatible = await cookieFor(compatible.email);
  const inscripcion = await request(app)
    .post(`/api/partidos/${partidoId}/inscripciones`)
    .set('Cookie', cookieCompatible)
    .expect(201);

  assert.equal(inscripcion.body.data.lugaresOcupados, 3);
  assert.equal(inscripcion.body.data.lugaresFaltantes, 1);
  assert.equal((await Reserva.findByPk(reservaResponse.body.data.id)).cuposOcupados, 3);
  assert.equal((await Turno.findByPk(turno.id)).estado, 'disponible');

  await request(app)
    .post(`/api/partidos/${partidoId}/inscripciones`)
    .set('Cookie', cookieCompatible)
    .expect(409);
});

test('la inscripcion que ocupa el cuarto lugar cierra el partido y el turno de forma atomica', async () => {
  const { turno, cookieAdmin, cookieTitular } = await crearEscenario({ cuposOcupados: 3 });
  const reservaResponse = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 3).expect(201);
  const partidoId = (await Partido.findOne()).id;

  await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}/confirmar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  const jugador = await crearUsuario('cerrador-cupos-demo@padel.test', 'jugador', 'quinta');
  const response = await request(app)
    .post(`/api/partidos/${partidoId}/inscripciones`)
    .set('Cookie', await cookieFor(jugador.email))
    .expect(201);

  assert.equal(response.body.data.estado, 'completo');
  assert.equal(response.body.data.lugaresOcupados, 4);
  assert.equal((await Reserva.findByPk(reservaResponse.body.data.id)).cuposOcupados, 4);
  assert.equal((await Turno.findByPk(turno.id)).estado, 'reservado');
  assert.equal((await publicarYBuscar(turno.id)), undefined);
});

test('dos inscripciones simultaneas al ultimo lugar solo aceptan una', async () => {
  const { turno, cookieAdmin, cookieTitular } = await crearEscenario({ cuposOcupados: 3 });
  const reservaResponse = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 3).expect(201);
  const partidoId = (await Partido.findOne()).id;
  await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}/confirmar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  const primero = await crearUsuario('concurrente-uno-cupos-demo@padel.test', 'jugador', 'quinta');
  const segundo = await crearUsuario('concurrente-dos-cupos-demo@padel.test', 'jugador', 'quinta');
  const respuestas = await Promise.all([
    request(app)
      .post(`/api/partidos/${partidoId}/inscripciones`)
      .set('Cookie', await cookieFor(primero.email)),
    request(app)
      .post(`/api/partidos/${partidoId}/inscripciones`)
      .set('Cookie', await cookieFor(segundo.email)),
  ]);

  assert.deepEqual(respuestas.map((respuesta) => respuesta.status).sort(), [201, 409]);
  assert.equal((await Reserva.findByPk(reservaResponse.body.data.id)).cuposOcupados, 4);
  assert.equal((await Partido.findByPk(partidoId)).estado, 'completo');
  assert.equal((await Turno.findByPk(turno.id)).estado, 'reservado');
});

test('la baja decrementa cupos pero no republica un turno cerrado', async () => {
  const { turno, cookieAdmin, cookieTitular } = await crearEscenario({ cuposOcupados: 3 });
  const reservaResponse = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 3).expect(201);
  const partidoId = (await Partido.findOne()).id;
  await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}/confirmar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  const jugador = await crearUsuario('baja-cupos-demo@padel.test', 'jugador', 'quinta');
  await request(app)
    .post(`/api/partidos/${partidoId}/inscripciones`)
    .set('Cookie', await cookieFor(jugador.email))
    .expect(201);

  const baja = await request(app)
    .delete(`/api/partidos/${partidoId}/inscripciones/${jugador.id}`)
    .set('Cookie', await cookieFor(jugador.email))
    .expect(200);

  assert.equal(baja.body.data.lugaresOcupados, 3);
  assert.equal((await Reserva.findByPk(reservaResponse.body.data.id)).cuposOcupados, 3);
  assert.equal((await Partido.findByPk(partidoId)).estado, 'incompleto');
  assert.equal((await Turno.findByPk(turno.id)).estado, 'reservado');
  assert.equal((await publicarYBuscar(turno.id)), undefined);
});

test('el administrador ajusta cupos y el estado del turno segun corresponda', async () => {
  const { turno, cookieAdmin, cookieTitular } = await crearEscenario({ cuposOcupados: 2 });
  const reservaResponse = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 2).expect(201);
  const partidoId = (await Partido.findOne()).id;
  await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}/confirmar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  const cerrada = await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}`)
    .set('Cookie', cookieAdmin)
    .send({ cuposOcupados: 4 })
    .expect(200);
  assert.equal(cerrada.body.data.esCompleta, true);
  assert.equal((await Turno.findByPk(turno.id)).estado, 'reservado');
  assert.equal((await Partido.findByPk(partidoId)).estado, 'completo');

  const abierta = await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}`)
    .set('Cookie', cookieAdmin)
    .send({ cuposOcupados: 2 })
    .expect(200);
  assert.equal(abierta.body.data.esCompleta, false);
  assert.equal((await Turno.findByPk(turno.id)).estado, 'disponible');
  assert.equal((await Partido.findByPk(partidoId)).estado, 'incompleto');
});

test('rechazar cancela el partido y la cancelacion del administrador no republica', async () => {
  const escenarioRechazo = await crearEscenario({ cuposOcupados: 2, hora: '10:00' });
  const rechazada = await solicitarReserva(
    escenarioRechazo.turno.id,
    escenarioRechazo.cookieTitular,
    'cuarta',
    2,
  ).expect(201);
  const partidoRechazo = await Partido.findOne();

  await request(app)
    .patch(`/api/reservas/${rechazada.body.data.id}/rechazar`)
    .set('Cookie', escenarioRechazo.cookieAdmin)
    .expect(200);

  assert.equal((await Partido.findByPk(partidoRechazo.id)).estado, 'cancelado');
  assert.equal((await Turno.findByPk(escenarioRechazo.turno.id)).estado, 'disponible');
  const sinCupos = await publicarYBuscar(escenarioRechazo.turno.id);
  assert.equal(sinCupos.partidoId, undefined);

  await cleanDatabase();

  const escenarioCancelacion = await crearEscenario({ cuposOcupados: 2, hora: '10:00' });
  const cancelada = await solicitarReserva(
    escenarioCancelacion.turno.id,
    escenarioCancelacion.cookieTitular,
    'cuarta',
    2,
  ).expect(201);
  await request(app)
    .patch(`/api/reservas/${cancelada.body.data.id}/confirmar`)
    .set('Cookie', escenarioCancelacion.cookieAdmin)
    .expect(200);
  await request(app)
    .patch(`/api/reservas/${cancelada.body.data.id}/cancelar`)
    .set('Cookie', escenarioCancelacion.cookieAdmin)
    .expect(200);

  assert.equal((await Turno.findByPk(escenarioCancelacion.turno.id)).estado, 'cancelado');
  assert.equal((await publicarYBuscar(escenarioCancelacion.turno.id)), undefined);
});

test('la cancelacion por quorum acepta turnos disponibles con cupos abiertos', async () => {
  const { turno, cookieAdmin, cookieTitular } = await crearEscenario({ cuposOcupados: 2 });
  const reservaResponse = await solicitarReserva(turno.id, cookieTitular, 'cuarta', 2).expect(201);
  const partidoId = (await Partido.findOne()).id;
  await request(app)
    .patch(`/api/reservas/${reservaResponse.body.data.id}/confirmar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  await request(app)
    .patch(`/api/partidos/${partidoId}/cancelar`)
    .set('Cookie', cookieAdmin)
    .expect(200);

  assert.equal((await Turno.findByPk(turno.id)).estado, 'cancelado');
  assert.equal((await Reserva.findByPk(reservaResponse.body.data.id)).estado, 'cancelada');
  assert.equal((await publicarYBuscar(turno.id)), undefined);
});
