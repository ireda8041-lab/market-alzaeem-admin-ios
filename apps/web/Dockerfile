# =============================================
# Market Al Zaeem — Dockerfile (Multi-stage)
# =============================================
# Build:
#   docker build -t market-alzaeem:latest -f apps/web/Dockerfile apps/web
# Run:
#   docker run -p 3000:3000 --env-file .env market-alzaeem:latest
# =============================================

# ========== Stage 1: Base ==========
FROM node:22-alpine AS base

RUN apk add --no-cache libc6-compat openssl

# ========== Stage 2: Dependencies (production only) ==========
FROM base AS deps
WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm ci --only=production --ignore-scripts

# ========== Stage 3: Builder (full build) ==========
FROM base AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY prisma ./prisma

RUN npx prisma generate

COPY . .

ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL

ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ========== Stage 4: Production Runner ==========
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

COPY --from=builder /app/prisma ./prisma

COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

RUN mkdir -p ./public/uploads && chown -R nextjs:nodejs ./public/uploads

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

CMD ["node", "server.js"]
