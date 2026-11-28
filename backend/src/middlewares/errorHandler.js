/**
 * Detecta si un error proviene de PostgreSQL o expone estructuras SQL internas.
 */
const isDatabaseOrInternalError = (err) => {
  if (!err) return false;
  // Códigos SQLSTATE de PostgreSQL (5 caracteres alfanuméricos, ej. '23505', '42P01', '22P02')
  if (typeof err.code === 'string' && /^[0-9A-Z]{5}$/.test(err.code)) {
    return true;
  }
  if (err.table || err.column || err.constraint || err.schema || err.routine) {
    return true;
  }
  const msg = String(err.message || '');
  if (
    /\b(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN|relation|column|constraint|violates|syntax error at or near)\b/i.test(
      msg
    )
  ) {
    return true;
  }
  return false;
};

/**
 * Middleware centralizado de manejo global de errores.
 * Captura excepciones no controladas y garantiza que en producción nunca se filtren
 * stack traces, nombres de tablas ni mensajes internos de PostgreSQL.
 */
export const errorHandler = (err, req, res, next) => {
  const statusCode = Number(err?.status || err?.statusCode) || 500;
  const isProduction = String(process.env.NODE_ENV).trim().toLowerCase() === 'production';
  const isDev = String(process.env.NODE_ENV).trim().toLowerCase() === 'development';

  // Registro técnico interno en el servidor
  console.error(
    `❌ [${req?.method || 'ERR'} ${req?.originalUrl || '-'}] Error ${statusCode}:`,
    err?.message || err
  );

  // Determinar mensaje seguro para el cliente HTTP
  let clientMessage = 'Error interno del servidor.';

  if (statusCode === 413 || err?.type === 'entity.too.large') {
    clientMessage = 'El tamaño de la petición excede el límite permitido (1 MB).';
  } else if (isProduction) {
    // En producción solo se permite exponer mensajes explícitamente marcados como operacionales
    // que no sean errores 500 ni contengan trazas de base de datos.
    if (err?.isOperational && statusCode < 500 && !isDatabaseOrInternalError(err)) {
      clientMessage = err.message;
    } else if (statusCode === 400) {
      clientMessage = 'Solicitud inválida.';
    } else if (statusCode === 401) {
      clientMessage = 'No autorizado.';
    } else if (statusCode === 403) {
      clientMessage = 'Acceso denegado.';
    } else if (statusCode === 404) {
      clientMessage = 'Recurso no encontrado.';
    } else if (statusCode === 429) {
      clientMessage = 'Demasiadas peticiones. Intenta nuevamente más tarde.';
    } else {
      clientMessage = 'Error interno del servidor.';
    }
  } else {
    // En desarrollo / testing
    if (isDatabaseOrInternalError(err) && statusCode >= 500) {
      clientMessage = 'Error interno del servidor.';
    } else {
      clientMessage =
        statusCode === 500 && !err?.isOperational
          ? 'Error interno del servidor.'
          : err?.message || 'Error interno del servidor.';
    }
  }

  const responsePayload = {
    status: 'error',
    message: clientMessage,
  };

  // Nunca adjuntar stack trace en producción
  if (isDev && !isProduction && err?.stack) {
    responsePayload.stack = err.stack;
  }

  return res.status(statusCode).json(responsePayload);
};

export default errorHandler;
