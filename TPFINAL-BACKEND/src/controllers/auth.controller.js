import { config } from '../config/env.js';
import { registerUser, loginUser, signSessionToken } from '../services/auth.service.js';
import { resetLoginAttempts } from '../middlewares/loginRateLimit.js';
import {
  avisarDesdeLogin,
  restablecerConCodigo,
  solicitarCodigo,
} from '../services/passwordRecovery.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const cookieOptions = {
  httpOnly: true,
  sameSite: config.cookie.sameSite,
  secure: config.env === 'production',
  path: '/',
};

const startSession = (res, user) => {
  const token = signSessionToken(user);
  res.cookie(config.cookie.name, token, cookieOptions);
};

const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  startSession(res, user);
  return res.status(201).json({ status: 'success', data: user });
});

const login = asyncHandler(async (req, res) => {
  let user;

  try {
    user = await loginUser(req.body);
  } catch (error) {
    const superoUmbral =
      error instanceof AppError &&
      error.statusCode === 401 &&
      Number(req.rateLimit?.used ?? 0) >= config.loginRateLimit.max;

    if (!superoUmbral) throw error;

    let codigoEnviado = false;
    try {
      const aviso = await avisarDesdeLogin(req.body?.email);
      codigoEnviado = aviso.codigoEnviado === true;
    } catch {
      codigoEnviado = false;
    }

    throw new AppError(
      'Credenciales invalidas. Si la cuenta existe, te enviamos un codigo para restablecer la contrasena.',
      401,
      { details: { debeRestablecer: true, codigoEnviado } },
    );
  }

  resetLoginAttempts(req);
  startSession(res, user);
  return res.status(200).json({ status: 'success', data: user });
});

const recuperar = asyncHandler(async (req, res) => {
  const resultado = await solicitarCodigo(req.body);
  return res.status(200).json({
    status: 'success',
    data: { mensaje: resultado.mensaje, codigoEnviado: resultado.codigoEnviado },
  });
});

const restablecer = asyncHandler(async (req, res) => {
  const resultado = await restablecerConCodigo(req.body);
  return res.status(200).json({ status: 'success', data: { mensaje: resultado.mensaje } });
});

const logout = (req, res) => {
  res.clearCookie(config.cookie.name, cookieOptions);
  return res.status(200).json({ status: 'success', data: null, message: 'Sesion cerrada' });
};

export { register, login, logout, recuperar, restablecer };
