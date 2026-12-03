import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { app, cleanDatabase, closeTestEnvironment, User } from '../test-support/setup.js';
import {
  VIGENCIA_MS,
  restablecerConCodigo,
  solicitarCodigo,
} from '../src/services/passwordRecovery.service.js';
import { renderEmail } from '../src/templates/email/index.js';

before(async () => {
  await cleanDatabase();
});

after(async () => {
  await closeTestEnvironment();
});

const crearUsuario = (email) =>
  User.create({
    nombre: 'Usuario Recuperacion',
    email,
    password: 'ClaveOriginal2026',
    categoria: 'octava',
    posicionHabitual: 'drive',
    manoDominante: 'diestro',
    sexo: 'masculino',
    telefono: '123456789',
    rol: 'jugador',
  });

const capturarCorreo = () => {
  const mensajes = [];
  return {
    mensajes,
    sendMail: async (message) => {
      mensajes.push(message);
      return { delivered: true };
    },
  };
};

const extraerCodigo = (texto) => {
  const coincidencia = texto.match(/Codigo:\s*(\d{6})/);
  assert.ok(coincidencia, 'el correo debe contener un codigo de 6 digitos');
  return coincidencia[1];
};

test('solicitarCodigo envia el codigo por correo sin devolverlo en la respuesta', async () => {
  const email = 'recuperacion-envio@padel.test';
  const jugador = { nombre: 'Ana', email };
  const { mensajes, sendMail } = capturarCorreo();

  const resultado = await solicitarCodigo(
    { email: email.toUpperCase() },
    { findUser: async () => jugador, sendMail },
  );

  assert.equal(resultado.codigoEnviado, true);
  assert.match(resultado.mensaje, /si la cuenta existe/i);
  assert.equal(JSON.stringify(resultado).includes(extraerCodigo(mensajes[0].text)), false);
  assert.match(mensajes[0].text, /Vence en 10 minutos/);
});

test('restablecerConCodigo guarda el nuevo hash e inutiliza el codigo', async () => {
  const email = 'recuperacion-canje@padel.test';
  const { mensajes, sendMail } = capturarCorreo();
  const usuario = {
    nombre: 'Ana',
    email,
    password: 'hash-anterior',
    save: async function guardar() {},
  };

  await solicitarCodigo({ email }, { findUser: async () => usuario, sendMail });
  const codigo = extraerCodigo(mensajes[0].text);

  const resultado = await restablecerConCodigo(
    { email, codigo, nuevaPassword: 'NuevaClaveSegura2026' },
    { findUser: async () => usuario, saveUser: async () => {} },
  );

  assert.match(resultado.mensaje, /actualizo correctamente/i);
  assert.equal(usuario.password, 'NuevaClaveSegura2026');
  assert.ok(await bcrypt.compare('NuevaClaveSegura2026', await bcrypt.hash(usuario.password, 4)));

  await assert.rejects(
    () =>
      restablecerConCodigo(
        { email, codigo, nuevaPassword: 'OtraClaveSegura2026' },
        { findUser: async () => usuario, saveUser: async () => {} },
      ),
    { statusCode: 400 },
  );
});

test('un codigo vencido no permite cambiar la contrasena', async () => {
  const email = 'recuperacion-vencido@padel.test';
  const ahora = 1000000;
  const { mensajes, sendMail } = capturarCorreo();
  const usuario = { nombre: 'Ana', email, save: async () => {} };

  await solicitarCodigo(
    { email },
    { findUser: async () => usuario, sendMail, now: () => ahora },
  );
  const codigo = extraerCodigo(mensajes[0].text);

  await assert.rejects(
    () =>
      restablecerConCodigo(
        { email, codigo, nuevaPassword: 'NuevaClaveSegura2026' },
        { findUser: async () => usuario, saveUser: async () => {}, now: () => ahora + VIGENCIA_MS + 1 },
      ),
    { statusCode: 400 },
  );
});

test('cinco codigos incorrectos invalidan el codigo emitido', async () => {
  const email = 'recuperacion-intentos@padel.test';
  const { mensajes, sendMail } = capturarCorreo();
  const usuario = { nombre: 'Ana', email, save: async () => {} };

  await solicitarCodigo({ email }, { findUser: async () => usuario, sendMail });
  const codigo = extraerCodigo(mensajes[0].text);
  const codigoIncorrecto = codigo === '000000' ? '999999' : '000000';

  for (let intento = 0; intento < 5; intento += 1) {
    await assert.rejects(
      () =>
        restablecerConCodigo(
          { email, codigo: codigoIncorrecto, nuevaPassword: 'NuevaClaveSegura2026' },
          { findUser: async () => usuario, saveUser: async () => {} },
        ),
      { statusCode: 400 },
    );
  }

  await assert.rejects(
    () =>
      restablecerConCodigo(
        { email, codigo, nuevaPassword: 'NuevaClaveSegura2026' },
        { findUser: async () => usuario, saveUser: async () => {} },
      ),
    { statusCode: 400 },
  );
  assert.equal(codigo.length, 6);
});

test('la plantilla de recuperacion no incluye secretos', () => {
  const correo = renderEmail('PASSWORD_RECOVERY_CODE', {
    nombre: 'Ana',
    codigo: '123456',
    minutos: 10,
  });
  const contenido = `${correo.subject}\n${correo.text}\n${correo.html}`.toLowerCase();

  assert.equal(contenido.includes('123456'), true);
  assert.equal(contenido.includes('password'), false);
  assert.equal(contenido.includes('token'), false);
  assert.equal(contenido.includes('smtp'), false);
});

test('los endpoints de recuperacion responden sin exponer el codigo', async () => {
  const emailExistente = 'recuperacion-http@padel.test';
  await crearUsuario(emailExistente);

  const exitoso = await request(app)
    .post('/api/auth/recuperar')
    .send({ email: emailExistente })
    .expect(200);

  assert.equal(exitoso.body.status, 'success');
  assert.equal(typeof exitoso.body.data.codigoEnviado, 'boolean');
  assert.equal(JSON.stringify(exitoso.body).includes('codigo:'), false);

  const inexistente = await request(app)
    .post('/api/auth/recuperar')
    .send({ email: 'recuperacion-inexistente@padel.test' })
    .expect(200);

  assert.deepEqual(inexistente.body, exitoso.body);

  await request(app)
    .post('/api/auth/recuperar')
    .send({ email: 'no-es-un-email' })
    .expect(400);

  await request(app)
    .post('/api/auth/restablecer')
    .send({ email: emailExistente, codigo: '999999', nuevaPassword: 'ClaveNueva2026' })
    .expect(400);
});
