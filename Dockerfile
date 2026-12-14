FROM node:24-alpine AS base
RUN apk add --no-cache libc6-compat openssl && corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Runs migrations and scripts against the db
FROM base AS tools
COPY tools ./
RUN pnpm install --frozen-lockfile
ENV PATH=/app/node_modules/.bin:$PATH
COPY prisma.config.ts ./
COPY prisma prisma
COPY scripts scripts
# Also downloads the migration engine, the db network has no internet access
RUN prisma generate && prisma version
CMD ["prisma", "migrate", "deploy"]

FROM deps AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm exec prisma generate && pnpm build

FROM node:24-alpine AS app
RUN apk add --no-cache libc6-compat
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
