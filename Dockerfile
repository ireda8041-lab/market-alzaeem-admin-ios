# ===== Builder Stage =====
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json ./package.json
COPY apps/web/package.json ./apps/web/package.json
COPY prisma ./prisma

RUN npm ci --omit=dev && npm run db:generate

# Copy source and build
COPY . .
RUN npm run build

# ===== Production Stage =====
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Install production dependencies only
COPY package.json ./package.json
COPY apps/web/package.json ./apps/web/package.json
RUN npm ci --omit=dev

# Copy built application
COPY --from=builder /app/apps/web/.next ./.next
COPY --from=builder /app/apps/web/public ./public
COPY --from=builder /app/apps/web/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/scripts ./scripts

# Non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs
USER nextjs

EXPOSE 3000

CMD ["npm", "run", "start"]