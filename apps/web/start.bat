@echo off
set DATABASE_URL=postgresql://postgres:postgres@localhost:5432/market_alzaeem
set JWT_ACCESS_SECRET=prod-access-secret-change-me
set JWT_REFRESH_SECRET=prod-refresh-secret-change-me
set NEXT_PUBLIC_APP_URL=http://localhost:3000
set NODE_ENV=production
node .next/standalone/server.js
