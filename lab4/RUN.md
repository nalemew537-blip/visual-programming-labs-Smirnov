# Запуск лабораторной №4 — n8n и Redis

## 1. Требования

- Docker Desktop с Docker Compose.
- Браузер.
- Доступ в интернет для workflow 05 (Cat Fact API).
- Проект из этого репозитория.

Используются закреплённые версии: n8n 2.49.5 и Redis 7.4.12. Данные n8n сохраняются в `state/`, файлы — в `data/`, данные Redis — в Docker volume `redis-data`.

## 2. Запуск

Открой PowerShell в корне репозитория:

```powershell
cd lab4
New-Item -ItemType Directory -Force state,data,evidence,screenshots | Out-Null
docker compose up -d
docker compose ps
docker compose exec n8n n8n --version
docker compose exec redis redis-cli PING
```

Ожидается n8n `2.49.5`, Redis `PONG`. Открой http://localhost:5678 и создай локальную учётную запись владельца при первом запуске.

## 3. Импорт восьми workflow

В n8n выбери Workflows → Import from File. Импортируй по одному JSON из `flows/`:

1. `flow-01-manual-set.json` — Manual Trigger → Set/Edit Fields → Code.
2. `flow-02-code.json` — JavaScript: массив, цикл, условие, объект.
3. `flow-03-if.json` — IF с примерами для True и False.
4. `flow-04-set.json` — Set/Edit Fields с topic, временем и payload.
5. `flow-05-http.json` — HTTP GET к Cat Fact API и JSON.
6. `flow-06-schedule.json` — Schedule Trigger раз в минуту.
7. `flow-09-redis.json` — Redis SET и GET.
8. `flow-10-redis.json` — Redis DELETE, GET и проверка отсутствия ключа.

В workflow 09 и 10 назначь Redis credentials:
- Host: `host.docker.internal`
- Port: `6379`
- Database: `0`
- Password: пусто
- SSL: выключено

Это соответствует адресу из методички. Порт 6379 опубликован для связи через host-gateway; не открывай Redis в публичный интернет и ограничь входящие подключения firewall.

## 4. Демонстрация

- Выполни 01–05 вручную и открой Output последнего узла.
- В 03 покажи обе ветки IF.
- Для 06 опубликуй workflow и дождись автоматического запуска по расписанию. Ручное нажатие Execute не подтверждает Schedule Trigger.
- Выполни 09, затем проверь `docker compose exec redis redis-cli GET smirnov`.
- Выполни 10, затем `docker compose exec redis redis-cli EXISTS smirnov`. Ожидается `0`.

## 5. Автоматическая проверка

В GitHub Actions workflow `Lab4 n8n runtime verification` выполняет:
- запуск n8n и Redis;
- создание временной учётной записи;
- импорт восьми workflow;
- запуск каждого workflow и проверку сохранённого статуса `success`;
- независимую проверку Redis GET и EXISTS;
- экспорт workflow из n8n;
- повторный импорт, публикацию Schedule Trigger и проверку автоматического срабатывания после перезапуска контейнера.

Локально можно повторить статическую проверку JSON/графов запуском `node lab4/check.cjs` только если n8n и Redis уже подняты и доступен Playwright. Скрипт выполняет реальные workflow в локальном n8n и не является чистым offline-тестом.

## 6. Скриншоты и Git

Сохраняй реальные снимки интерфейса в `screenshots/`, результаты запуска — в `evidence/`. Не добавляй токены, пароли и файлы credentials в Git.

Перед сдачей проверь `CHECKLIST.md` и `DEFENSE.md`.
