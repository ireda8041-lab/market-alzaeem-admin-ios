-- Full-text search for Product table
-- Run this after Prisma migrations during deployment

ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS search_vector tsvector;

CREATE INDEX IF NOT EXISTS "Product_search_vector_idx" ON "Product" USING GIN(search_vector);

CREATE OR REPLACE FUNCTION product_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW."shortDescription", '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW.description, '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(NEW.sku, '')), 'D') ||
    setweight(to_tsvector('simple', coalesce(NEW.barcode, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_product_search_vector ON "Product";
CREATE TRIGGER trg_product_search_vector
  BEFORE INSERT OR UPDATE OF "name", "shortDescription", "description", "sku", "barcode"
  ON "Product"
  FOR EACH ROW
  EXECUTE FUNCTION product_search_vector_update();

-- Backfill existing products
UPDATE "Product" SET search_vector =
  setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
  setweight(to_tsvector('simple', coalesce("shortDescription", '')), 'B') ||
  setweight(to_tsvector('simple', coalesce(description, '')), 'C') ||
  setweight(to_tsvector('simple', coalesce(sku, '')), 'D') ||
  setweight(to_tsvector('simple', coalesce(barcode, '')), 'D')
WHERE search_vector IS NULL;
