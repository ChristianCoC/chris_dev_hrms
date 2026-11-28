import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import { validateEnv, getAllowedOrigins } from './config/env.js';
import { query, testConnection, closePool } from './config/db.js';
import { apiGeneralLimiter } from './middlewares/rateLimiter.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import claimRoutes from './routes/claimRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import disciplinaryRoutes from './routes/disciplinaryRoutes.js';
import shiftRoutes from './routes/shiftRoutes.js';
import errorHandler from './middlewares/errorHandler.js';

// Cargar y validar variables de entorno críticas al inicio
dotenv.config();
validateEnv();

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const ARGENTINA_TIME_ZONE = 'America/Argentina/Buenos_Aires';

const getArgentinaDateTime = (date = new Date()) => {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: ARGENTINA_TIME_ZONE,
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
};

// 1. Cabeceras de Seguridad HTTP (Helmet)
// crossOriginResourcePolicy: 'cross-origin' permite descargas autenticadas de adjuntos desde el frontend
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. Política de CORS Estricta basada en FRONTEND_URL (soporta lista separada por comas)
const allowedOrigins = getAllowedOrigins();
export const corsOptions = {
  origin: (origin, callback) => {
    // Permitir peticiones sin cabecera Origin (como healthchecks internos o clientes S2S)
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const corsError = new Error('Origen no autorizado por la política de seguridad CORS.');
    corsError.status = 403;
    corsError.isOperational = true;
    return callback(corsError, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

// 3. Límites de Payload JSON y URL-encoded (1mb) para prevenir ataques DoS
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 4. Rate Limiting General para todas las rutas /api/*
app.use('/api', apiGeneralLimiter);

/**
 * Health Check (GET /api/health)
 * Comprueba la conexión activa a PostgreSQL (SELECT 1) para monitores de nube y Docker.
 */
app.get('/api/health', async (req, res) => {
  const currentDate = new Date();
  try {
    await query('SELECT 1');

    return res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: currentDate.toISOString(),
      argentinaTimestamp: getArgentinaDateTime(currentDate),
      timezone: ARGENTINA_TIME_ZONE,
      environment: NODE_ENV,
      uptime: process.uptime(),
    });
  } catch {
    return res.status(503).json({
      status: 'error',
      database: 'disconnected',
      timestamp: currentDate.toISOString(),
      argentinaTimestamp: getArgentinaDateTime(currentDate),
      timezone: ARGENTINA_TIME_ZONE,
    });
  }
});

/**
 * Rutas de la API
 */
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/disciplinary', disciplinaryRoutes);
app.use('/api/shifts', shiftRoutes);

/**
 * Manejo de ruta no encontrada (404)
 */
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Ruta no encontrada.',
    path: req.originalUrl,
  });
});

/**
 * Manejo global de errores (Middleware centralizado)
 */
app.use(errorHandler);

/**
 * Iniciar servidor solo cuando se ejecuta directamente
 */
const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  const server = app.listen(PORT, async () => {
    try {
      await testConnection();
    } catch (dbErr) {
      console.error('⚠️ Advertencia al verificar base de datos al inicio:', dbErr.message);
    }

    console.info(
      `🚀 HRMS Server iniciado en http://localhost:${PORT} [${NODE_ENV.toUpperCase()}] | Orígenes CORS: ${allowedOrigins.join(', ')}`
    );
  });

  const gracefulShutdown = (signal) => {
    console.info(`📋 ${signal} recibido. Cerrando servidor...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

export default app;
