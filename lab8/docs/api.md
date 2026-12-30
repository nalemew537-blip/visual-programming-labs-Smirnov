# Фактическая реализация API Xano

API group: Lab 8 - Smirnov. Таблица: bookings.  
[Swagger](https://x8ki-letl-twmt.n7.xano.io/api:hrxSLvtR). Base URL: https://x8ki-letl-twmt.n7.xano.io/api:hrxSLvtR

| Method | Path | Назначение | Фактический результат |
|---|---|---|---|
| GET | /bookings | Список, необязательный query status | JSON массив из 10 исходных броней; status=planned — 4 |
| GET | /bookings/{id} | integer path id | JSON объект; отсутствующая запись — ERROR_CODE_NOT_FOUND |
| POST | /bookings | title, studios_id, equipment_id, start_at, duration_hours, status, paid | HTTP 200 и созданный JSON объект id=11 |
| PATCH | /bookings/{id} | Изменение записи | HTTP 200, изменены title и paid |
| DELETE | /bookings/{id} | Удаление записи | HTTP 200, {"success":true,"message":"Booking deleted successfully","id":11} |

Function Stack реализован агентом Xano. По его отчёту реализованы проверки ссылок и 400/404; детали негативных сценариев не проверены независимо. PATCH в Swagger отправил стандартное тело с нулевыми значениями чисел, которые не перезаписали существующие числа. Проверка изменения paid подтверждена; корректность всех вариантов частичного обновления не установлена.

Подробные примеры: [протокол](../evidence/live-xano-results.md). Файлы openapi.json, Multi-Doc и smoke-test.mjs относятся к предварительному контракту (другие путь, имена полей и envelope). Не следует запускать прежний smoke-test против live без адаптации. Для защиты использовать опубликованный Swagger. Только вымышленные данные, не production.
