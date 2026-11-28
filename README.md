# HRMS — Sistema Integral de Gestión de Recursos Humanos y Operaciones

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-19.x-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2F17-4169E1?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-171_Passing-10B981)

## 1. Descripción Ejecutiva y Stack Tecnológico

**HRMS (Human Resource Management System)** es una plataforma web corporativa full-stack diseñada para centralizar la operación diaria de Recursos Humanos, la planificación horaria de turnos laborales, la gestión de solicitudes con respaldos documentales, la administración confidencial de legajos disciplinarios y la trazabilidad mediante auditoría inmutable.

La aplicación implementa un modelo estricto de **Control de Acceso Basado en Roles Jerárquicos (RBAC de 4 niveles)** tanto en la interfaz de usuario como en cada capa del backend, garantizando que ningún usuario pueda escalar privilegios ni operar sobre colaboradores de igual o mayor rango jerárquico.

### Stack Tecnológico

| Capa | Tecnologías y Herramientas |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router DOM 7, Lucide Icons (`lucide-react`), generación de reportes PDF con `jsPDF` y `jspdf-autotable`. |
| **Backend** | Node.js (ES Modules), Express 5, Autenticación `jsonwebtoken` (JWT), hashing criptográfico con `bcrypt`, cabeceras HTTP seguras con `helmet`, mitigación de fuerza bruta con `express-rate-limit`, carga privada de archivos con `multer` y notificaciones por correo con `nodemailer` (Ethereal / SMTP). |
| **Base de Datos** | PostgreSQL (15 / 17) con pool de conexiones transaccional (`pg`), integridad referencial, restricciones `CHECK`/`UNIQUE` y contenedorización mediante Docker Compose (`docker-compose.yml`). |
| **Testing & QA** | Suite de pruebas unitarias y de controladores en Node.js Test Runner (compatible con flujos Jest / Supertest), con **171 pruebas automatizadas distribuidas en 36 suites**. |

---

## 2. Arquitectura y Estructura del Repositorio

El proyecto sigue una arquitectura modular separada en dos aplicaciones desacopladas (`backend/` y `frontend/`), comunicadas a través de una API RESTful JSON autenticada con tokens Bearer JWT:

