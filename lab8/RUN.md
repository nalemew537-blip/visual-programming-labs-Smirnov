# Лабораторная №8 — Xano

## Подготовленные материалы

- Три CSV: data/studios.csv, data/equipment.csv, data/bookings.csv — по 10 записей.
- data/seed.json — единый набор тех же данных.
- docs/model.md — модель трёх таблиц и двух Table Reference.
- docs/openapi.json — проект OpenAPI 3.0.3 для пяти CRUD endpoint.
- check.cjs — проверка данных, связей, статусов и OpenAPI.
- smoke-test.mjs — live smoke test реальных Xano endpoint после настройки.

## Порядок выполнения

1. Откройте docs/xano-setup.md и выполните шаги в Xano.
2. Создайте workspace lab8-smirnov-api, три таблицы и две Table Reference.
3. Импортируйте CSV строго в порядке: studios → equipment → bookings.
4. Создайте API group Smirnov / СДП УИР 241 и пять endpoint.
5. Пройдите проверки Run & Debug, откройте Swagger и сохраните реальные скриншоты.
6. Скопируйте base URL API group и запустите node lab8/smoke-test.mjs с переменной XANO_API_BASE_URL.
7. Внесите фактический URL Swagger и результаты live-тестов в docs/report.md.

## Автоматическая локальная проверка

Запуск: node lab8/check.cjs

Проверяет CSV/JSON, 10 записей в каждой таблице, уникальность ID, 20 внешних ссылок, типы значений, распределение статусов и пять операций в OpenAPI. Последний запуск 48173516211 прошёл 10/10 статических проверок. Затем mock smoke test выполнил 12/12 CRUD и негативных сценариев на локальном mock-сервере. Ни один из этих тестов не подключается к Xano.

## Документация

- https://www.xano.com/learn/importing-data/
- https://www.xano.com/learn/create-table-references-based-external-ids/
- https://www.xano.com/learn/building-api-endpoints
- https://www.xano.com/learn/xano-timestamps/
