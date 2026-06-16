.PHONY: install dev build start migrate seed deploy logs restart stop clean

WEB_DIR = apps/web

install:
	cd $(WEB_DIR) && npm ci

dev:
	cd $(WEB_DIR) && npm run dev

build:
	cd $(WEB_DIR) && npx prisma generate && npm run build

start:
	pm2 start ecosystem.config.js && pm2 start $(WEB_DIR)/ecosystem.config.json

start-web:
	pm2 start $(WEB_DIR)/ecosystem.config.json

start-ws:
	pm2 start ecosystem.config.js

migrate:
	cd $(WEB_DIR) && npx prisma migrate deploy

seed:
	cd $(WEB_DIR) && npx prisma db seed

deploy:
	bash scripts/deploy.sh

logs-all:
	pm2 logs

logs-web:
	pm2 logs market-alzaeem

logs-ws:
	pm2 logs market-alzaeem-ws

restart:
	pm2 reload all --update-env

restart-web:
	pm2 reload $(WEB_DIR)/ecosystem.config.json --update-env

restart-ws:
	pm2 reload ecosystem.config.js --update-env

stop:
	pm2 stop all

stop-web:
	pm2 stop market-alzaeem

stop-ws:
	pm2 stop market-alzaeem-ws

status:
	pm2 status

monit:
	pm2 monit

clean:
	rm -rf $(WEB_DIR)/.next $(WEB_DIR)/node_modules

db-studio:
	cd $(WEB_DIR) && npx prisma studio

db-generate:
	cd $(WEB_DIR) && npx prisma generate

backup:
	bash scripts/backup-db.sh

nginx-test:
	sudo nginx -t

nginx-reload:
	sudo systemctl reload nginx

docker-build:
	docker compose build

docker-build-no-cache:
	docker compose build --no-cache

docker-up:
	docker compose up -d

docker-down:
	docker compose down

docker-logs:
	docker compose logs -f

docker-logs-ws:
	docker compose logs -f ws-server

docker-ps:
	docker compose ps

docker-restart:
	docker compose restart

docker-clean:
	docker compose down -v

docker-dev:
	docker compose -f docker-compose.yml -f docker-compose.override.yml up -d

docker-dev-build:
	docker compose -f docker-compose.yml -f docker-compose.override.yml up --build -d

docker-migrate:
	docker compose run --rm app npx prisma migrate deploy

docker-seed:
	docker compose run --rm app npx prisma db seed

docker-db-studio:
	docker compose run --rm -p 5555:5555 app npx prisma studio
