FROM node:26-alpine AS base
RUN apk add --no-cache libc6-compat
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
WORKDIR /app
COPY apps/web/package*.json ./
RUN npm ci && npm cache clean --force

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV WS_PORT=3001
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=deps /app/node_modules ./node_modules
COPY apps/web/server ./server
COPY apps/web/lib ./lib
COPY apps/web/tsconfig.json ./

USER nextjs
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider "http://localhost:3001" || exit 1

CMD ["node", "--import", "./node_modules/tsx/dist/register.mjs", "server/ws-server.ts"]
