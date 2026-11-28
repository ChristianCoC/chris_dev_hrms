FROM node:20-alpine

WORKDIR /app

# Copiar manifiestos de dependencias e instalar solo dependencias de producción
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copiar código fuente de la aplicación y scripts de base de datos
COPY src ./src
COPY database ./database

# Crear estructura de directorios para adjuntos y asignar permisos al usuario no-root (node)
RUN mkdir -p /app/uploads/requests && chown -R node:node /app

USER node

EXPOSE 3000

CMD ["node", "src/server.js"]
