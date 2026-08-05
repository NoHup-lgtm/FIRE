# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
WORKDIR /app

# ── deps ──────────────────────────────────────────────────────────────────────
FROM base AS deps
RUN apk add --no-cache libc6-compat openssl
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

# ── builder ───────────────────────────────────────────────────────────────────
FROM base AS builder
RUN apk add --no-cache openssl
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ARG DATABASE_URL=postgresql://placeholder:placeholder@placeholder:5432/placeholder
ENV DATABASE_URL=${DATABASE_URL}
RUN npm run build

# ── runner ────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# PORT é definido pelo Railway em runtime (geralmente 8080)
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# 1. Standalone output (contém server.js + node_modules mínimo)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

# 2. Static assets (necessário ficar em .next/static ao lado do server.js)
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# 3. public/ ao lado do server.js
RUN mkdir -p ./public

# 4. Prisma — arquivos necessários para migrate deploy em runtime
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts

# 5. node_modules completo sobreposto ao mínimo do standalone
#    (necessário para prisma CLI + tsx rodarem o migrate)
COPY --from=builder /app/node_modules ./node_modules

# 6. Script de start com logging
COPY --from=builder /app/start.sh ./start.sh
RUN chmod +x ./start.sh && chown nextjs:nodejs ./start.sh

USER nextjs

EXPOSE 3000

CMD ["./start.sh"]