```text
chris_dev_hrms/
├── docker-compose.yml                 # Orquestación completa (db + backend + frontend) en red privada
├── .env.docker.example                # Plantilla de variables para levantar el stack con Docker Compose
├── DEPLOY.md                          # Guía detallada de despliegue On-Premise (Docker) y Cloud (Render/Vercel)
├── .gitignore                         # Reglas globales de exclusión de secretos, builds y adjuntos
├── README.md                          # Documentación técnica principal del repositorio
│
├── backend/                           # API RESTful Node.js + Express
│   ├── Dockerfile                     # Imagen de producción Node 20 Alpine (usuario no-root)
│   ├── .dockerignore                  # Exclusión de archivos de test, secretos y node_modules
│   ├── .env.example                   # Plantilla documentada de variables de entorno del servidor
│   ├── package.json                   # Dependencias, scripts de arranque, testing y seeding
│   ├── database/
│   │   ├── init.sql                   # Definición DDL completa del esquema relacional PostgreSQL
│   │   ├── setup.js                   # Utilidad de inicialización de esquema SQL
│   │   └── seed.js                    # Script idempotente de seeding (Roles + Admin raíz + modo --demo)
│   ├── uploads/
│   │   └── requests/                  # Almacenamiento privado en disco para adjuntos de solicitudes
│   ├── src/
│   │   ├── server.js                  # Punto de entrada HTTP, Helmet, CORS estricto, Rate Limiters y rutas
│   │   ├── config/
│   │   │   ├── db.js                  # Pool de conexiones PostgreSQL, transacciones y migraciones seguras
│   │   │   └── env.js                 # Validación estricta de variables críticas y fortaleza de JWT_SECRET
│   │   ├── controllers/               # Lógica de negocio y validaciones RBAC por dominio
│   │   │   ├── authController.js      # Registro, activación de cuenta y recuperación de contraseña
│   │   │   ├── loginController.js     # Autenticación de credenciales y emisión de JWT
│   │   │   ├── userController.js      # Perfil propio (/me), cambio de clave, alta e invitación de personal
│   │   │   ├── employeeController.js  # Nómina, estadísticas, edición de legajo RRHH y baja lógica
│   │   │   ├── shiftController.js     # Planificación, consulta y eliminación jerárquica de turnos
│   │   │   ├── requestController.js   # Solicitudes operativas y descarga protegida de archivos adjuntos
│   │   │   ├── disciplinaryController.js # Legajo disciplinario y notificaciones automáticas
│   │   │   ├── claimController.js     # Radicación y resolución inmutable de reclamos laborales
│   │   │   ├── notificationController.js # Bandeja de notificaciones y comunicados institucionales
│   │   │   └── auditController.js     # Consulta paginada y filtrada de registros de auditoría
│   │   ├── middlewares/
│   │   │   ├── authMiddleware.js      # Verificación de firma y vigencia de token Bearer JWT
│   │   │   ├── roleMiddleware.js      # Autorización por lista de role_id permitidos
│   │   │   ├── rateLimiter.js         # Limitadores de tasa general (/api) y estricto (/api/auth)
│   │   │   ├── uploadMiddleware.js    # Validación doble (MIME + extensión) y UUID en subida de adjuntos
│   │   │   └── errorHandler.js        # Manejador global de errores sin exposición de trazas en producción
│   │   ├── routes/                    # Definición de endpoints Express por módulo
│   │   ├── services/
│   │   │   ├── auditService.js        # Persistencia de eventos críticos en la tabla audit_logs
│   │   │   └── emailService.js        # Envío de invitaciones y recuperación de clave
│   │   └── utils/
│   │       └── requestUtils.js        # Sanitización de cadenas y extracción segura de IP cliente
│   └── tests/                         # 171 pruebas unitarias (controladores, middlewares, seeding y hardening)
│
└── frontend/                          # SPA en React 19 + Vite + Tailwind CSS 4
    ├── Dockerfile                     # Multi-stage build (Node 20 Builder -> Nginx Alpine Production)
    ├── nginx.conf                     # Configuración SPA (try_files), compresión Gzip y caché de activos
    ├── .dockerignore                  # Exclusión de node_modules, dist y .env
    ├── .env.example                   # Plantilla de configuración de VITE_API_URL
    ├── package.json                   # Scripts de desarrollo y compilación productiva
    ├── vite.config.js                 # Configuración de Vite y proxy local hacia el backend
    └── src/
        ├── App.jsx                    # Enrutador principal y protección de rutas por rol
        ├── main.jsx                   # Punto de montaje de React y proveedores de contexto
        ├── api/
        │   └── client.js              # Cliente HTTP centralizado con inyección de JWT y manejo de 401
        ├── context/
        │   └── AuthContext.jsx        # Estado global de sesión, usuario autenticado y helpers RBAC
        ├── components/
        │   ├── Navbar.jsx             # Barra de navegación superior responsiva con acceso a /perfil
        │   ├── NotificationDropdown.jsx # Centro de notificaciones en tiempo real y emisor de comunicados
        │   ├── ProtectedRoute.jsx     # Guardián de rutas autenticadas y restricción por roles
        │   ├── ErrorBoundary.jsx      # Captura de errores de renderizado en interfaz
        │   └── ui/                    # Componentes reutilizables (Modal, StatusBadge, EmptyState)
        ├── pages/
        │   ├── HomePage.jsx           # Panel de inicio adaptativo (/inicio) con KPIs y próximos turnos
        │   ├── ProfilePage.jsx        # Ficha institucional de solo lectura y cambio de contraseña (/perfil)
        │   ├── LoginPage.jsx          # Inicio de sesión institucional
        │   ├── ActivateAccountPage.jsx # Activación de cuenta para nuevos colaboradores invitados
        │   ├── ForgotPasswordPage.jsx # Solicitud de enlace de recuperación de clave
        │   ├── ResetPasswordPage.jsx  # Restablecimiento de clave mediante token
        │   ├── ShiftsPage.jsx         # Grilla semanal de turnos (vista matriz y personal) + exportación PDF
        │   ├── RequestsPage.jsx       # Gestión de solicitudes operativas con subida/descarga de adjuntos
        │   ├── MyDisciplinaryPage.jsx # Consulta privada del legajo disciplinario propio (/mi-legajo)
        │   ├── ClaimsPage.jsx         # Gestión y resolución de reclamos internos (/reclamos y /claims)
        │   ├── EmployeesPage.jsx      # Directorio de personal, onboarding, bajas y legajos (/empleados)
        │   └── AuditLogsPage.jsx      # Visor de auditoría del sistema (/audit-logs)
        ├── services/                  # Capa de servicios que consume los endpoints del backend
        └── utils/
            └── shiftExportPdf.js      # Generador de reportes PDF de horarios (personal y matriz semanal)
```

