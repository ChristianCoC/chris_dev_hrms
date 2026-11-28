import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateEnv, getAllowedOrigins, REQUIRED_ENV_VARS } from '../src/config/env.js';
import { errorHandler } from '../src/middlewares/errorHandler.js';
import { isValidFileMimeAndExtension } from '../src/middlewares/uploadMiddleware.js';

const createMockRes = () => {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
};

describe('Auditoría de Seguridad y Hardening (env, errorHandler, uploadMiddleware)', () => {
  describe('Validación Estricta de Variables de Entorno (validateEnv)', () => {
    const validBaseEnv = {
      PORT: '3000',
      DB_HOST: 'localhost',
      DB_PORT: '5433',
      DB_NAME: 'hrms_db',
      DB_USER: 'postgres',
      DB_PASSWORD: 'secret_db_password',
      JWT_SECRET: 'SecretoMuyLargoYSeguroDeMasDe32Caracteres_2026!',
      FRONTEND_URL: 'http://localhost:5173,https://hrms.empresa.com',
      NODE_ENV: 'development',
    };

    test('REQUIRED_ENV_VARS debe incluir las 8 variables críticas requeridas', () => {
      for (const key of [
        'PORT',
        'DB_HOST',
        'DB_PORT',
        'DB_NAME',
        'DB_USER',
        'DB_PASSWORD',
        'JWT_SECRET',
        'FRONTEND_URL',
      ]) {
        assert.ok(REQUIRED_ENV_VARS.includes(key), `Falta variable crítica ${key}`);
      }
    });

    test('validateEnv debe aprobar cuando todas las variables críticas están presentes', () => {
      const ok = validateEnv(validBaseEnv, { exitOnError: false });
      assert.equal(ok, true);
    });

    test('validateEnv debe fallar si falta alguna variable crítica (ej. JWT_SECRET o FRONTEND_URL)', () => {
      const incompleteEnv = { ...validBaseEnv, FRONTEND_URL: '' };
      assert.throws(
        () => validateEnv(incompleteEnv, { exitOnError: false }),
        /FRONTEND_URL/
      );
    });

    test('validateEnv debe fallar en NODE_ENV === "production" si JWT_SECRET tiene menos de 32 caracteres', () => {
      const weakProdEnv = {
        ...validBaseEnv,
        NODE_ENV: 'production',
        JWT_SECRET: 'secreto_corto_123',
      };
      assert.throws(
        () => validateEnv(weakProdEnv, { exitOnError: false }),
        /al menos 32 caracteres/i
      );
    });

    test('validateEnv debe aprobar en NODE_ENV === "production" si JWT_SECRET tiene 32 o más caracteres', () => {
      const strongProdEnv = {
        ...validBaseEnv,
        NODE_ENV: 'production',
        JWT_SECRET: '12345678901234567890123456789012_Fuerte!',
      };
      const ok = validateEnv(strongProdEnv, { exitOnError: false });
      assert.equal(ok, true);
    });

    test('getAllowedOrigins debe parsear múltiples orígenes separados por coma desde FRONTEND_URL', () => {
      const origins = getAllowedOrigins(validBaseEnv);
      assert.deepEqual(origins, ['http://localhost:5173', 'https://hrms.empresa.com']);
    });
  });

  describe('Manejo Global de Errores en Modo Producción vs Desarrollo (errorHandler)', () => {
    test('En NODE_ENV === "production" nunca debe exponer stack traces, nombres de tablas ni errores de PostgreSQL', () => {
      const prevEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      try {
        const dbError = new Error(
          'duplicate key value violates unique constraint "users_email_key" on table "users"'
        );
        dbError.code = '23505';
        dbError.table = 'users';
        dbError.stack = 'Error: duplicate key...\n    at Pool.query (db.js:51:12)';

        const req = { method: 'POST', originalUrl: '/api/employees' };
        const res = createMockRes();

        errorHandler(dbError, req, res, () => {});

        assert.equal(res.statusCode, 500);
        assert.equal(res.body.status, 'error');
        assert.equal(res.body.message, 'Error interno del servidor.');
        assert.equal(res.body.stack, undefined);
        assert.ok(!res.body.message.includes('users'));
        assert.ok(!res.body.message.includes('constraint'));
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });

    test('En NODE_ENV === "production" un error operacional 4xx seguro conserva su mensaje sin exponer stack', () => {
      const prevEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      try {
        const opError = new Error('Origen no autorizado por la política de seguridad CORS.');
        opError.status = 403;
        opError.isOperational = true;
        opError.stack = 'Error: Origen no autorizado...';

        const req = { method: 'GET', originalUrl: '/api/requests' };
        const res = createMockRes();

        errorHandler(opError, req, res, () => {});

        assert.equal(res.statusCode, 403);
        assert.equal(res.body.status, 'error');
        assert.equal(res.body.message, 'Origen no autorizado por la política de seguridad CORS.');
        assert.equal(res.body.stack, undefined);
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });
  });

  describe('Validación de Archivos Adjuntos (isValidFileMimeAndExtension)', () => {
    test('debe aceptar PDF, JPEG, PNG y WebP cuando extensión y mimetype coinciden', () => {
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'certificado.pdf', mimetype: 'application/pdf' }),
        true
      );
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'foto.jpg', mimetype: 'image/jpeg' }),
        true
      );
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'captura.png', mimetype: 'image/png' }),
        true
      );
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'imagen.webp', mimetype: 'image/webp' }),
        true
      );
    });

    test('debe rechazar archivos ejecutables o con extensión que no coincida con su mimetype', () => {
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'malware.exe', mimetype: 'application/pdf' }),
        false
      );
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'script.js', mimetype: 'text/javascript' }),
        false
      );
      assert.equal(
        isValidFileMimeAndExtension({ originalname: 'falso.pdf', mimetype: 'image/png' }),
        false
      );
    });
  });
});
