# Лабораторная работа №8. Xano

**Студент:** Смирнов Арсений, СДП УИР 241.  
**Предметная область:** бронирование учебной медиастудии.  
**Тариф:** Free Plan.  
**API group:** Lab 8 - Smirnov.  
**Swagger и базовый URL:** https://x8ki-letl-twmt.n7.xano.io/api:hrxSLvtR

## Цель работы

Создать backend в Xano: модель данных с межтабличными связями, демонстрационные записи, CRUD API и документацию Swagger.

## Модель и реализация

30.12.2026 в существующем бесплатном workspace через Database созданы таблицы studios, equipment и bookings. Системные user и event_log не изменялись. В отличие от предварительной модели, имена таблиц не имеют префикса, поле category имеет тип Text, а ссылка на студию называется studios_id. Системные id и created_at созданы Xano.

| Таблица | Пользовательские поля |
|---|---|
| studios | name (Text), capacity (Integer), available (Boolean), location (Text) |
| equipment | name (Text), category (Text), hourly_rate (Decimal), available (Boolean) |
| bookings | title (Text), studios_id (Table Reference → studios), equipment_id (Table Reference → equipment), start_at (Timestamp), duration_hours (Integer), status (Enum), paid (Boolean) |

Enum status: planned, confirmed, completed. Связи bookings → studios и bookings → equipment имеют тип Table Reference. В каждой из десяти исходных броней заполнены обе ссылки на записи с ID 1–10. В интерфейсе bookings отображены названия обеих связанных записей. 

## Заполнение

Подготовлены CSV и JSON в [data](../data). Агент Xano сообщил о заполнении базы, однако реальные GET возвращали пустой массив. Повторный запрос агенту завершился ошибкой. Поэтому CSV импортированы через Database вручную в порядке studios, equipment, bookings. Импорт подтверждён снимками трёх заполненных таблиц: по 10 записей в каждой. После импорта studios_id был равен 0 из-за несовпадения с заголовком studio_id в исходном CSV. Связь восстановлена вручную во всех десяти бронях. После исправления на снимке bookings видны десять записей с обеими заполненными ссылками.

Распределение: planned — 4, confirmed — 3, completed — 3. Данные вымышленные.

## API

