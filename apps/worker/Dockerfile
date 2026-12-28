FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/core/package.json ./packages/core/
COPY packages/db/package.json ./packages/db/
COPY apps/worker/package.json ./apps/worker/

RUN npm ci

COPY packages/core ./packages/core
COPY packages/db ./packages/db
COPY apps/worker ./apps/worker

RUN npm --workspace=@gestao3d/core run build \
  && npm --workspace=@gestao3d/db run build \
  && npm --workspace=@gestao3d/worker run build

ENV NODE_ENV=production
CMD ["npm", "--workspace=@gestao3d/worker", "run", "start"]
