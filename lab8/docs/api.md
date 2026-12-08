# Реализация API в Xano

API group: **Smirnov / СДП УИР 241**. Таблица: **smirnov_241_bookings**.

| Method | Path (в группе API) | Inputs / Function Stack | Ответ |
|---|---|---|---|
| GET | /smirnov_241_bookings | Optional query status; Query All Records; добавлять фильтр только если статус передан | 200: {status: ok, data: [...]} |
| GET | /smirnov_241_bookings/{id} | id integer path; Get Record by ID; проверка существования | 200 / 404 |
| POST | /smirnov_241_bookings | Body: title, studio_id, equipment_id, start_at, duration_hours, status, paid; проверка title, duration и references; Add Record | 201 (или 200 по настройке Xano) / 400 |
| PATCH | /smirnov_241_bookings/{id} | id path; optional body inputs; Get Record; проверка существования; Edit Record только переданных полей | 200 / 400 / 404 |
| DELETE | /smirnov_241_bookings/{id} | id path; Get Record; проверка существования; Delete Record | 200 / 404 |

## Важные детали Function Stack

1. **GET list:** вход status необязательный. Без него вернуть все записи; с ним — только записи с совпадающим статусом.
2. **GET by ID:** после Get Record by ID добавить проверку результата. Если записи нет, вернуть HTTP 404, а не пустой успешный ответ.
3. **POST:** title не пустой, duration_hours > 0; обе ссылки должны вести на существующие записи. После Add Record вернуть созданную запись.
4. **PATCH:** не передавайте отсутствующие поля в Edit Record как null. Обновлять нужно только те поля, которые пришли в body. Проверяйте изменённые ссылки.
5. **DELETE:** сначала получить запись и проверить существование, затем удалить её. Вернуть ID удалённой записи.

Для успешных ответов используйте согласованный JSON envelope:
- список: { "status": "ok", "data": [...] };
- одна запись: { "status": "ok", "data": { ... } };
- ошибка: { "status": "error", "message": "..." }.

## Сценарии проверки

| № | Запрос | Ожидаемый результат |
|---|---|---|
| 1 | GET /smirnov_241_bookings | 10 исходных броней |
| 2 | GET /smirnov_241_bookings?status=planned | 4 записи |
| 3 | GET /smirnov_241_bookings/1 | «Интервью для студсовета» |
| 4 | POST с валидным телом | Новая запись и новый ID |
| 5 | PATCH новой записи: {"status":"confirmed"} | Статус изменён |
| 6 | DELETE новой записи | deleted=true |
| 7 | GET удалённой записи | 404 |
| 8 | GET /smirnov_241_bookings/999999999 | 404 |
| 9 | POST с duration_hours=0 | 400 |
| 10 | POST с несуществующим studio_id | 400 |
| 11 | PATCH несуществующей записи | 404 |
| 12 | DELETE несуществующей записи | 404 |

Автоматический smoke test после создания API: node lab8/smoke-test.mjs. Установите XANO_API_BASE_URL в base URL API group. Подробная инструкция — xano-setup.md.

## Контракт

openapi.json — проект OpenAPI 3.0.3, предназначенный для сверки с фактически созданными endpoint. Это не автоматически сгенерированная документация Xano и не адрес работающего сервера. После реализации сравните Swagger с контрактом и обновите расхождения.

## Ограничения

API учебный, содержит только вымышленные данные. Авторизация и production-защита не входят в базовые требования лабораторной. Не использовать для хранения реальных персональных данных.
