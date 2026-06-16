# Market Al Zaeem

A complete digital commerce and retail management platform for selling products to normal customers and wholesale/business clients.

## Architecture

```
market-alzaeem/
├── apps/
│   ├── web/                    # Next.js App Router (Dashboard + Landing Page + API)
│   └── mobile_workspace/       # Flutter Melos Monorepo (Customer + Admin Apps)
├── docs/
├── scripts/
│   ├── seed.ts                 # Database seeder
│   ├── deploy.sh               # Production deployment script
│   └── backup-db.sh            # PostgreSQL backup script
└── docker-compose.yml          # Docker development environment
```

## Tech Stack

- **Backend & Web**: Next.js 16, TypeScript, Tailwind CSS, Prisma, PostgreSQL
- **Mobile**: Flutter, Dart, Riverpod, Dio, Firebase Messaging
- **Auth**: JWT (Access + Refresh tokens), bcrypt
- **Notifications**: Firebase Cloud Messaging (FCM)
- **Deployment**: PM2, Nginx, Docker, Hostinger VPS

## Getting Started

### Prerequisites

- Node.js 22+
- PostgreSQL 16+
- npm 10+

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd market-alzaeem

# Install web dependencies
cd apps/web
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your database credentials

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# Seed the database
npx tsx ../../scripts/seed.ts

# Start development server
npm run dev
```

### Production Deployment

```bash
# Build
npm run build

# Start with PM2
pm2 start ecosystem.config.json
pm2 save
pm2 startup
```

## Test Accounts

| Role | Phone | Password |
|------|-------|----------|
| Super Admin | 0500000000 | 123456 |
| Branch Manager | 0500000001 | 123456 |
| Customer | 0500000003 | 123456 |
| B2B Customer | 0500000004 | 123456 |

## API Structure

- `/api/auth/*` - Authentication
- `/api/products/*` - Public product endpoints
- `/api/categories/*` - Public category endpoints
- `/api/cart/*` - Cart management
- `/api/orders/*` - Customer orders
- `/api/b2b/*` - B2B application
- `/api/admin/*` - Admin management endpoints
- `/api/settings/*` - System settings
- `/api/uploads/*` - File uploads

## Features

- B2C & B2B customer support
- Role-based access control (11 roles, 30+ permissions)
- Real-time order notifications via FCM
- Multi-branch inventory management
- Financial reporting & analytics
- Coupons & promotional offers
- Audit logging
- RTL Arabic-first design
- SEO-optimized landing page
- Mobile-responsive dashboard

## License

Proprietary - All rights reserved
