
# Multi-stage Dockerfile para o Frontend React/Vite

# Stage 1: Build
FROM node:20-alpine AS build

WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json ./

# Instalar dependências
RUN npm ci

# Copiar código fonte
COPY . .

# Construir a aplicação para produção
RUN npm run build

# Stage 2: Production
FROM node:20-alpine

WORKDIR /app

# Instalar o 'serve' para servir os arquivos estáticos
RUN npm install -g serve

# Copiar os arquivos construídos do stage de build
COPY --from=build /app/dist ./dist

# Expor a porta que o 'serve' usará
EXPOSE 5173

# Comando para servir a aplicação
CMD ["serve", "-s", "dist", "-l", "5173"]
