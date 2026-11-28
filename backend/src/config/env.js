import dotenv from 'dotenv';

dotenv.config();

export const REQUIRED_ENV_VARS = [
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
  'FRONTEND_URL',
];

/**
 * Valida la presencia de todas las variables de entorno críticas al arrancar el servidor
 * y la fortaleza de JWT_SECRET en producción (mínimo 32 caracteres).
 * @param {Object} [env=process.env] - Objeto de variables de entorno a validar.
 * @param {Object} [options]
 * @param {boolean} [options.exitOnError=true] - Si es true, ejecuta process.exit(1) ante fallo.
 */
export const validateEnv = (env = process.env, { exitOnError = true } = {}) => {
  const missingVars = REQUIRED_ENV_VARS.filter((key) => {
    const val = env[key];
    return val === undefined || val === null || String(val).trim() === '';
  });

  if (missingVars.length > 0) {
    const errorMsg = `❌ [FATAL ENV] Faltan variables de entorno críticas requeridas para iniciar el servidor: ${missingVars.join(', ')}`;
    console.error(errorMsg);
    if (exitOnError) {
      process.exit(1);
    }
    throw new Error(errorMsg);
  }

  const isProduction = String(env.NODE_ENV).trim().toLowerCase() === 'production';
  const jwtSecret = String(env.JWT_SECRET || '');

  if (isProduction && jwtSecret.length < 32) {
    const errorMsg =
      '❌ [FATAL ENV] En entorno de producción (NODE_ENV=production), JWT_SECRET debe tener al menos 32 caracteres de longitud.';
    console.error(errorMsg);
    if (exitOnError) {
      process.exit(1);
    }
    throw new Error(errorMsg);
  }

  return true;
};

/**
 * Obtiene la lista de orígenes permitidos desde FRONTEND_URL (y CORS_ORIGIN como respaldo),
 * soportando múltiples orígenes separados por coma.
 */
export const getAllowedOrigins = (env = process.env) => {
  const rawOrigins = env.FRONTEND_URL || env.CORS_ORIGIN || '';
  return String(rawOrigins)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export default {
  REQUIRED_ENV_VARS,
  validateEnv,
  getAllowedOrigins,
};
