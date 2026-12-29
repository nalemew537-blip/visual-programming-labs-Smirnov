# Лабораторная №8 — практическая сборка в Xano

## Что уже подготовлено

- Три CSV-файла — по 10 демонстрационных строк.
- seed.json — те же данные в JSON.
- model.md — схема трёх таблиц и двух связей.
- openapi.json — проект контракта пяти endpoint.
- check.cjs — автоматическая проверка локальных данных и контракта.
- smoke-test.mjs — проверка реального Xano API после публикации.

Проверка репозитория не создаёт Xano workspace. Для фактической части нужен вход в Xano и ручное создание workspace либо отдельный доступ к Xano API.

## Быстрый вариант: импорт XanoScript

[lab8-smirnov-import.xs](../exports/lab8-smirnov-import.xs) — подготовленный Multi-Doc XanoScript: workspace, три схемы таблиц, две ссылки, API group и пять CRUD-эндпоинтов. Это исходник для импорта, а не экспорт работающей платформы. Синтаксис составлен по документации Xano; импорт и выполнения в Xano ещё не проверены.

1. Войдите в Xano и откройте список Workspaces. Если на бесплатном тарифе доступен свободный workspace, откройте меню ⋮ → Create Workspace (Multi-Doc), загрузите файл или вставьте его содержимое. Не изменяйте другие workspace и не включайте платные функции.
2. Если в вашем интерфейсе Multi-Doc недоступен или Xano показывает ошибку разбора, используйте шаги ручной реализации ниже. Не отмечайте импорт успешным до появления всех трёх таблиц и пяти endpoint.
3. Проверьте оба поля studio_id/equipment_id именно как Table Reference. При необходимости исправьте их в Database перед загрузкой записей.
4. Импортируйте три существующих CSV в порядке studios → equipment → bookings. Multi-Doc содержит схему и API, но не записи. Не импортируйте данные повторно и не очищайте существующие таблицы без необходимости.
5. Проверьте GET без фильтра и с status=planned, GET одной записи, создание временной брони, изменение и удаление именно этой брони. Не удаляйте исходные 10 записей.
6. В API group включите публичную документацию Swagger, убедитесь в наличии всех пяти операций, получите реальный URL и сделайте снимки из раздела 6. Приложите к отчёту только фактические результаты.

Справка: https://docs.xano.com/xanoscript/multidoc и https://docs.xano.com/xanoscript/api. Если используется CLI, сначала проверьте preview (dry-run) и целевой workspace; не применяйте параметры удаления или truncate.

## 1. Создать workspace

1. Откройте https://app.xano.com/ и войдите в аккаунт.
2. Создайте workspace с названием **lab8-smirnov-api**.
3. Перейдите в Database.
4. Создайте три таблицы. Используйте автоматическое системное поле id (integer, primary key). Не создавайте второе поле id.

## 2. Создать таблицы и поля

### smirnov_241_studios

| Поле | Тип Xano | Настройка |
|---|---|---|
| id | System ID | Автоматическое |
| name | Text | Обязательное |
| capacity | Integer | Минимум 1 |
| available | Boolean | — |
| location | Text | — |

### smirnov_241_equipment

| Поле | Тип Xano | Настройка |
|---|---|---|
| id | System ID | Автоматическое |
| name | Text | Обязательное |
| category | Enum или Text с проверкой допустимых значений | camera, audio, support, light |
| hourly_rate | Decimal | Неотрицательное |
| available | Boolean | — |

### smirnov_241_bookings

| Поле | Тип Xano | Настройка |
|---|---|---|
| id | System ID | Автоматическое |
| title | Text | Обязательное |
| studio_id | Table Reference | Ссылка на smirnov_241_studios |
| equipment_id | Table Reference | Ссылка на smirnov_241_equipment |
| start_at | Timestamp | Unix milliseconds |
| duration_hours | Integer | Минимум 1 |
| status | Enum или Text с проверкой допустимых значений | planned, confirmed, completed |
| paid | Boolean | — |

Важно: studio_id и equipment_id должны быть именно Table Reference, а не обычными Integer. Включите отображение Table References в Database, чтобы увидеть обе связи.

## 3. Импортировать демонстрационные данные

Используйте CSV Import из представления таблицы. Xano показывает предпросмотр CSV, где можно проверить сопоставление колонок и типы до импорта.

Порядок:
1. data/studios.csv → smirnov_241_studios.
2. data/equipment.csv → smirnov_241_equipment.
3. data/bookings.csv → smirnov_241_bookings.

Перед импортом убедитесь, что таблицы пустые. Если Xano не разрешает импортировать CSV-значения в системный id, оставьте системный ID автоматически генерироваться. Для этого набора при чистых таблицах и импорте строк в порядке id 1–10 новые ID должны совпасть с подготовленными ссылками. После импорта обязательно проверьте первые и последние записи и оба Table Reference. Если ID отличаются, не продолжайте настройку API: сначала сопоставьте записи по name и исправьте ссылки в bookings.

Не загружайте bookings.csv до появления обеих reference-полей.