---

## 3. Modelo de Seguridad Jerárquica (RBAC en 4 Niveles)

El sistema clasifica a todos los usuarios en 4 niveles jerárquicos almacenados en la tabla `roles`:

1. **`role_id = 1` — Administrador** (Nivel 1 - Máxima autoridad)
2. **`role_id = 2` — Recursos Humanos** (Nivel 2 - Gestión de capital humano)
3. **`role_id = 3` — Líder de Área** (Nivel 3 - Supervisión operativa)
4. **`role_id = 4` — Empleado** (Nivel 4 - Colaborador operativo)

### Matriz de Permisos por Módulo

| Módulo / Acción | 1. Administrador | 2. Recursos Humanos | 3. Líder de Área | 4. Empleado |
| :--- | :---: | :---: | :---: | :---: |
| **Personal y Roles** (`/empleados`) | Control total: alta, edición, reenvío de invitación y baja lógica sobre cualquier rol (`1, 2, 3, 4`). | Puede crear, editar y dar de baja **únicamente a roles inferiores (`3` y `4`)**. Bloqueado para editar/crear pares RRHH (`2`), Admins (`1`) o a sí mismo. | Sin acceso al módulo de administración de personal. | Sin acceso al módulo de administración de personal. |
| **Turnos y Horarios** (`/turnos`) | Visualiza y planifica cualquier tipo de jornada (`trabajo`, `franco`, `licencia`, `feriado`) para todos los usuarios. | Visualiza la matriz y planifica cualquier tipo de jornada **solo para roles inferiores (`3` y `4`)**. No puede auto-asignarse turnos. | Visualiza sus turnos y los de Empleados (`4`). Puede asignar **solo `trabajo` y `franco` a Empleados (`4`)**; bloqueado para asignar u ocultar `licencia` o `feriado`. | Visualiza y exporta en PDF **exclusivamente su propio cronograma semanal**. |
| **Solicitudes con Adjuntos** (`/solicitudes`) | Crea solicitudes propias, visualiza todas las de la empresa, descarga adjuntos y aprueba/rechaza solicitudes pendientes. | Crea solicitudes propias, visualiza todas las de la empresa, descarga adjuntos y aprueba/rechaza solicitudes pendientes. | Crea solicitudes propias y consulta el listado operativo. | Crea solicitudes propias con archivo adjunto (`.pdf`, `.jpg`, `.png`, `.webp`) y descarga únicamente sus propios adjuntos. |
| **Legajo Digital** (`/mi-legajo`) | Consulta su legajo y puede registrar/consultar sanciones sobre cualquier colaborador de menor rango. | Consulta su legajo y puede registrar/consultar sanciones **solo sobre colaboradores de menor jerarquía (`3` y `4`)**. | Consulta exclusivamente su propio legajo digital (`/mi-legajo`). | Consulta exclusivamente su propio legajo digital (`/mi-legajo`). |
| **Reclamos** (`/reclamos`) | Radica reclamos, visualiza todos los reclamos del sistema y resuelve aquellos en estado `pending` o `in_progress`. | Radica reclamos, visualiza todos los reclamos del sistema y resuelve aquellos en estado `pending` o `in_progress`. | Radica y visualiza únicamente sus propios reclamos. | Radica y visualiza únicamente sus propios reclamos. |
| **Comunicados** (`Notificaciones`) | Recibe avisos y emite comunicados institucionales a toda la empresa, por departamento o a un colaborador puntual. | Recibe avisos y emite comunicados institucionales a toda la empresa, por departamento o a un colaborador puntual. | Recibe y gestiona la lectura de sus notificaciones personales. | Recibe y gestiona la lectura de sus notificaciones personales. |
| **Auditoría** (`/audit-logs`) | Acceso completo al historial inmutable de eventos y trazabilidad IP. | Acceso completo al historial inmutable de eventos y trazabilidad IP. | Sin acceso. | Sin acceso. |

