# Guía de Despliegue e Infraestructura — HRMS

Esta guía detalla los procedimientos paso a paso para desplegar el **Sistema Integral de Gestión de Recursos Humanos y Operaciones (HRMS)** en dos escenarios:

1. **Escenario A — Despliegue On-Premise / VPS de Cliente con Docker Compose** (Stack autocontenido con volúmenes persistentes y proxy inverso HTTPS).
2. **Escenario B — Despliegue en la Nube (Cloud Managed) para Producción, Demo o Portafolio** (PostgreSQL en **Neon / Supabase**, Backend en **Render** y Frontend en **Vercel**).

---

## Escenario A: Despliegue On-Premise / VPS con Docker Compose

Este escenario levanta los 3 servicios (`db` con PostgreSQL 17, `backend` con Node.js 20 Alpine y `frontend` con Nginx Alpine) conectados a través de la red privada `hrms_network` y respaldados por dos volúmenes persistentes (`postgres_data` y `uploads_data`).

### 1. Prerrequisitos en el Servidor / VPS

- Sistema operativo Linux (Ubuntu 22.04/24.04 LTS o Debian 12 recomendados) o Windows/macOS con Docker Desktop.
- **Docker Engine** (`v24+`) y **Docker Compose Plugin** (`v2+`).
- **Git** instalado.

### 2. Clonar el Repositorio y Configurar Variables de Entorno

```bash
git clone https://github.com/ChristianCoC/chris_dev_hrms.git
cd chris_dev_hrms

# Crear el archivo .env raíz a partir de la plantilla de Docker
cp .env.docker.example .env
```

Edita el archivo `.env` con tus credenciales reales de producción:

- `DB_PASSWORD`: Contraseña segura para PostgreSQL.
- `JWT_SECRET`: Cadena aleatoria criptográfica de **al menos 32 caracteres** (obligatorio cuando `NODE_ENV=production`).
- `FRONTEND_URL`: Dominio público o IP del frontend (ej. `https://hrms.tuempresa.com,http://localhost:8080`).
- `VITE_API_URL`: URL pública donde el navegador alcanzará al backend (ej. `https://api.hrms.tuempresa.com` o `http://localhost:3000`).
- `ADMIN_EMAIL` y `ADMIN_PASSWORD`: Credenciales iniciales del Administrador raíz.

### 3. Construir y Levantar los Contenedores

Ejecuta un único comando para compilar las imágenes multi-stage, iniciar PostgreSQL, esperar a que el healthcheck (`pg_isready`) esté saludable, ejecutar automáticamente el seeding idempotente (`node database/seed.js`) y levantar la API y Nginx:

```bash
docker compose up -d --build
```

Para verificar el estado de los contenedores y revisar los logs de inicialización:

```bash
docker compose ps
docker compose logs -f backend
```

### 4. Poblar Datos de Demostración (Opcional)

El contenedor `backend` ya ejecuta automáticamente `npm run seed` (creando los 4 roles jerárquicos y el Administrador raíz) cada vez que arranca. Si además deseas cargar los **3 colaboradores de demostración, sus turnos semanales y el comunicado de bienvenida** en el contenedor en ejecución:

```bash
docker exec -it hrms_backend npm run seed:demo
```

### 5. Verificación del Endpoint de Salud (`/api/health`)

Comprueba que el backend y PostgreSQL respondan correctamente:

```bash
curl http://localhost:3000/api/health
```