## 4. Создать API group

1. Перейдите в API.
2. Создайте группу **Smirnov / СДП УИР 241**.
3. В группе создайте пять endpoint для таблицы smirnov_241_bookings.
4. Используйте CRUD Database Operations как стартовый шаблон, если он доступен, затем настройте Inputs и Function Stack.

### Endpoint 1 — GET список

Path: /smirnov_241_bookings

- Input status: optional, enum из трёх статусов.
- Function Stack: Query All Records для smirnov_241_bookings.
- Если status передан, добавьте условие status == input.status; если не передан — верните все записи.
- Ответ: { "status": "ok", "data": [...] }.

### Endpoint 2 — GET одна запись

Path: /smirnov_241_bookings/{id}

- Input id: integer, Path Parameter, минимум 1.
- Function Stack: Get Record by ID.
- Добавьте проверку существования записи; при отсутствии верните HTTP 404.
- Ответ: { "status": "ok", "data": { ... } }.

### Endpoint 3 — POST создать запись

Path: /smirnov_241_bookings

Inputs: title, studio_id, equipment_id, start_at, duration_hours, status, paid.

- title не должен быть пустым.
- duration_hours должен быть больше нуля.
- Проверяйте существование выбранных студии и оборудования.
- Function Stack: Add Record в smirnov_241_bookings.
- Ответ: HTTP 201 (допустим HTTP 200, если так настроен endpoint) и { "status": "ok", "data": { ... } }.
- Ошибки проверки — HTTP 400.

### Endpoint 4 — PATCH обновить запись

Path: /smirnov_241_bookings/{id}

- id — Path Parameter.
- Остальные поля — optional body inputs.
- Сначала получите запись по ID и проверьте её наличие (404).
- Edit Record должен менять только поля, которые действительно переданы в запросе. Не затирайте остальные поля значениями null.
- Для переданных studio_id и equipment_id проверяйте существование связанных записей.
- Ответ: HTTP 200 и объект обновлённой записи.

### Endpoint 5 — DELETE удалить запись

Path: /smirnov_241_bookings/{id}

- id — Path Parameter.
- Получите запись по ID, при отсутствии верните 404.
- Function Stack: Delete Record.
- Ответ: { "status": "ok", "data": { "id": 123, "deleted": true } }.

Подробная таблица методов и контрактов: api.md. Полная спецификация: openapi.json.

## 5. Проверить API в Xano

В Run & Debug выполните проверки:

| Проверка | Ожидаемый результат |
|---|---|
| GET список | 10 броней |
| GET ?status=planned | 4 брони |
| GET /1 | «Интервью для студсовета» |
| POST с корректными полями | Новая запись и новый ID |
| PATCH созданной записи: status=confirmed | Статус изменён |
| DELETE созданной записи | deleted=true |
| GET удалённой записи | HTTP 404 |
| GET /999999999 | HTTP 404 |
| POST с duration_hours=0 | HTTP 400 |
| POST с несуществующим studio_id | HTTP 400 |
| PATCH /999999999 | HTTP 404 |
| DELETE /999999999 | HTTP 404 |

Для автоматической проверки опубликованного endpoint скопируйте base URL API group и выполните:

XANO_API_BASE_URL=<URL API group> node lab8/smoke-test.mjs

В Windows PowerShell:
$env:XANO_API_BASE_URL="<URL API group>"; node lab8/smoke-test.mjs

Если включена Bearer-аутентификация, задайте XANO_API_KEY в переменных окружения. Не сохраняйте реальные токены в Git.

## 6. Swagger и скриншоты

1. Откройте Swagger / API documentation для созданной API group.
2. Убедитесь, что видны все пять endpoint.
3. Сделайте реальные скриншоты:
   - 01-dashboard.png — workspace;
   - 02-entity-model.png — схема таблиц;
   - 03-database.png — записи и связи;
   - 04-endpoints.png — список пяти endpoint;
   - 05-swagger.png — опубликованная документация;
   - дополнительные скриншоты успешных и ошибочных тестов Run & Debug.
4. Сохраните фактическую Swagger URL в отчёт.
5. Не подменяйте реальные снимки картинками из репозитория.

## Официальные материалы

- https://www.xano.com/learn/importing-data/ — CSV Import, предпросмотр и сопоставление колонок.
- https://www.xano.com/learn/create-table-references-based-external-ids/ — создание ссылок между таблицами.
- https://www.xano.com/learn/building-api-endpoints — автоматические и пользовательские CRUD endpoint.
- https://www.xano.com/learn/xano-building-custom-crud-api-endpoints/ — API group и создание пяти операций.
- https://www.xano.com/learn/xano-timestamps/ — Unix timestamps в миллисекундах.

## Граница подтверждения

check.cjs проверяет только локальные CSV/JSON/OpenAPI и их согласованность. smoke-test.mjs проверяет реальный Xano только после того, как workspace и endpoint будут созданы и URL будет указан. До этого момента нельзя считать Xano workspace, API, Swagger или скриншоты созданными.
