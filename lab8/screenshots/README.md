# Скриншоты Xano — 30.12.2026

Реальные снимки из браузера студента. У части изображений обрезаны посторонние вкладки браузера и панель задач; содержимое интерфейса и ответов не дорисовывалось. Формат WebP.

| Снимок | Что подтверждает |
|---|---|
| [01-studios-schema.webp](01-studios-schema.webp) | Структура studios |
| [02-equipment-schema.webp](02-equipment-schema.webp) | Структура equipment |
| [03-agent-result.webp](03-agent-result.webp) | Результат Workspace Agent (заявление агента) |
| [04-publish-confirmation.webp](04-publish-confirmation.webp) | Подтверждение публикации |
| [05-api-group.webp](05-api-group.webp) | API group, пять endpoint |
| [06-swagger.webp](06-swagger.webp) | Публичный Swagger |
| [07-studios-csv-import.webp](07-studios-csv-import.webp) | Предпросмотр импорта 10 студий |
| [08-get-bookings-before-repair.webp](08-get-bookings-before-repair.webp) | GET списка после импорта, до исправления studios_id |
| [09-get-booking-before-repair.webp](09-get-booking-before-repair.webp) | GET записи по ID до исправления studios_id |
| [10-get-filter-before-repair.webp](10-get-filter-before-repair.webp) | GET с фильтром planned до исправления studios_id |
| [11-bookings-relations.webp](11-bookings-relations.webp) | Десять броней, обе связи заполнены |
| [12-post.webp](12-post.webp) | POST: создана тестовая запись №11, HTTP 200 |
| [13-patch.webp](13-patch.webp) | PATCH: изменена запись №11, HTTP 200 |
| [14-delete.webp](14-delete.webp) | DELETE: удалена запись №11, HTTP 200 |
| [15-dashboard.webp](15-dashboard.webp) | Dashboard: 14 запросов, 0% ошибок и средняя задержка 57 мс |
| [16-studios-records.webp](16-studios-records.webp) | Таблица studios: 10 записей |
| [17-equipment-records.webp](17-equipment-records.webp) | Таблица equipment: 10 записей |
| [18-table-relationships.webp](18-table-relationships.webp) | Схема связей: bookings → studios и equipment |
| [19-post-function-stack.webp](19-post-function-stack.webp) | Function Stack POST: предусловия, проверка ссылок, создание записи и ответ |

GET-снимки сделаны до ручного исправления studios_id; исправленные связи видны на 11-bookings-relations.webp. Снимки POST/PATCH/DELETE относятся только к тестовой записи №11. Финальные снимки dashboard, заполненных studios и equipment, схемы связей и Function Stack приложены. Workspace по решению студента не переименован.
