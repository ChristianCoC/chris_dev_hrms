import test, { describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import pool from '../src/config/db.js';
import { runSeed } from '../database/seed.js';

describe('Script Idempotente de Inicialización (database/seed.js)', () => {
  test('runSeed debe exportarse como función', () => {
    assert.equal(typeof runSeed, 'function');
  });

  test('runSeed debe fallar si ADMIN_EMAIL o ADMIN_PASSWORD no están definidos', async () => {
    const prevEmail = process.env.ADMIN_EMAIL;
    const prevPass = process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;

    await assert.rejects(
      async () => {
        await runSeed({ closeOnFinish: false, exitOnFinish: false });
      },
      /ADMIN_EMAIL y ADMIN_PASSWORD deben estar definidas/i
    );

    process.env.ADMIN_EMAIL = prevEmail;
    process.env.ADMIN_PASSWORD = prevPass;
  });

  test('runSeed debe fallar si ADMIN_PASSWORD tiene menos de 8 caracteres', async () => {
    const prevEmail = process.env.ADMIN_EMAIL;
    const prevPass = process.env.ADMIN_PASSWORD;
    process.env.ADMIN_EMAIL = 'admin@empresa.com';
    process.env.ADMIN_PASSWORD = '12345';

    await assert.rejects(
      async () => {
        await runSeed({ closeOnFinish: false, exitOnFinish: false });
      },
      /ADMIN_PASSWORD debe tener al menos 8 caracteres/i
    );

    process.env.ADMIN_EMAIL = prevEmail;
    process.env.ADMIN_PASSWORD = prevPass;
  });

  test('runSeed ejecutado dos veces consecutivas es idempotente (ON CONFLICT DO UPDATE en roles y ON CONFLICT (email) DO NOTHING en Admin)', async () => {
    process.env.ADMIN_EMAIL = 'admin@empresa.com';
    process.env.ADMIN_PASSWORD = 'Admin1234!';
    process.env.ADMIN_FIRST_NAME = 'Admin';
    process.env.ADMIN_LAST_NAME = 'Principal';
    process.env.ADMIN_DNI = '10000000';
    process.env.ADMIN_FILE_NUMBER = '1001';

    let adminInsertedCount = 0;
    let rolesUpsertedCount = 0;

    mock.method(pool, 'query', async (sql) => {
      if (typeof sql === 'string' && sql.includes('SELECT NOW() as server_time')) {
        return { rows: [{ server_time: new Date(), version: 'PostgreSQL 15' }], rowCount: 1 };
      }
      if (typeof sql === 'string' && sql.includes('ON CONFLICT (id) DO UPDATE')) {
        rolesUpsertedCount++;
        return { rows: [], rowCount: 4 };
      }
      if (typeof sql === 'string' && sql.includes('ON CONFLICT (email) DO NOTHING')) {
        adminInsertedCount++;
        if (adminInsertedCount === 1) {
          return {
            rows: [{ id: 'admin-uuid-1', email: 'admin@empresa.com', first_name: 'Admin', last_name: 'Principal' }],
            rowCount: 1,
          };
        }
        // Segunda ejecución: conflicto de email -> rowCount 0 (idempotente)
        return { rows: [], rowCount: 0 };
      }
      if (typeof sql === 'string' && sql.includes('SELECT id FROM users WHERE email = $1')) {
        return { rows: [{ id: 'admin-uuid-1' }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    // Primera ejecución
    const firstRun = await runSeed({ isDemoMode: false, closeOnFinish: false, exitOnFinish: false });
    // Segunda ejecución consecutiva
    const secondRun = await runSeed({ isDemoMode: false, closeOnFinish: false, exitOnFinish: false });

    assert.equal(firstRun, true);
    assert.equal(secondRun, true);
    assert.equal(rolesUpsertedCount, 2);
    assert.equal(adminInsertedCount, 2);

    mock.reset();
  });

  test('runSeed en modo --demo inserta de forma idempotente 3 colaboradores, turnos de la semana y 1 comunicado', async () => {
    process.env.ADMIN_EMAIL = 'admin@empresa.com';
    process.env.ADMIN_PASSWORD = 'Admin1234!';

    let demoUsersInserted = 0;
    let shiftsInserted = 0;
    let notificationsInserted = 0;

    mock.method(pool, 'query', async (sql, values) => {
      if (typeof sql === 'string' && sql.includes('SELECT NOW() as server_time')) {
        return { rows: [{ server_time: new Date(), version: 'PostgreSQL 15' }], rowCount: 1 };
      }
      if (typeof sql === 'string' && sql.includes('ON CONFLICT DO NOTHING')) {
        demoUsersInserted++;
        return { rows: [], rowCount: 1 };
      }
      if (typeof sql === 'string' && sql.includes('SELECT id, email FROM users WHERE email = $1')) {
        return { rows: [{ id: `demo-id-${values[0]}`, email: values[0] }], rowCount: 1 };
      }
      if (typeof sql === 'string' && sql.includes('SELECT id FROM users WHERE email = $1')) {
        return { rows: [{ id: 'admin-uuid-1' }], rowCount: 1 };
      }
      if (typeof sql === 'string' && sql.includes('INSERT INTO work_shifts')) {
        shiftsInserted++;
        return { rows: [], rowCount: 1 };
      }
      if (typeof sql === 'string' && sql.includes('INSERT INTO notifications')) {
        notificationsInserted++;
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    });

    const res = await runSeed({ isDemoMode: true, closeOnFinish: false, exitOnFinish: false });

    assert.equal(res, true);
    assert.equal(demoUsersInserted, 3);
    assert.equal(shiftsInserted, 21); // 3 colaboradores x 7 días
    assert.equal(notificationsInserted, 4); // Admin + 3 colaboradores

    mock.reset();
  });
});