---

## 4. Módulos Funcionales

- **Pantalla de Inicio Adaptativa (`/inicio`)**: Destino principal post-login. Presenta saludo personalizado con rol, departamento y fecha actual; bloque de KPIs de gestión (Colaboradores Activos, Solicitudes Pendientes y Reclamos Abiertos para roles jerárquicos); tarjetas de **Mis Próximos Turnos (Hoy y Mañana)**; accesos rápidos y resumen de las últimas 3 solicitudes propias y últimos 3 comunicados recibidos.
- **Directorio de Personal y Onboarding (`/empleados`)**: Alta de colaboradores con generación automática de token de activación válido por 48 horas y envío de enlace por correo electrónico (`/activate`). Incluye filtros por búsqueda, departamento y rol, reenvío de invitación y baja lógica con bloqueo inmediato de inicio de sesión.
- **Grilla Semanal de Turnos (`/turnos`)**: Planificador semanal (Lunes a Domingo) con vista de Matriz General para líderes/gestores y vista de Mis Turnos Personales. Permite asignar horarios de entrada/salida, ubicación y notas, además de exportar tanto el cronograma individual como la grilla general a **PDF** mediante `jsPDF`.
- **Gestión de Solicitudes con Adjuntos Privados (`/solicitudes`)**: Registro de pedidos de indumentaria, licencias, materiales, herramientas u otros, permitiendo adjuntar comprobantes de hasta 5 MB validados por MIME y extensión real, almacenados con nombre UUID fuera de cualquier ruta pública estática.
- **Legajo Digital Confidencial (`/mi-legajo`)**: Registro e historial de llamados de atención, apercibimientos y suspensiones con cálculo de días acumulados, severidad y notificación directa automática al colaborador involucrado.
- **Sistema de Reclamos Inmutables (`/reclamos` / `/claims`)**: Canal formal para radicar reclamos con nivel de prioridad (`low`, `normal`, `high`). Una vez que un reclamo es dictaminado como `approved` o `rejected` por Administración o RRHH, queda sellado de forma inmutable.
- **Centro de Notificaciones y Comunicados**: Campana interactiva en la barra superior con contador de avisos no leídos, marcado individual o masivo de lectura y modal de emisión de comunicados segmentados (empresa completa, departamento o colaborador único).
- **Mi Perfil Institucional (`/perfil`)**: Accesible desde el bloque de usuario en la esquina superior derecha del `Navbar`. Muestra la ficha institucional completa en modo solo lectura (Avatar, Rol, DNI, Legajo, Departamento, Cargo, Correo y Fecha de ingreso) y un formulario seguro para actualizar la contraseña personal con auditoría automática (`USER_PASSWORD_CHANGED`).
- **Auditoría Centralizada (`/audit-logs`)**: Registro automático de todas las operaciones sensibles (creación/baja de usuarios, cambios de rol, resolución de reclamos/solicitudes, sanciones, cambios de turnos y contraseñas) almacenando valores anteriores, valores nuevos, autor e IP.

---

## 5. Guía de Instalación y Ejecución Local (Paso a Paso)

### Prerrequisitos

- **Node.js** `v20.x` o superior y **npm**.
- **Docker** y **Docker Compose** (o una instancia local de **PostgreSQL 15 / 17**).

### Paso 1: Clonar el repositorio

```bash
git clone https://github.com/ChristianCoC/chris_dev_hrms.git
cd chris_dev_hrms
```

### Paso 2: Configurar las variables de entorno

Crea los archivos `.env` para el backend y el frontend a partir de las plantillas `.env.example` incluidas en el repositorio:

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

