Проект: Приложение учёта доходов и расходов

Кратко
- Fullstack-приложение: backend на Node.js (Express), frontend — TypeScript + Webpack + AdminLTE.
- Docker-compose обеспечивает локальную разработку и запуск сервисов.

Структура (важное)
- backend/ — сервер (app.js, routes, controllers, models и т.д.)
- frontend/ — клиент (TypeScript, Webpack, стили, шаблоны)
- docker-compose.yml, docker-compose.dev.yml — конфигурации для Docker

Требования
- Node.js (16+ рекомендовано)
- npm или yarn
- Docker и docker-compose (опционально, для контейнерного запуска)

Установка и запуск (локально)
1) Backend
- Перейти в каталог backend:
  cd backend
- Установить зависимости:
  npm install
- Запустить сервер:
  node app.js

2) Frontend
- Перейти в каталог frontend:
  cd frontend
- Установить зависимости:
  npm install
- Запустить dev-сервер (Webpack):
  npm run start
- Собрать production-бандл:
  npm run build:prod

Запуск через Docker (рекомендуется для быстрого старта)
- Сборка и запуск всех сервисов:
  docker-compose up --build

Переменные окружения
- Используются .env-файлы в проектах. В frontend/.gitignore уже добавлен ".env" — файл не будет попадать в git. Если .env уже отслеживается, удалите из индекса: git rm --cached .env

Работа с git
- После переименования репозитория обновите origin:
  git remote set-url origin <репозиторий>

Полезные npm-скрипты (frontend)
- npm run start — dev-server (webpack serve)
- npm run build:dev — сборка в режиме разработки
- npm run build:prod — сборка для production

Примечания
- Убедитесь, что порты, указанные в docker-compose и конфиге backend, не конфликтуют с другими сервисами.
- Проект содержит папку buildcache/ — игнорируется в git.

Лицензия
- MIT

Контакты
- Инструкции по внесению изменений и запуску присутствуют в каждом подпроекте (backend/ и frontend/).
