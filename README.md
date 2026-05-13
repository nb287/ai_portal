# AI Portal — Портал поддержки с AI-помощником

Веб-приложение для ~600 пользователей с AI-чатом (ChadGPT), системой заявок (Freshdesk), админ-панелью и управлением организациями.

## Стек

- **Next.js 14** (App Router) + TypeScript
- **Prisma** ORM (SQLite для dev / PostgreSQL для prod)
- **NextAuth.js** — аутентификация
- **Tailwind CSS** — стилизация
- **ChadGPT API** — AI-помощник
- **Freshdesk API** — тикеты (опционально)

## Быстрый старт

```bash
# 1. Установить зависимости
npm install

# 2. Инициализировать базу данных
npx prisma db push

# 3. Заполнить тестовыми данными
npx tsx prisma/seed.ts

# 4. Запустить dev-сервер
npm run dev
```

Сервер будет доступен по адресу **http://localhost:3000**

### Тестовые учётные записи

| Роль          | Email              | Пароль    |
|---------------|--------------------|-----------|
| Администратор | admin@company.ru   | admin123  |
| Пользователь  | user@company.ru    | user123   |

## Структура

```
src/
├── app/
│   ├── api/          # API Routes (auth, chat, tickets, users, orgs, announcements)
│   ├── admin/        # Админ-панель (пользователи, организации, объявления, заявки)
│   ├── dashboard/    # Дашборд, AI-чат, список заявок
│   └── login/        # Страница входа
├── components/       # Sidebar и UI-компоненты
├── lib/              # Prisma, auth, chadgpt, freshdesk, rate-limit, utils
└── types/            # Расширения типов NextAuth
```

## Переменные окружения (.env)

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
CHADGPT_API_KEY="your-api-key"
CHADGPT_API_URL="https://api.chadgpt.ru/api/v1/chat"
FRESHDESK_DOMAIN="your-domain"
FRESHDESK_API_KEY="your-api-key"
```

## Функциональность

- **AI-чат** — диалог с AI-помощником для диагностики проблем
- **Заявки** — создание тикетов из чата с автоматической отправкой в Freshdesk
- **Админ-панель** — управление пользователями, организациями, объявлениями, просмотр всех заявок
- **Организации** — автоматическая привязка по домену email
- **Безопасность** — защита маршрутов, rate limiting, санитизация ввода
