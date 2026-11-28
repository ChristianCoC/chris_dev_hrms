import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import pool, { testConnection } from '../src/config/db.js';

dotenv.config();

/**
 * Obtiene el lunes de la semana correspondiente a la fecha dada.
 */
const getMonday = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Formatea una fecha a YYYY-MM-DD local.
 */
const formatDateYMD = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Garantiza que las tablas base existan antes de correr testConnection y el seeding.
 */
const ensureBaseSchema = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS roles (
      id SERIAL PRIMARY KEY,
      name VARCHAR(50) UNIQUE NOT NULL,
      description VARCHAR(255),
      level INT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      phone VARCHAR(20),
      department VARCHAR(100),
      hire_date DATE,
      role_id INT NOT NULL REFERENCES roles(id),
      document_number VARCHAR(30) UNIQUE,
      file_number VARCHAR(30) UNIQUE,
      reset_token VARCHAR(255),
      reset_token_expires TIMESTAMP,
      is_active BOOLEAN DEFAULT false,
      deactivation_date TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS claims (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title VARCHAR(200) NOT NULL,
      description TEXT NOT NULL,
      status VARCHAR(50) NOT NULL DEFAULT 'pending',
      priority VARCHAR(50) DEFAULT 'normal',
      filed_by_id UUID NOT NULL REFERENCES users(id),
      assigned_to_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      resolved_at TIMESTAMP,
      resolution_notes TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(50) NOT NULL DEFAULT 'system',
      user_id UUID NOT NULL REFERENCES users(id),
      sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
      is_read BOOLEAN DEFAULT false,
      related_claim_id UUID REFERENCES claims(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS requests (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(150) NOT NULL,
      description TEXT NOT NULL,
      status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      resolution_notes VARCHAR(500),
      resolved_by UUID REFERENCES users(id),
      attachment_name VARCHAR(255),
      attachment_path VARCHAR(500),
      attachment_mime VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id),
      action VARCHAR(100) NOT NULL,
      entity_type VARCHAR(100) NOT NULL,
      entity_id VARCHAR(255),
      old_values JSONB,
      new_values JSONB,
      ip_address VARCHAR(45),
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS disciplinary_actions (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      issued_by UUID NOT NULL REFERENCES users(id),
      type VARCHAR(50) NOT NULL CHECK (type IN ('llamado_atencion', 'apercibimiento', 'suspension', 'otro')),
      severity VARCHAR(20) NOT NULL DEFAULT 'leve' CHECK (severity IN ('leve', 'moderada', 'grave')),
      incident_date DATE NOT NULL,
      reason VARCHAR(200) NOT NULL,
      description TEXT NOT NULL,
      suspension_days INTEGER DEFAULT 0 CHECK (suspension_days >= 0),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS work_shifts (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      shift_date DATE NOT NULL,
      shift_type VARCHAR(30) NOT NULL CHECK (shift_type IN ('trabajo', 'franco', 'licencia', 'feriado')),
      start_time TIME NULL,
      end_time TIME NULL,
      location VARCHAR(120),
      notes VARCHAR(300),
      assigned_by UUID NOT NULL REFERENCES users(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, shift_date)
    );
  `);
};

export const runSeed = async ({
  isDemoMode = process.argv.includes('--demo'),
  closeOnFinish = true,
  exitOnFinish = true,
} = {}) => {
  console.log('🌱 Iniciando proceso idempotente de Database Seeding...');

  try {
    // 1. Validar variables obligatorias del Administrador Raíz antes de tocar datos
    const adminEmail = process.env.ADMIN_EMAIL ? String(process.env.ADMIN_EMAIL).trim().toLowerCase() : '';
    const adminPassword = process.env.ADMIN_PASSWORD ? String(process.env.ADMIN_PASSWORD) : '';
    const adminFirstName = process.env.ADMIN_FIRST_NAME ? String(process.env.ADMIN_FIRST_NAME).trim() : 'Admin';
    const adminLastName = process.env.ADMIN_LAST_NAME ? String(process.env.ADMIN_LAST_NAME).trim() : 'Principal';
    const adminDni = process.env.ADMIN_DNI ? String(process.env.ADMIN_DNI).trim() : '10000000';
    const adminFileNumber = process.env.ADMIN_FILE_NUMBER ? String(process.env.ADMIN_FILE_NUMBER).trim() : '1001';

    if (!adminEmail || !adminPassword) {
      throw new Error(
        'Las variables de entorno ADMIN_EMAIL y ADMIN_PASSWORD deben estar definidas para inicializar el Administrador raíz.'
      );
    }

    if (adminPassword.length < 8) {
      throw new Error(
        'La variable ADMIN_PASSWORD debe tener al menos 8 caracteres.'
      );
    }

    // 2. Asegurar esquema base y ejecutar rutina testConnection()
    await ensureBaseSchema();
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('No fue posible establecer conexión ni verificar el esquema en PostgreSQL.');
    }

    // 3. Garantía Idempotente de los 4 Roles Base (ON CONFLICT (id) DO UPDATE)
    await pool.query(`
      INSERT INTO roles (id, name, description, level) VALUES
        (1, 'Administrador', 'Control total y administración del sistema HRMS', 1),
        (2, 'Recursos Humanos', 'Gestión de personal, reclamos, solicitudes y comunicados', 2),
        (3, 'Líder de Área', 'Gestión de equipo y solicitudes departamentales', 3),
        (4, 'Empleado', 'Colaborador estándar con acceso a solicitudes y reclamos personales', 4)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        level = EXCLUDED.level;
    `);
    console.log('✅ Roles jerárquicos base verificados (1: Administrador, 2: Recursos Humanos, 3: Líder de Área, 4: Empleado).');

    // 4. Creación Idempotente del Administrador Raíz (ON CONFLICT (email) DO NOTHING)
    const hashedAdminPassword = await bcrypt.hash(adminPassword, 10);

    // Evitar colisión si document_number o file_number ya están ocupados por otro usuario
    const existingDocCheck = await pool.query(
      'SELECT id, email FROM users WHERE document_number = $1 OR file_number = $2',
      [adminDni, adminFileNumber]
    );
    const SafeDni =
      existingDocCheck.rowCount > 0 && existingDocCheck.rows[0].email !== adminEmail
        ? null
        : adminDni;
    const SafeFileNumber =
      existingDocCheck.rowCount > 0 && existingDocCheck.rows[0].email !== adminEmail
        ? null
        : adminFileNumber;

    const adminInsertResult = await pool.query(
      `INSERT INTO users (
        email,
        password,
        first_name,
        last_name,
        role_id,
        document_number,
        file_number,
        department,
        hire_date,
        is_active,
        created_at
      ) VALUES ($1, $2, $3, $4, 1, $5, $6, 'Dirección General', CURRENT_DATE, true, NOW())
      ON CONFLICT (email) DO NOTHING
      RETURNING id, email, first_name, last_name;`,
      [adminEmail, hashedAdminPassword, adminFirstName, adminLastName, SafeDni, SafeFileNumber]
    );

    if (adminInsertResult.rowCount > 0) {
      console.log(`✅ Administrador raíz creado exitosamente: ${adminEmail} (Legajo #${SafeFileNumber || 'S/N'})`);
    } else {
      console.log(`ℹ️ Administrador raíz (${adminEmail}) ya existe en la base de datos. No se sobrescribieron sus datos.`);
    }

    // Obtener ID del Administrador raíz para usarlo como emisor en modo --demo
    const adminRowRes = await pool.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
    const adminId = adminRowRes.rows[0]?.id;

    // 5. Modo Demostración Opcional (--demo)
    if (isDemoMode) {
      console.log('\n🎭 Modo Demostración (--demo) activado: sembrando colaboradores, turnos y comunicado...');

      const demoPasswordPlain = 'Demo1234!';
      const demoPasswordHash = await bcrypt.hash(demoPasswordPlain, 10);

      const demoEmployees = [
        {
          email: 'rrhh.demo@empresa.com',
          first_name: 'Valentina',
          last_name: 'Soto',
          role_id: 2,
          role_label: 'Recursos Humanos',
          department: 'Recursos Humanos',
          dni: '32100201',
          file_number: '2001',
        },
        {
          email: 'lider.demo@empresa.com',
          first_name: 'Martín',
          last_name: 'Quiroga',
          role_id: 3,
          role_label: 'Líder de Área',
          department: 'Operaciones',
          dni: '34100301',
          file_number: '3001',
        },
        {
          email: 'empleado.demo@empresa.com',
          first_name: 'Lucas',
          last_name: 'Fernández',
          role_id: 4,
          role_label: 'Empleado',
          department: 'Operaciones',
          dni: '39100401',
          file_number: '4001',
        },
      ];

      const demoUserIds = [];

      for (const emp of demoEmployees) {
        await pool.query(
          `INSERT INTO users (
            email,
            password,
            first_name,
            last_name,
            role_id,
            department,
            document_number,
            file_number,
            hire_date,
            is_active,
            created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_DATE - INTERVAL '90 days', true, NOW())
          ON CONFLICT DO NOTHING;`,
          [
            emp.email,
            demoPasswordHash,
            emp.first_name,
            emp.last_name,
            emp.role_id,
            emp.department,
            emp.dni,
            emp.file_number,
          ]
        );

        const userLookup = await pool.query('SELECT id, email FROM users WHERE email = $1', [emp.email]);
        if (userLookup.rowCount > 0) {
          demoUserIds.push({
            id: userLookup.rows[0].id,
            ...emp,
          });
        }
      }

      console.log('📋 Credenciales de Colaboradores de Demostración:');
      for (const emp of demoEmployees) {
        console.log(
          `   • [${emp.role_label} - ${emp.department}] ${emp.first_name} ${emp.last_name} -> Email: ${emp.email} | Clave: ${demoPasswordPlain}`
        );
      }

      // Asignar turnos laborales para la semana actual (Lunes a Domingo)
      const monday = getMonday(new Date());
      const issuerId = adminId || demoUserIds[0]?.id;

      if (issuerId && demoUserIds.length > 0) {
        let shiftsInserted = 0;

        for (const empUser of demoUserIds) {
          for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
            const shiftDateObj = new Date(monday);
            shiftDateObj.setDate(monday.getDate() + dayOffset);
            const dateStr = formatDateYMD(shiftDateObj);

            const isWeekend = dayOffset >= 5;
            const shiftType = isWeekend ? 'franco' : 'trabajo';
            const startTime = isWeekend ? null : '08:00';
            const endTime = isWeekend ? null : '16:00';
            const location = isWeekend
              ? null
              : empUser.department === 'Recursos Humanos'
              ? 'Oficina Central - Piso 2'
              : 'Planta Operativa - Sector A';
            const notes = isWeekend
              ? 'Descanso semanal programado'
              : 'Jornada regular asignada por seeding';

            const shiftRes = await pool.query(
              `INSERT INTO work_shifts (
                user_id,
                shift_date,
                shift_type,
                start_time,
                end_time,
                location,
                notes,
                assigned_by
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
              ON CONFLICT (user_id, shift_date) DO NOTHING;`,
              [empUser.id, dateStr, shiftType, startTime, endTime, location, notes, issuerId]
            );

            shiftsInserted += shiftRes.rowCount;
          }
        }
        console.log(`✅ Turnos laborales de la semana actual verificados (${shiftsInserted} nuevos turnos insertados).`);

        // Insertar 1 comunicado institucional de bienvenida de forma idempotente para los usuarios
        const welcomeTitle = 'Bienvenido al Portal Institucional HRMS';
        const welcomeMessage =
          'Te damos la bienvenida a la plataforma de Gestión de Recursos Humanos. Desde aquí podrás consultar tus turnos semanales, gestionar solicitudes y revisar tu legajo digital.';

        const targetUsersForWelcome = adminId
          ? [{ id: adminId }, ...demoUserIds]
          : demoUserIds;

        let notificationsInserted = 0;
        for (const target of targetUsersForWelcome) {
          const existingNotif = await pool.query(
            'SELECT id FROM notifications WHERE user_id = $1 AND title = $2 LIMIT 1',
            [target.id, welcomeTitle]
          );

          if (existingNotif.rowCount === 0) {
            await pool.query(
              `INSERT INTO notifications (
                user_id,
                sender_id,
                title,
                message,
                type,
                is_read,
                created_at
              ) VALUES ($1, $2, $3, $4, 'announcement', false, NOW());`,
              [target.id, issuerId, welcomeTitle, welcomeMessage]
            );
            notificationsInserted++;
          }
        }
        console.log(`✅ Comunicado institucional de bienvenida verificado (${notificationsInserted} nuevas notificaciones creadas).`);
      }
    }

    console.log('🎉 Database Seeding finalizado con éxito.');
    if (closeOnFinish) {
      await pool.end();
      if (exitOnFinish) process.exit(0);
    }
    return true;
  } catch (error) {
    console.error('❌ Error crítico durante el Database Seeding:', error.message || error.code || error);
    if (closeOnFinish) {
      try {
        await pool.end();
      } catch {
        // Ignorar error secundario al cerrar pool
      }
      if (exitOnFinish) process.exit(1);
    }
    throw error;
  }
};

const isDirectExecution =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectExecution) {
  runSeed();
}