С помощью Workspace Agent созданы пять операций, изменения опубликованы (сообщение You're live), документация Swagger открывается в браузере.

| Метод | Путь | Назначение |
|---|---|---|
| GET | /bookings | Список, необязательный query status |
| GET | /bookings/{id} | Получение по path id |
| POST | /bookings | Создание |
| PATCH | /bookings/{id} | Изменение |
| DELETE | /bookings/{id} | Удаление |

Фактические ответы отличаются от предварительного OpenAPI: список возвращается массивом, одна запись — объектом, DELETE — объектом success/message/id. [Фактические запросы и ответы](api.md).

## Реальная проверка

30.12.2026 студент выполнил запросы через браузер и Swagger. GET вернул 10 записей, GET /bookings/1 — запись, фильтр planned — четыре записи. Эти GET выполнены до ручного исправления studios_id. После исправления таблица bookings показывает обе ссылки. POST создал временную запись №11 (HTTP 200), PATCH изменил paid с false на true и title на string (HTTP 200), DELETE удалил запись №11 (HTTP 200, success=true). PATCH отправлялся с шаблонным телом Swagger, поэтому отдельный сценарий с status=confirmed и отсутствующими полями не подтверждён. Непосредственно после DELETE повторный GET не представлен. [Протокол фактических ответов](../evidence/live-xano-results.md).

Агент сообщал о прохождении 2/2 тестов каждого из пяти эндпоинтов после исправления POST. Это отчёт агента, а не независимая проверка всех негативных сценариев. Ранние локальные проверки 10/10 и mock 12/12 сохранены отдельно ([static](../evidence/static-validation.json), [mock](../evidence/mock-smoke-test.json)); они не являются проверкой live.

На финальном [Dashboard](../screenshots/15-dashboard.webp) отображаются 14 запросов, 0% ошибок и средняя задержка 57 мс (показатели интерфейса на момент снимка). [Function Stack POST](../screenshots/19-post-function-stack.webp) подтверждает предусловия положительной длительности и ID, поиск обеих связанных записей, проверку их существования, Add Record и возврат созданного объекта.

## Работа с ИИ

1. **Проектирование:** подготовленный запрос о создании учебного workspace, модели трёх таблиц и CRUD — [xano-ai-prompt.txt](xano-ai-prompt.txt). Результат: три таблицы, 30 строк, две связи.
2. **Реализация, Workspace Agent:** «Complete my university laboratory assignment in the existing Xano workspace. … Create five API endpoints … Perform the actual implementation, not just describe a plan.» Запрос требовал сохранить существующие таблицы, заполнить их, создать пять операций и Swagger. Агент составил план, создал API и сообщил об успешных тестах; изменения опубликованы.
3. **Исправление данных, Workspace Agent:** «The published API returns an empty array for GET /bookings and GET /bookings?status=planned. GET /bookings/1 returns Booking not found.» Далее запрошены фактические counts, заполнение live, проверка ссылок и фильтра. Ответ: «I'm sorry, I wasn't able to complete my response. Please try again or rephrase your request.» Поэтому данные импортированы вручную.
4. **Коррекция связи, ChatGPT:** по результату GET выявлен studios_id=0. Предложено назначить студии по исходным ID; студент заполнил все десять связей вручную.

## Ограничения и оформление

Использованы бесплатные Database, Table Reference, Enum, Workspace Agent, API Group, Inputs, Function Stack, Swagger и CSV import. Платные функции и ачивки не использовались. Предварительный Multi-Doc и OpenAPI оставлены как материалы проектирования, не как экспорт live Xano. В [папке screenshots](../screenshots) сохранены 19 реальных снимков интерфейса и запросов, включая Dashboard, заполненные таблицы, схему связей и Function Stack POST. Workspace оставлен с исходным именем «Арсений's Workspace» по решению студента; требование фамилии в имени workspace не выполнено, фамилия присутствует в названии API group и Swagger. Публичный API содержит только учебные вымышленные записи; не предназначен для production.

## Вывод

Созданы три связанные таблицы и опубликованы пять CRUD-эндпоинтов; основные операции подтверждены реальными ответами Xano. Снимки и ответы приложены; единственное сознательно пропущенное оформление — фамилия в имени workspace. Итоговый личный вывод студент формулирует самостоятельно.

## Скриншоты

- [Структура studios](../screenshots/01-studios-schema.webp)
- [Структура equipment](../screenshots/02-equipment-schema.webp)
- [Результат Workspace Agent (заявление агента)](../screenshots/03-agent-result.webp)
- [Подтверждение публикации](../screenshots/04-publish-confirmation.webp)
- [API group, пять endpoint](../screenshots/05-api-group.webp)
- [Публичный Swagger](../screenshots/06-swagger.webp)
- [Предпросмотр импорта 10 студий](../screenshots/07-studios-csv-import.webp)
- [GET списка после импорта, до исправления studios_id](../screenshots/08-get-bookings-before-repair.webp)
- [GET записи по ID до исправления studios_id](../screenshots/09-get-booking-before-repair.webp)
- [GET с фильтром planned до исправления studios_id](../screenshots/10-get-filter-before-repair.webp)
- [Десять броней, обе связи заполнены](../screenshots/11-bookings-relations.webp)
- [POST: создана тестовая запись №11, HTTP 200](../screenshots/12-post.webp)
- [PATCH: изменена запись №11, HTTP 200](../screenshots/13-patch.webp)
- [DELETE: удалена запись №11, HTTP 200](../screenshots/14-delete.webp)

- [Dashboard: 14 запросов, 0% ошибок и средняя задержка 57 мс](../screenshots/15-dashboard.webp)
- [Таблица studios: 10 записей](../screenshots/16-studios-records.webp)
- [Таблица equipment: 10 записей](../screenshots/17-equipment-records.webp)
- [Схема связей: bookings → studios и equipment](../screenshots/18-table-relationships.webp)
- [Function Stack POST: предусловия, проверка ссылок, создание записи и ответ](../screenshots/19-post-function-stack.webp)
