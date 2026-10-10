# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
WORKDIR /app

# ---------------------------------------------------------------------------
# dev: usado pelo compose.yml (código montado por volume, recarga automática).
# ---------------------------------------------------------------------------
FROM base AS dev
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3333
CMD ["npm", "run", "dev"]

# ---------------------------------------------------------------------------
# build: compila o TypeScript para dist/.
# ---------------------------------------------------------------------------
FROM base AS build
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------------------------------------------------------------------------
# prod-deps: só as dependências de execução (sem devDependencies).
# ---------------------------------------------------------------------------
FROM base AS prod-deps
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---------------------------------------------------------------------------
# production: imagem final, enxuta e sem root.
# ---------------------------------------------------------------------------
FROM base AS production
ENV NODE_ENV=production \
    PORT=3333

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
# Necessários para rodar as migrations de dentro da imagem (npm run db:migrate).
COPY --chown=node:node .sequelizerc ./
COPY --chown=node:node config ./config
COPY --chown=node:node migrations ./migrations
COPY --chown=node:node seeders ./seeders

USER node

EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1

# node direto (sem npm): o SIGTERM do Docker chega ao processo e dispara o
# desligamento ordenado.
CMD ["node", "dist/server.js"]
