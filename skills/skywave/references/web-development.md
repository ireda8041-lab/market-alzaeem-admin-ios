# Web Development — Complete Reference

## Frontend Frameworks

### React / Next.js
- Use Next.js App Router for new projects (Pages Router for legacy)
- Server Components by default, Client Components when needed
- `use client` only when using hooks, event handlers, browser APIs
- Data fetching: Server Components (async), tanstack/react-query (client)
- Forms: React Hook Form + Zod/Valibot for validation
- Styling: Tailwind CSS + clsx/cn utility for conditional classes
- State: Zustand for global, TanStack Query for server, useState for local
- Metadata: `generateMetadata()` or `metadata` export
- Images: Next/Image with remote patterns config

### Vue / Nuxt
- Use Nuxt 3 for new projects
- Composition API with `<script setup>`
- Auto-imports for components, composables
- Data: `useFetch`, `useAsyncData`, Pinia store
- Middleware for route protection
- Modules: Tailwind, Image, Auth, SEO

### Svelte / SvelteKit
- SvelteKit for full-stack apps
- Forms with `use:enhance` for progressive enhancement
- Stores for state, $state rune (Svelte 5)
- Layouts, load functions, server routes

---

## Backend Patterns

### REST API
- Version endpoints (`/api/v1/`)
- Consistent error format: `{ error: { code, message, details } }`
- Status codes: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 422 Validation, 429 Rate Limited, 500 Server Error
- Pagination: cursor-based for lists, page-based for search
- Filtering: query params with consistent naming
- Rate limiting: Redis-based sliding window

### GraphQL
- Query-first design, mutations for writes
- DataLoader for N+1 prevention
- Input validation at resolver level
- Subscriptions for real-time data

### Auth Patterns
- NextAuth/Auth.js for Next.js
- Supabase Auth for BaaS projects
- Clerk for managed auth
- Firebase Auth for Google ecosystem
- JWT with refresh token rotation
- RBAC with middleware/guard checks

---

## Database Patterns

### PostgreSQL
- Prisma or Drizzle for ORM
- Indexes on foreign keys and queried columns
- Connection pooling (PgBouncer, Supabase pooler)
- Migrations in source control
- Prepared statements to prevent injection

### MongoDB
- Mongoose schemas with validation
- Compound indexes for query patterns
- Aggregation pipeline for complex queries
- 16MB document size limit awareness

### Redis
- Caching (TTL-based expiration)
- Session store
- Rate limiting counters
- Pub/Sub for real-time
- Queue management (Bull, BullMQ)

---

## DevOps

### Docker
- Multi-stage builds for small images
- .dockerignore to exclude node_modules
- Non-root user for security
- HEALTHCHECK instruction
- Docker Compose for local dev

### CI/CD
- GitHub Actions: lint → test → build → deploy
- Environment-based config (.env files)
- Preview deployments for PRs
- Database migrations in CI
- Health checks after deploy
- Rollback strategy documented

### Hosting
- Vercel (Next.js, static sites)
- Netlify (static, serverless)
- Cloudflare Pages/Workers (edge)
- Railway/Render (full-stack)
- Self-hosted: Docker + Nginx + Postgres
