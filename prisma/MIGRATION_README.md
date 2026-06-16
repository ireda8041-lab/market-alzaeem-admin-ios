# Market Al Zaeem — Database Schema v2 Migration

## 🚀 Quick Start

```bash
# 1. Backup database (CRITICAL)
pg_dump -h HOST -U USER DB_NAME > backup_$(date +%Y%m%d_%H%M%S).sql

# 2. Run migration
npm run db:migrate

# 3. Clean data
npm run db:clean

# 4. Migrate v1 data to v2
SKIP_BACKUP_CONFIRM=true npm run db:migrate-data

# 5. Validate migration
npm run db:validate

# 6. Seed fresh data
npm run db:seed
```

## 📁 Files Created

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | v2 schema with Decimal, soft deletes, join tables |
| `prisma/migrations/20260616000000_v2_init/migration.sql` | Full migration SQL |
| `prisma/scripts/clean-data.ts` | Data cleaning and normalization |
| `prisma/scripts/migrate-v1-to-v2.ts` | One-time data migration |
| `prisma/scripts/validate-migration.ts` | Post-migration validation |
| `prisma/scripts/rollback.ts` | Emergency rollback script |
| `lib/prisma.ts` | Updated with middleware |
| `lib/decimal.ts` | Decimal helper utilities |
| `lib/validations.ts` | Updated Zod schemas |
| `lib/coupon.ts` | Updated coupon validation |

## 🔑 Key Changes

### Types & Precision
- **Float → Decimal(12,2)**: All monetary fields now use precise decimal
- **Phone**: Added `normalizedPhone` in E.164 format (+20..)
- **Token**: `refreshToken` → `refreshTokenHash` (hashed)

### New Tables
- `CouponProduct` / `CouponCategory`: Join tables for coupon restrictions
- `DeliveryZoneArea`: Normalized delivery area fees
- `ProductUnit`: Unit of measure with conversion factor
- `BlogCategory`: FK-based blog categorization

### Soft Delete Pattern
- Added `deletedAt DateTime?` and `isDeleted Boolean @default(false)` to all models
- Middleware automatically filters soft-deleted records

### Stock Management
- Removed `Product.stock` (denormalized field)
- Stock computed from `InventoryItem` sum via aggregation

## ⚠️ Rollback

```bash
# Only if migration fails and data loss is acceptable
FORCE_ROLLBACK=true npm run db:rollback
```

## 📊 Validation Checklist

- [ ] All monetary fields are DECIMAL(12,2)
- [ ] No negative balances
- [ ] Phone numbers normalized
- [ ] No orphaned FK records
- [ ] Coupon join tables populated
- [ ] Inventory aggregates correct