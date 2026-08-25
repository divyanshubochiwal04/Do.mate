# Multi-Stage Production Dockerfile for Do.mate API
FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@11.10.0 --activate
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

# Stage 1: Dependency Installation & Monorepo Build
FROM base AS builder
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api

# Install dependencies and build shared packages + API
RUN pnpm install --frozen-lockfile
RUN pnpm --filter "@domate/*" build
RUN pnpm --filter @domate/api db:generate
RUN pnpm --filter @domate/api build

# Stage 2: Production Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000
ENV HOST=0.0.0.0

RUN apk add --no-cache curl openssl
RUN corepack enable && corepack prepare pnpm@11.10.0 --activate

# Non-root security user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 domate

COPY --from=builder --chown=domate:nodejs /app/package.json ./package.json
COPY --from=builder --chown=domate:nodejs /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder --chown=domate:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=domate:nodejs /app/packages ./packages
COPY --from=builder --chown=domate:nodejs /app/apps/api ./apps/api

USER domate

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4000/api/v1/health/live || exit 1

CMD ["node", "apps/api/dist/main.js"]
