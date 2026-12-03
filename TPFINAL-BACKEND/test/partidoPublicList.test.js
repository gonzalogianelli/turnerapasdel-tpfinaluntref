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

const createUser = (email, rol) =>
  User.create({
    nombre: 'Usuario partidos publicos Demo',
    email,
    password: PASSWORD,
    categoria: 'sexta',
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

const createPartido = async (estado, sufijo) => {
  const cancha = await Cancha.create({ nombre: `Cancha partido publico ${sufijo}` });
  const inicio = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const turno = await Turno.create({
    canchaId: cancha.id,
    fechaHoraInicio: inicio,
    fechaHoraFin: new Date(inicio.getTime() + 90 * 60 * 1000),
    estado: 'reservado',
  });
  const jugador = await createUser(`jugador-${sufijo}-publico@example.com`, 'jugador');
  const reserva = await Reserva.create({
    turnoId: turno.id,
    usuarioId: jugador.id,
    estado: 'confirmada',
    cuposOcupados: 1,
  });
  return Partido.create({ reservaId: reserva.id, categoria: 'sexta', estado });
};

test('GET /api/partidos sin sesion devuelve solo partidos incompletos', async () => {
  const incompleto = await createPartido('incompleto', 'incompleto');
  const completo = await createPartido('completo', 'completo');

  const response = await request(app)
    .get('/api/partidos?estado=completo')
    .expect(200);

  const ids = response.body.data.map((partido) => partido.id);
  assert.deepEqual(ids, [incompleto.id]);
  assert.ok(!ids.includes(completo.id));
});

test('GET /api/partidos con administrador conserva todos los estados', async () => {
  const admin = await createUser('admin-partidos-publicos@example.com', 'administrador');
  const cookie = await cookieFor(admin.email);
  const incompleto = await createPartido('incompleto', 'admin-incompleto');
  const completo = await createPartido('completo', 'admin-completo');

  const response = await request(app)
    .get('/api/partidos')
    .set('Cookie', cookie)
    .expect(200);

  const ids = response.body.data.map((partido) => partido.id);
  assert.ok(ids.includes(incompleto.id));
  assert.ok(ids.includes(completo.id));
});
