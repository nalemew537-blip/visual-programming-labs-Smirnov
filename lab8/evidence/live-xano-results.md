# Протокол реальных запросов Xano — 30.12.2026

Источник: предоставленные студентом снимки браузера и Swagger. Ниже текстовая транскрипция видимых результатов, не машинный лог и не независимый сетевой запрос.

Swagger: https://x8ki-letl-twmt.n7.xano.io/api:hrxSLvtR

- GET /bookings: сначала [], после CSV — 10 объектов.
- GET /bookings/1: сначала ERROR_CODE_NOT_FOUND, после импорта — объект с title «Интервью для студсовета», id=1, equipment_id=1, studios_id=0, duration_hours=2, status=planned, paid=false.
- GET /bookings?status=planned: после импорта четыре записи с ID 1, 4, 7, 10.
- После ручного исправления studios_id таблица bookings содержит 10 строк, обе ссылки в каждой заполнены и отображают названия связанных записей.

## POST /bookings

Тело:
```json
{"title":"Проверка API","studios_id":1,"equipment_id":1,"start_at":1798790400000,"duration_hours":2,"status":"planned","paid":false}
```
HTTP 200, ответ (без системного created_at):
```json
{"id":11,"title":"Проверка API","studios_id":1,"equipment_id":1,"start_at":1798790400000,"duration_hours":2,"status":"planned","paid":false}
```

## PATCH /bookings/11

Фактически отправлен стандартный пример Swagger:
```json
{"title":"string","studios_id":0,"equipment_id":0,"start_at":0,"duration_hours":0,"status":"planned","paid":true}
```
HTTP 200, ответ (без created_at):
```json
{"id":11,"title":"string","studios_id":1,"equipment_id":1,"start_at":1798790400000,"duration_hours":2,"status":"planned","paid":true}
```
Изменение title и paid подтверждено. Повторный PATCH отправил тот же пример. Сценарий изменения status на confirmed не подтверждён.

## DELETE /bookings/11

HTTP 200:
```json
{"success":true,"message":"Booking deleted successfully","id":11}
```
Удаление тестовой записи подтверждено ответом. Повторный GET после удаления не показан.

## Снимки запросов

- [GET списка после импорта, до исправления studios_id](../screenshots/08-get-bookings-before-repair.webp)
- [GET записи по ID до исправления studios_id](../screenshots/09-get-booking-before-repair.webp)
- [GET с фильтром planned до исправления studios_id](../screenshots/10-get-filter-before-repair.webp)
- [Десять броней, обе связи заполнены](../screenshots/11-bookings-relations.webp)
- [POST: создана тестовая запись №11, HTTP 200](../screenshots/12-post.webp)
- [PATCH: изменена запись №11, HTTP 200](../screenshots/13-patch.webp)
- [DELETE: удалена запись №11, HTTP 200](../screenshots/14-delete.webp)

## Финальные снимки

- [Dashboard: 14 запросов, 0% ошибок и средняя задержка 57 мс](../screenshots/15-dashboard.webp)
- [Таблица studios: 10 записей](../screenshots/16-studios-records.webp)
- [Таблица equipment: 10 записей](../screenshots/17-equipment-records.webp)
- [Схема связей: bookings → studios и equipment](../screenshots/18-table-relationships.webp)
- [Function Stack POST: предусловия, проверка ссылок, создание записи и ответ](../screenshots/19-post-function-stack.webp)

Снимок Dashboard подтверждает отображаемые метрики на момент просмотра, но не заменяет проверку всех негативных сценариев.
