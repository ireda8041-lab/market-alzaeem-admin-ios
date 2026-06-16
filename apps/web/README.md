# Market Al Zaeem — Web Application

B2C & B2B E-Commerce + Retail Management System built with Next.js App Router.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (access/refresh tokens) + bcrypt
- **Validation:** Zod
- **Notifications:** Firebase Cloud Messaging (FCM)
- **Payments:** Tap / Moyasar
- **Uploads:** Cloudflare R2 (S3-compatible)
- **Caching:** Redis (optional)
- **Monitoring:** Sentry (optional)
- **AI:** OpenAI (product descriptions + sales insights)

## Getting Started

```bash
# Install dependencies
npm ci

# Set up environment variables
cp .env.example .env
# Edit .env with your values

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed sample data
npm run db:seed

# Start development server
npm run dev
```

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | ESLint |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed database |
| `npm run db:studio` | Prisma Studio GUI |

## Testing

```bash
npx vitest run
```

## Production Deployment

See `docs/deployment.md` for full Hostinger VPS deployment guide.

## Environment Variables

See `.env.example` for all required variables.
