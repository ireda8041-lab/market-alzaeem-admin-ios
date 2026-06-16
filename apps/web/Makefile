.PHONY: help install dev build test lint deploy backup

help:  ## عرض مساعدة الأوامر
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-15s\033[0m %s\n", $$1, $$2}'

install: ## تثبيت الاعتماديات
	npm ci

dev: ## تشغيل خادم التطوير
	npm run dev

build: ## بناء الإنتاج
	npm run build

test: ## تشغيل الاختبارات
	npm test

lint: ## تشغيل المدقق
	npm run lint

ws: ## تشغيل خادم WebSocket للتحديثات اللحظية
	npx tsx server/ws-server.ts

deploy: ## نشر الإنتاج (يتطلب وصول SSH)
	bash scripts/deploy.sh

backup: ## نسخ احتياطي لقاعدة البيانات
	bash scripts/backup-db.sh

docker-up: ## تشغيل خدمات Docker
	docker compose up -d

docker-down: ## إيقاف خدمات Docker
	docker compose down

docker-build: ## إعادة بناء صور Docker
	docker compose build --no-cache

logs: ## عرض السجلات
	docker compose logs -f

health: ## فحص صحة الخدمات
	curl -s http://localhost:3000/api/health | jq .

migrate: ## تشغيل ترحيلات Prisma
	npx prisma migrate deploy

studio: ## فتح Prisma Studio
	npx prisma studio

db-reset: ## إعادة تعيين قاعدة البيانات
	npx prisma migrate reset --force
