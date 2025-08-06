# auth-service/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Copiamos package.json (y lock si existe) para instalar deps
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

# Copiamos el resto del código
COPY . .

# El servicio escucha en el puerto 4000
EXPOSE 4000

# Variables vendrán desde --env-file o docker-compose
CMD ["npm", "start"]
