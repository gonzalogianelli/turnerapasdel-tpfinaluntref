import { createHash, randomInt } from 'node:crypto';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { emailValue, passwordValue } from '../utils/userValidation.js';
import { sendEmail } from './mail.service.js';
import { renderEmail } from '../templates/email/index.js';

const VIGENCIA_MS = 10 * 60 * 1000;
const MAX_INTENTOS = 5;
const MENSAJE_GENERICO =
  'Si la cuenta existe, te enviamos un codigo para restablecer la contraseña.';

const codigos = new Map();

const hashCodigo = (codigo) => createHash('sha256').update(String(codigo)).digest('hex');

const generarCodigo = (deps = {}) => {
  const numero = deps.randomInt ? deps.randomInt(1000000) : randomInt(1000000);
  return String(numero).padStart(6, '0');
};

const finderPorDefecto = (email) =>
  User.scope('withPassword').findOne({ where: { email, deletedAt: null } });

const guardarCodigo = (email, codigo, deps = {}) => {
  const ahora = deps.now ? deps.now() : Date.now();
  codigos.set(email, {
    codigoHash: hashCodigo(codigo),
    expiraEn: ahora + VIGENCIA_MS,
    intentos: 0,
    enviado: false,
  });
  return codigos.get(email);
};

const despacharCorreo = async ({ email, nombre, codigo, deps = {} }) => {
  const template = renderEmail('PASSWORD_RECOVERY_CODE', {
    nombre,
    codigo,
    minutos: Math.round(VIGENCIA_MS / 60000),
  });
  const enviar = deps.sendMail ?? sendEmail;
  const resultado = await enviar({
    to: email,
    subject: template.subject,
    text: template.text,
    html: template.html,
    event: 'auth.password_recovery',
  });
  return resultado?.delivered === true;
};

const solicitarCodigo = async (payload, deps = {}) => {
  const email = emailValue(payload?.email);
  const buscar = deps.findUser ?? finderPorDefecto;
  const usuario = await buscar(email);

  if (!usuario) {
    return { mensaje: MENSAJE_GENERICO, codigoEnviado: false };
  }

  const codigo = generarCodigo(deps);
  const registro = guardarCodigo(email, codigo, deps);
  registro.enviado = await despacharCorreo({
    email,
    nombre: usuario.nombre,
    codigo,
    deps,
  });

  return { mensaje: MENSAJE_GENERICO, codigoEnviado: registro.enviado };
};

const avisarDesdeLogin = async (email, deps = {}) => {
  if (typeof email !== 'string' || email.trim() === '') {
    return { mensaje: MENSAJE_GENERICO, codigoEnviado: false };
  }

  const normalizado = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizado)) {
    return { mensaje: MENSAJE_GENERICO, codigoEnviado: false };
  }

  const registro = codigos.get(normalizado);
  const ahora = deps.now ? deps.now() : Date.now();
  if (registro && registro.expiraEn > ahora) {
    return { mensaje: MENSAJE_GENERICO, codigoEnviado: registro.enviado };
  }

  const resultado = await solicitarCodigo({ email: normalizado }, deps);
  return resultado;
};

const restablecerConCodigo = async (payload, deps = {}) => {
  const email = emailValue(payload?.email);
  const nuevaPassword = passwordValue(payload?.nuevaPassword);
  const codigo = typeof payload?.codigo === 'string' ? payload.codigo.trim() : '';

  const registro = codigos.get(email);
  const ahora = deps.now ? deps.now() : Date.now();
  if (!registro || registro.expiraEn <= ahora) {
    codigos.delete(email);
    throw new AppError('El codigo de recuperacion vencio o no es valido', 400);
  }

  if (registro.intentos >= MAX_INTENTOS) {
    codigos.delete(email);
    throw new AppError('El codigo de recuperacion vencio o no es valido', 400);
  }

  registro.intentos += 1;
  if (codigo === '' || hashCodigo(codigo) !== registro.codigoHash) {
    throw new AppError('El codigo de recuperacion es incorrecto', 400);
  }

  const buscar = deps.findUser ?? finderPorDefecto;
  const usuario = await buscar(email);
  if (!usuario) {
    codigos.delete(email);
    throw new AppError('El codigo de recuperacion vencio o no es valido', 400);
  }

  usuario.password = nuevaPassword;
  const guardar = deps.saveUser ?? ((value) => value.save());
  await guardar(usuario);
  codigos.delete(email);

  return { mensaje: 'La contrasena se actualizo correctamente', codigoEnviado: false };
};

export { VIGENCIA_MS, solicitarCodigo, avisarDesdeLogin, restablecerConCodigo };
