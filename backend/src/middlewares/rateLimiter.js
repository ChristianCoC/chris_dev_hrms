import rateLimit from 'express-rate-limit';

/**
 * Limiter General de API:
 * Máximo 200 peticiones cada 15 minutos por IP en /api/* para mitigar abuso o scraping.
 */
export const apiGeneralLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message:
      'Has excedido el límite de peticiones permitidas. Por favor intenta nuevamente en 15 minutos.',
  },
});

/**
 * Limiter Estricto de Autenticación:
 * Máximo 10 intentos cada 15 minutos por IP en POST /api/auth/login y rutas de activación/recuperación.
 */
export const authStrictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message:
      'Demasiados intentos de autenticación o activación desde esta dirección IP. Por favor aguarda 15 minutos antes de volver a intentar.',
  },
});

export default {
  apiGeneralLimiter,
  authStrictLimiter,
};