Respuesta esperada (`HTTP 200 OK`):

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-11-28T10:00:00.000Z",
  "argentinaTimestamp": "28/11/2026, 07:00:00",
  "timezone": "America/Argentina/Buenos_Aires",
  "environment": "production",
  "uptime": 42.15
}
```

### 6. Configuración de HTTPS con Proxy Inverso (Nginx / Caddy en Host)

En un VPS productivo, se recomienda colocar un proxy inverso con certificado SSL/TLS (Let's Encrypt) delante de los contenedores:

**Ejemplo con Nginx + Certbot en el host:**

```nginx
# Frontend SPA (https://hrms.tuempresa.com -> contenedor frontend en puerto 8080)
server {
    listen 80;
    server_name hrms.tuempresa.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Backend API (https://api.hrms.tuempresa.com -> contenedor backend en puerto 3000)
server {
    listen 80;
    server_name api.hrms.tuempresa.com;

    client_max_body_size 6M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Luego activa HTTPS automáticamente con Certbot:

```bash
sudo certbot --nginx -d hrms.tuempresa.com -d api.hrms.tuempresa.com
```

---

## Escenario B: Despliegue en la Nube para Demo / Portafolio (Neon/Supabase + Render + Vercel)

Este flujo permite publicar el proyecto en la nube utilizando capas gratuitas o gestionadas con despliegue continuo desde GitHub.

### Paso 1: Base de Datos PostgreSQL en Neon o Supabase

1. Crea una cuenta en [Neon.tech](https://neon.tech/) o [Supabase](https://supabase.com/) y aprovisiona un nuevo proyecto PostgreSQL (versión 15 o 17).
2. Obtén los parámetros de conexión de tu instancia:
   - `DB_HOST`: Host del servidor (ej. `ep-cool-cloud-123456.us-east-2.aws.neon.tech`).
   - `DB_PORT`: `5432`
   - `DB_NAME`: Nombre de la base de datos (ej. `neondb` o `postgres`).
   - `DB_USER`: Usuario de la base.
   - `DB_PASSWORD`: Contraseña asignada.
   - `DB_SSL`: `true` (obligatorio para conexiones remotas en Neon/Supabase).

### Paso 2: Desplegar el Backend en Render

1. Ingresa a [Render.com](https://render.com/) y selecciona **New +** -> **Web Service**.
2. Conecta tu repositorio de GitHub `chris_dev_hrms`.
3. Configura los parámetros del servicio:
   - **Root Directory**: `backend`
   - **Runtime**: `Node` (o `Docker` si prefieres usar `backend/Dockerfile`)
   - **Build Command**: `npm install`
   - **Start Command**: `node database/seed.js && node src/server.js`
   - **Health Check Path**: `/api/health`
4. En la pestaña **Environment**, agrega las siguientes variables de entorno:
   - `NODE_ENV`: `production`
   - `PORT`: `3000`
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (con los datos del Paso 1)
   - `DB_SSL`: `true`
   - `JWT_SECRET`: Un secreto seguro de **32 o más caracteres** (ej. generado con `openssl rand -hex 32`).
   - `JWT_EXPIRES_IN`: `2h`
   - `FRONTEND_URL`: La URL de tu proyecto en Vercel (ej. `https://chris-dev-hrms.vercel.app`).
   - `ADMIN_FIRST_NAME`: `Admin`
   - `ADMIN_LAST_NAME`: `Principal`
   - `ADMIN_EMAIL`: `admin@empresa.com`
   - `ADMIN_PASSWORD`: `Admin1234!`
   - `ADMIN_DNI`: `10000000`
   - `ADMIN_FILE_NUMBER`: `1001`
5. *(Opcional — Datos de Demostración)*: Si deseas poblar los 3 usuarios de demostración y sus turnos semanales, abre la pestaña **Shell** en Render (o cambia temporalmente el comando de inicio) y ejecuta:
   ```bash
   npm run seed:demo
   ```

### Paso 3: Publicar el Frontend en Vercel

1. Ingresa a [Vercel.com](https://vercel.com/) y selecciona **Add New...** -> **Project**.
2. Importa el repositorio `chris_dev_hrms`.
3. Configura el proyecto:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. En **Environment Variables**, define:
   - `VITE_API_URL`: La URL pública de tu servicio Backend en Render sin barra final (ej. `https://chris-dev-hrms-api.onrender.com`).
5. Para que React Router maneje las rutas directas (`/inicio`, `/turnos`, `/perfil`) al recargar la página en Vercel, puedes incluir un archivo `vercel.json` en `frontend/` con `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` (o desplegar la imagen `frontend/Dockerfile` que ya incluye esta regla en `frontend/nginx.conf`).
6. Haz clic en **Deploy** y verifica que la URL de Vercel esté incluida en la variable `FRONTEND_URL` del backend en Render.
