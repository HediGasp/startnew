FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/core/package.json ./packages/core/
COPY packages/db/package.json ./packages/db/
COPY apps/web/package.json ./apps/web/

RUN npm ci

COPY packages/core ./packages/core
COPY packages/db ./packages/db
COPY apps/web ./apps/web

RUN npm --workspace=@gestao3d/core run build \
  && npm --workspace=@gestao3d/db run build \
  && npm --workspace=@gestao3d/web run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "--workspace=@gestao3d/web", "run", "start"]
