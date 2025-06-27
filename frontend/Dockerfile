# Base stage
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./

# Development stage
# Instala todas as dependências e copia o código fonte
FROM base AS development
RUN npm ci
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev"]

# Build stage
# Cria a versão de produção otimizada
FROM base AS build
RUN npm ci
COPY . .
RUN npm run build

# Production stage
# Usa um servidor leve (serve) para entregar os arquivos de produção
FROM node:20-alpine AS production
WORKDIR /app
RUN npm install -g serve
COPY --from=build /app/dist ./dist
EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]