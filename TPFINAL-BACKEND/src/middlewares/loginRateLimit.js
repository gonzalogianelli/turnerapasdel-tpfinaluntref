import { createHash } from 'node:crypto';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { config } from '../config/env.js';

const normalizeIdentifier = (req) => {
  const body = req.body ?? {};
  const identifier = body.email ?? body.usuario ?? body.username ?? body.dni;
  if (typeof identifier !== 'string') return '';
  return identifier.trim().toLowerCase();
};

const clientKey = (req) => {
  const ip = ipKeyGenerator(req.ip || req.socket?.remoteAddress || 'unknown');
  const identifier = normalizeIdentifier(req);
  const hash = identifier
    ? createHash('sha256').update(identifier).digest('hex').slice(0, 24)
    : 'anonimo';
  return `${ip}:${hash}`;
};

const loginLimiter = rateLimit({
  windowMs: config.loginRateLimit.windowMs,
  limit: config.loginRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: clientKey,
  handler: (req, res) => {
    const resetTime = new Date(req.rateLimit?.resetTime ?? Date.now() + config.loginRateLimit.windowMs).getTime();
    const retryAfterSeconds = Math.max(1, Math.ceil((resetTime - Date.now()) / 1000));
    const minutos = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      status: 'error',
      message: `Demasiados intentos fallidos de inicio de sesión para esta cuenta. Esperá ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'} e intentá nuevamente. Si olvidaste la contraseña, podés restablecerla desde /recuperar.`,
      retryAfterSeconds,
      debeRestablecer: true,
    });
  },
});

const resetLoginAttempts = (req) => loginLimiter.resetKey(clientKey(req));

export { loginLimiter, resetLoginAttempts };