> **Nota**: Revisa `backend/.env` y asegúrate de que `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` y `FRONTEND_URL` coincidan con tu entorno local (por defecto el contenedor de Docker expone PostgreSQL en el puerto `5433`).

### Paso 3: Levantar la base de datos PostgreSQL

Si utilizas Docker Compose, ejecuta desde la raíz del proyecto (puedes usar las variables definidas en `backend/.env`):

```bash
docker compose --env-file backend/.env up -d
```

Esto iniciará el contenedor `hrms_postgres` en el puerto `5433` y `hrms_pgadmin` en el puerto `5050`.

### Paso 4: Instalar dependencias

```bash
# Instalar dependencias del Backend
npm install --prefix backend

# Instalar dependencias del Frontend
npm install --prefix frontend
```

### Paso 5: Inicializar la base de datos y el Administrador Raíz (Seeding)

El backend incluye un script **100% idempotente** (`backend/database/seed.js`) que crea las tablas si no existen, inserta los 4 roles jerárquicos base y da de alta al usuario Administrador raíz configurado en `backend/.env`:

```bash
# Modo Producción / Limpio (Solo esquema, 4 roles base y Administrador raíz)
npm run seed --prefix backend
```

Si deseas poblar la base de datos con **datos de demostración** (3 colaboradores activos de RRHH, Líder y Empleado, turnos asignados para la semana actual y un comunicado de bienvenida):

```bash
# Modo Demostración (Ideal para pruebas locales, QA o revisión de portafolio)
npm run seed:demo --prefix backend
```

Credenciales iniciales por defecto tras ejecutar `seed:demo`:
- **Administrador Raíz**: `admin@empresa.com` / `Admin1234!`
- **Recursos Humanos**: `rrhh.demo@empresa.com` / `Demo1234!`
- **Líder de Área (Operaciones)**: `lider.demo@empresa.com` / `Demo1234!`
- **Empleado (Operaciones)**: `empleado.demo@empresa.com` / `Demo1234!`

### Paso 6: Iniciar la aplicación en modo desarrollo

Abre dos terminales desde la raíz del proyecto:

```bash
# Terminal 1: Servidor Backend (http://localhost:3000)
npm start --prefix backend
```

```bash
# Terminal 2: Aplicación Frontend con Vite (http://localhost:5173)
npm run dev --prefix frontend
```

Abre `http://localhost:5173` en tu navegador.

> 🚀 **¿Buscas desplegar el sistema completo con Docker Compose o publicarlo en la nube (Neon/Supabase + Render + Vercel)?**
> Consulta la **[Guía de Despliegue e Infraestructura (`DEPLOY.md`)](./DEPLOY.md)** para ver las instrucciones paso a paso.

---

## 6. Pruebas Automatizadas y Scripts Disponibles

### Tabla de Comandos

| Comando | Contexto | Descripción |
| :--- | :--- | :--- |
| `npm start --prefix backend` | Backend | Inicia el servidor Express en modo `--watch` sobre `src/server.js`. |
| `npm test --prefix backend` | Backend | Ejecuta la suite completa de pruebas unitarias (`tests/*.test.js`). |
| `npm run seed --prefix backend` | Backend | Inicializa esquema, roles jerárquicos y Administrador raíz de forma idempotente. |
| `npm run seed:demo --prefix backend` | Backend | Ejecuta el seeding base + 3 colaboradores demo, turnos semanales y comunicado. |
| `npm run dev --prefix frontend` | Frontend | Levanta el servidor de desarrollo de Vite con Hot Module Replacement (HMR). |
| `npm run build --prefix frontend` | Frontend | Genera el empaquetado optimizado de producción en `frontend/dist/`. |
| `npm run preview --prefix frontend` | Frontend | Sirve localmente la compilación productiva generada por Vite. |

### Cobertura de Pruebas Unitarias (`backend/tests/`)

La suite de pruebas verifica exhaustivamente la lógica de negocio y el blindaje de seguridad con **171 pruebas pasando en 36 suites**:

