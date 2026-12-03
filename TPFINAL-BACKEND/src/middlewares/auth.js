import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const unauthorized = () => new AppError('Sesion invalida o expirada', 401);

const resolveUser = async (req) => {
  const token = req.cookies?.[config.cookie.name];
  if (!token) {
    throw new AppError('No autenticado', 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch {
    throw unauthorized();
  }

  if (!payload || !payload.id) {
    throw unauthorized();
  }

  const user = await User.findByPk(payload.id, { paranoid: true });
  if (!user) {
    throw unauthorized();
  }

  return user;
};

const authenticate = async (req, res, next) => {
  try {
    req.user = await resolveUser(req);
    next();
  } catch (error) {
    next(error);
  }
};

const optionalAuth = async (req, res, next) => {
  if (!req.cookies?.[config.cookie.name]) {
    next();
    return;
  }

  try {
    req.user = await resolveUser(req);
  } catch {
    delete req.user;
  }
  next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('No autenticado', 401));
  }

  if (!roles.includes(req.user.rol)) {
    return next(new AppError('No autorizado para realizar esta accion', 403));
  }

  return next();
};

export { authenticate, optionalAuth, requireRole };
