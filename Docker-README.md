# Docker Compose инструкции

## Быстрый старт

### Продакшн режим

```bash
# Запуск всех сервисов в продакшн режиме
docker-compose up -d

# Остановка всех сервисов
docker-compose down

# Пересборка и запуск
docker-compose up --build -d
```

### Режим разработки

```bash
# Запуск только backend и redis (frontend локально)
docker-compose -f docker-compose.dev.yml up -d

# Frontend запускается локально через webpack-dev-server
cd frontend
npm run start
```

## Сервисы

### Frontend (Port 9000)

- **URL**: http://localhost:9000
- **Технологии**: Webpack + TypeScript + SCSS
- **Контейнер**: Nginx для статических файлов

### Backend (Port 3000)

- **URL**: http://localhost:3000
- **Технологии**: Node.js + Express
- **База данных**: LowDB (файловая)
- **Кеш**: Redis

### Redis (Port 6379)

- **URL**: localhost:6379
- **Использование**: Кеширование сессий и данных

## Переменные окружения

Скопируйте `.env.example` в `.env` и настройте под свои нужды:

```bash
cp .env.example .env
```

### Доступные переменные:

- `FRONTEND_PORT` - порт frontend (по умолчанию 9000)
- `BACKEND_PORT` - порт backend (по умолчанию 3000)
- `REDIS_PORT` - порт Redis (по умолчанию 6379)
- `REDIS_URL` - URL для подключения к Redis
- `NODE_ENV` - режим работы приложения

## Полезные команды

```bash
# Просмотр логов всех сервисов
docker-compose logs -f

# Просмотр логов конкретного сервиса
docker-compose logs -f backend

# Остановка и удаление контейнеров с томами
docker-compose down -v

# Пересборка определенного сервиса
docker-compose build backend

# Запуск команды внутри контейнера
docker-compose exec backend sh

# Проверка статуса сервисов
docker-compose ps
```

## Решение проблем

### Порт уже занят

Если получаете ошибку "port already in use":

1. Проверьте, какой процесс использует порт: `netstat -ano | findstr :9000`
2. Остановите процесс или измените порт в `.env`

### Проблемы с сетью

```bash
# Пересоздание сети
docker network prune
docker-compose down
docker-compose up -d
```

### Очистка Docker

```bash
# Удаление неиспользуемых образов и контейнеров
docker system prune -a
```
