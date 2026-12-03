import { Router } from 'express';
import {
  register,
  login,
  logout,
  recuperar,
  restablecer,
} from '../controllers/auth.controller.js';
import { loginLimiter } from '../middlewares/loginRateLimit.js';

const router = Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registro publico de jugador
 *     description: Crea un usuario con rol jugador, inicia sesion con una cookie HTTPOnly y envia un correo de confirmacion al nuevo usuario. El campo rol no esta permitido en el registro publico; enviarlo responde 400.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: Usuario registrado
 *         headers:
 *           Set-Cookie:
 *             description: Cookie HTTPOnly con el JWT
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessUserResponse'
 *       400:
 *         description: Datos de registro invalidos; el campo rol no esta permitido en el registro publico
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Email ya registrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/register', register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Inicio de sesion
 *     description: Valida las credenciales y emite un JWT en una cookie HTTPOnly. Después de 3 intentos fallidos en 15 minutos, la cuenta (identificador normalizado) desde esa IP recibe 429 hasta que venza la ventana. Un login correcto reinicia el contador de esa cuenta/IP.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Sesion iniciada
 *         headers:
 *           Set-Cookie:
 *             description: Cookie HTTPOnly con el JWT
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessUserResponse'
 *       401:
 *         description: Credenciales invalidas; desde el tercer fallo incluye debeRestablecer y codigoEnviado
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ErrorResponse'
 *                 - type: object
 *                   properties:
 *                     debeRestablecer:
 *                       type: boolean
 *                       example: true
 *                     codigoEnviado:
 *                       type: boolean
 *                       example: true
 *       429:
 *         description: Demasiados intentos fallidos; bloqueo temporal de esa cuenta desde esa IP
 *         headers:
 *           Retry-After:
 *             description: Segundos restantes de la ventana de bloqueo
 *             schema:
 *               type: integer
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: error
 *                 message:
 *                   type: string
 *                   example: Demasiados intentos fallidos de inicio de sesión para esta cuenta. Esperá 15 minutos e intentá nuevamente. Si olvidaste la contraseña, podés restablecerla desde /recuperar.
 *                 retryAfterSeconds:
 *                   type: integer
 *                   example: 900
 *                 debeRestablecer:
 *                   type: boolean
 *                   example: true
 */
router.post('/login', loginLimiter, login);

/**
 * @swagger
 * /api/auth/recuperar:
 *   post:
 *     summary: Solicitar codigo de restablecimiento
 *     description: Envía por correo un código de un solo uso con vigencia de 10 minutos. La respuesta es genérica para no revelar si la cuenta existe.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RecoveryRequest'
 *     responses:
 *       200:
 *         description: Solicitud aceptada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecoveryResponse'
 *       400:
 *         description: Email invalido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/recuperar', recuperar);

/**
 * @swagger
 * /api/auth/restablecer:
 *   post:
 *     summary: Canjear codigo y cambiar contrasena
 *     description: Valida el código vigente, guarda la nueva contraseña hasheada e inutiliza el código. No emite cookie de sesión.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResetPasswordRequest'
 *     responses:
 *       200:
 *         description: Contrasena actualizada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RecoveryResponse'
 *       400:
 *         description: Codigo invalido, vencido o contrasena demasiado corta
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/restablecer', restablecer);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Cierre de sesion
 *     description: Elimina la cookie de sesion del cliente.
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Sesion cerrada
 */
router.post('/logout', logout);

export { router as authRouter };
