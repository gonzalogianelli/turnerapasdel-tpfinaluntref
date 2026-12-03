import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app, cleanDatabase, closeTestEnvironment, User } from '../test-support/setup.js';

const emailA = 'rate-limit-login-a@example.com';
const emailB = 'rate-limit-login-b@example.com';
const password = 'RateLimitPass!2026';
const credencialesValidasA = { email: emailA, password };
const credencialesInvalidasA = { email: emailA, password: 'incorrecta' };
const credencialesValidasB = { email: emailB, password };
const credencialesInvalidasB = { email: emailB, password: 'incorrecta' };

const loginDesde = (ip, cuerpo) =>
  request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send(cuerpo);

const crearUsuario = (email, nombre) =>
  User.create({
    nombre,
    email,
    password,
    categoria: 'octava',
    posicionHabitual: 'drive',
    manoDominante: 'diestro',
    sexo: 'masculino',
    telefono: '123456789',
    rol: 'jugador',
  });

before(async () => {
  await cleanDatabase();
  await crearUsuario(emailA, 'Usuario A Rate Limit');
  await crearUsuario(emailB, 'Usuario B Rate Limit');
});

after(async () => {
  await closeTestEnvironment();
});

test('tres fallos consecutivos de una cuenta bloquean el cuarto intento con 429 y sin cookie', async () => {
  const ip = '203.0.113.10';

  for (let intento = 0; intento < 3; intento += 1) {
    const respuesta = await loginDesde(ip, credencialesInvalidasA).expect(401);
    assert.equal(respuesta.body.status, 'error');
    assert.equal(respuesta.headers['set-cookie'], undefined);

    if (intento === 2) {
      assert.equal(respuesta.body.debeRestablecer, true);
      assert.equal(typeof respuesta.body.codigoEnviado, 'boolean');
      assert.match(respuesta.body.message, /restablecer la contrasena/i);
    }
  }

  const bloqueo = await loginDesde(ip, credencialesValidasA).expect(429);
  assert.equal(bloqueo.body.status, 'error');
  assert.match(bloqueo.body.message, /demasiados intentos fallidos/i);
  assert.match(bloqueo.body.message, /esperá \d+ minuto/i);
  assert.match(bloqueo.body.message, /restablecer/i);
  assert.equal(bloqueo.body.debeRestablecer, true);
  assert.ok(bloqueo.body.retryAfterSeconds > 0);
  assert.ok(Number(bloqueo.headers['retry-after']) > 0);
  assert.equal(bloqueo.headers['set-cookie'], undefined);
});

test('el email se normaliza y comparte contador entre mayúsculas y minúsculas', async () => {
  const ip = '203.0.113.15';

  await loginDesde(ip, { email: emailA.toUpperCase(), password: 'incorrecta' }).expect(401);
  await loginDesde(ip, { email: `  ${emailA.toUpperCase()}  `, password: 'incorrecta' }).expect(401);
  await loginDesde(ip, credencialesInvalidasA).expect(401);

  await loginDesde(ip, credencialesValidasA).expect(429);
});

test('un login correcto reinicia el contador de esa cuenta y esa IP', async () => {
  const ip = '203.0.113.11';

  await loginDesde(ip, credencialesInvalidasA).expect(401);
  await loginDesde(ip, credencialesInvalidasA).expect(401);

  const ingreso = await loginDesde(ip, credencialesValidasA).expect(200);
  assert.equal(ingreso.body.data.rol, 'jugador');
  assert.ok(Array.isArray(ingreso.headers['set-cookie']));

  for (let intento = 0; intento < 3; intento += 1) {
    await loginDesde(ip, credencialesInvalidasA).expect(401);
  }
  await loginDesde(ip, credencialesInvalidasA).expect(429);
});

test('la ventana expira y vuelve a responderse 401 en lugar de 429', async () => {
  const ip = '203.0.113.12';

  for (let intento = 0; intento < 3; intento += 1) {
    await loginDesde(ip, credencialesInvalidasA).expect(401);
  }
  await loginDesde(ip, credencialesInvalidasA).expect(429);

  await new Promise((resolve) => setTimeout(resolve, 1400));

  const respuesta = await loginDesde(ip, credencialesInvalidasA).expect(401);
  assert.match(respuesta.body.message, /credenciales invalidas/i);
});

test('bloquear al usuario A no bloquea al usuario B desde la misma IP ni otras rutas', async () => {
  const ipCompartida = '203.0.113.13';
  const otraIp = '203.0.113.14';

  for (let intento = 0; intento < 3; intento += 1) {
    await loginDesde(ipCompartida, credencialesInvalidasA).expect(401);
  }
  await loginDesde(ipCompartida, credencialesValidasA).expect(429);

  await loginDesde(ipCompartida, credencialesInvalidasB).expect(401);
  const ingresoB = await loginDesde(ipCompartida, credencialesValidasB).expect(200);
  assert.equal(ingresoB.body.data.email, emailB);
  assert.ok(Array.isArray(ingresoB.headers['set-cookie']));

  await loginDesde(otraIp, credencialesInvalidasA).expect(401);

  for (let intento = 0; intento < 5; intento += 1) {
    await request(app).get('/api/health').set('X-Forwarded-For', ipCompartida).expect(200);
  }
});