- **`authLogin.test.js` & `authController.test.js`**: Login, bloqueo de cuentas dadas de baja (`403`), activación de cuenta y recuperación de contraseña.
- **`authMiddleware.test.js` & `roleMiddleware.test.js`**: Validación de tokens JWT y control de acceso por rol.
- **`userController.test.js`**: Creación jerárquica de empleados, reenvío de invitaciones, obtención de ficha propia (`GET /api/users/me`) y cambio seguro de contraseña (`PATCH /api/users/me/password`) con registro en `audit_logs`.
- **`employeeController.test.js`**: Filtros de nómina, edición de datos de RRHH, protección jerárquica entre pares y baja lógica.
- **`shiftController.test.js`**: Asignación y eliminación de turnos respetando la jerarquía (bloqueo de auto-asignación en RRHH/Líder y protección de licencias/feriados).
- **`requestController.test.js`**: Ciclo de vida de solicitudes, inmutabilidad tras resolución y privacidad en la descarga de adjuntos.
- **`disciplinaryController.test.js`**: Registro de sanciones, prohibición de auto-sanción, validación de rango superior y confidencialidad del legajo.
- **`claimController.test.js`**: Radicación y cierre inmutable de reclamos.
- **`notificationController.test.js` & `auditService.test.js`**: Emisión de comunicados y registro de auditoría.
- **`seed.test.js` & `securityHardening.test.js`**: Idempotencia del script de seeding, validación estricta de variables de entorno (`validateEnv`), ocultamiento de trazas SQL en producción (`errorHandler`) y validación doble MIME/extensión de archivos.

---

## 7. Referencia Rápida de Endpoints de la API

Todas las rutas bajo `/api/*` cuentan con limitador de tasa general (`200 req / 15 min`), cabeceras `helmet` y validación CORS estricta.

### Autenticación (`/api/auth`) — *Rate limit estricto: 10 req / 15 min*

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Autentica credenciales y devuelve token Bearer JWT + datos básicos del usuario. | Público |
| `POST` | `/api/auth/activate` | Activa una cuenta invitada e instala la contraseña definitiva del colaborador. | Público (con token) |
| `POST` | `/api/auth/forgot-password` | Genera token temporal y envía enlace de recuperación por correo. | Público |
| `POST` | `/api/auth/reset-password` | Restablece la contraseña validando el token de recuperación. | Público (con token) |

### Perfil y Usuarios (`/api/users`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/me` | Obtiene la ficha institucional completa del usuario autenticado (`LEFT JOIN roles`). | Autenticado (`1, 2, 3, 4`) |
| `PATCH` | `/api/users/me/password` | Actualiza la contraseña propia validando la clave actual y audita `USER_PASSWORD_CHANGED`. | Autenticado (`1, 2, 3, 4`) |
| `GET` | `/api/users/profile` | Endpoint de verificación rápida de sesión para `AuthContext`. | Autenticado (`1, 2, 3, 4`) |
| `GET` | `/api/users` | Lista todos los usuarios registrados. | Admin (`1`), RRHH (`2`) |
| `PUT` | `/api/users/:id` | Actualiza nombre, apellido o rol de un usuario respetando jerarquía RBAC. | Admin (`1`), RRHH (`2`) |
| `DELETE` | `/api/users/:id` | Elimina físicamente un usuario (impide auto-eliminación). | Admin (`1`) |

### Personal / Colaboradores (`/api/employees`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employees` | Lista colaboradores con filtros por búsqueda, departamento y rol. | Admin (`1`), RRHH (`2`), Líder (`3`) |
| `GET` | `/api/employees/stats` | Obtiene métricas globales de personal, áreas y reclamos. | Admin (`1`), RRHH (`2`) |
| `POST` | `/api/employees` | Da de alta un nuevo colaborador y envía invitación de activación por email. | Admin (`1`), RRHH (`2` solo roles `3, 4`) |
| `POST` | `/api/employees/:id/resend-invitation` | Regenera token de 48h y reenvía correo a cuentas pendientes de activación. | Admin (`1`), RRHH (`2` solo roles `3, 4`) |
| `GET` | `/api/employees/:id` | Obtiene el detalle de un colaborador y sus estadísticas de reclamos. | Admin (`1`), RRHH (`2`) o Dueño |
| `PUT` / `PATCH` | `/api/employees/:id` | Actualiza datos de legajo RRHH (DNI, legajo, área, teléfono, ingreso, rol). | Admin (`1`), RRHH (`2` solo roles `3, 4`) |
| `PATCH` | `/api/employees/:id/deactivate` | Ejecuta la baja lógica (`is_active = false`) y registra `deactivation_date`. | Admin (`1`), RRHH (`2` solo roles `3, 4`) |

### Turnos y Horarios (`/api/shifts`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/shifts` | Consulta turnos por rango (`startDate`, `endDate`, `userId`, `department`) filtrados según jerarquía. | Autenticado (`1, 2, 3, 4`) |
| `POST` | `/api/shifts` | Asigna o actualiza de forma atómica (`UPSERT`) un turno laboral, franco, licencia o feriado. | Admin (`1`), RRHH (`2`), Líder (`3`) |
| `DELETE` | `/api/shifts/:id` | Elimina la asignación de un turno específico respetando permisos jerárquicos. | Admin (`1`), RRHH (`2`), Líder (`3`) |

### Solicitudes Operativas (`/api/requests`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/requests` | Crea una solicitud con archivo adjunto opcional (`multipart/form-data`, máx. 5 MB). | Autenticado (`1, 2, 3, 4`) |
| `GET` | `/api/requests/my` | Lista exclusivamente las solicitudes creadas por el usuario en sesión. | Autenticado (`1, 2, 3, 4`) |
| `GET` | `/api/requests` | Lista todas las solicitudes de la empresa con filtros por tipo, estado y búsqueda. | Admin (`1`), RRHH (`2`), Líder (`3`) |
| `GET` | `/api/requests/:id/attachment` | Descarga de forma autenticada el archivo adjunto de una solicitud. | Dueño, Admin (`1`), RRHH (`2`) |
| `PATCH` | `/api/requests/:id/status` | Aprueba o rechaza de forma inmutable una solicitud pendiente y notifica al autor. | Admin (`1`), RRHH (`2`), Líder (`3`) |

### Legajo Digital y Sanciones (`/api/disciplinary`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/disciplinary/my-records` | Consulta el historial disciplinario propio del colaborador autenticado. | Autenticado (`1, 2, 3, 4`) |
| `GET` | `/api/disciplinary/user/:userId` | Consulta el legajo disciplinario de un colaborador específico. | Dueño, Admin (`1`), RRHH (`2`) |
| `POST` | `/api/disciplinary` | Registra una sanción o llamado de atención sobre un subordinado de menor rango. | Admin (`1`), RRHH (`2`) |

### Reclamos (`/api/claims`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/claims` | Lista todos los reclamos (para Admin/RRHH) o solo los propios (para Líder/Empleado). | Autenticado (`1, 2, 3, 4`) |
| `POST` | `/api/claims` | Radica un nuevo reclamo interno con título, descripción y prioridad. | Autenticado (`1, 2, 3, 4`) |
| `PATCH` | `/api/claims/:id/resolve` | Actualiza o cierra (`approved` / `rejected`) un reclamo con notas de resolución. | Admin (`1`), RRHH (`2`) |

### Notificaciones y Comunicados (`/api/notifications`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Obtiene la bandeja de notificaciones y comunicados del usuario autenticado. | Autenticado (`1, 2, 3, 4`) |
| `PATCH` | `/api/notifications/:id/read` | Marca una notificación específica como leída. | Autenticado (`1, 2, 3, 4`) |
| `PATCH` | `/api/notifications/read-all` | Marca todas las notificaciones pendientes del usuario como leídas. | Autenticado (`1, 2, 3, 4`) |
| `POST` | `/api/notifications/announce` | Emite un comunicado institucional global, departamental o directo. | Admin (`1`), RRHH (`2`) |

### Auditoría y Estado del Sistema (`/api/audit-logs` & `/api/health`)

| Método | Ruta | Descripción | Roles Autorizados |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/audit-logs` | Consulta paginada de eventos de auditoría con filtro por acción y entidad. | Admin (`1`), RRHH (`2`) |
| `GET` | `/api/health` | Verifica estado operativo del servidor, conexión a PostgreSQL y zona horaria. | Público |
