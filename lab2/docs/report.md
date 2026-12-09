# Лабораторная работа №2. Node-RED

**Студент:** Смирнов, СДП УИР 241.

**Цель:** освоить Node-RED как low-code инструмент, изучить базовые и расширенные ноды.

## Установка

Предусмотрен Docker Desktop, закреплённый образ nodered/node-red:5.0.10, порт 1880 и локальная папка data, подключённая к /data. [Конфигурация](../compose.yaml), [инструкция запуска](../RUN.md).

Контейнер повторно запущен в GitHub Actions после закрепления версий. Последний успешный прогон [48173035496](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48173035496) использовал Node.js v24.22.3, Node-RED v5.0.10, Dashboard 3.6.6, node-red-contrib-telegrambot v19.0.5. [Журнал запуска](../evidence/startup.log), [состояние Docker](../evidence/docker-ps.txt), [запуск GitHub Actions](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/45508555489).

## Потоки

| № | Исходник | Назначение |
|---|---|---|
| 1 | [flow-01-inject-debug.json](../flows/flow-01-inject-debug.json) | Inject → Debug: фамилия, topic, период 5 с, полный объект |
| 2 | [flow-02-function.json](../flows/flow-02-function.json) | Inject → Function → Debug: массив, цикл, объект, if/else |
| 3 | [flow-03-switch.json](../flows/flow-03-switch.json) | Inject → Function → Switch → два Debug: high и low |
| 4 | [flow-04-change.json](../flows/flow-04-change.json) | Inject → Change → Debug: topic, timestamp, payload |
| 5 | [flow-05-template.json](../flows/flow-05-template.json) | Inject → Template → Debug: Mustache, три поля |
| 6 | [flow-06-http-request.json](../flows/flow-06-http-request.json) | Inject → HTTP Request → Debug: публичный API, GET, JSON |
| 7 | [flow-07-mqtt.json](../flows/flow-07-mqtt.json) | Публикация случайной температуры и подписка на тот же MQTT topic |
| 8 | [flow-08-endpoints.json](../flows/flow-08-endpoints.json) | Три GET-эндпоинта, HTTP In и HTTP Response |
| 9 | [flow-09-dashboard.json](../flows/flow-09-dashboard.json) | Датчик температуры, Gauge и Chart |
| 10 | [flow-10-telegram.json](../flows/flow-10-telegram.json) | Telegram Receiver → Function → Sender: /start, /info и echo |
| 11 | [flow-11-files.json](../flows/flow-11-files.json) | Запись и чтение JSON в /data |
| 12 | [flow-12-context.json](../flows/flow-12-context.json) | Счётчик с flow.get и flow.set |

[Документация API](api.md).

## Примеры AI-промптов

- Создать Function node с массивом, циклом for, условием if/else и объектом.
- Составить Mustache-шаблон для трёх полей.
- Разработать GET-эндпоинты с валидацией query-параметра и статусами 400/404.
- Подготовить импортируемые JSON-файлы Node-RED.

## Проверка

Проверены 12 JSON-файлов и 68 элементов; 14 проверок JavaScript-функций пройдены. В GitHub Actions добавлена структурная проверка обязательных нод, соединений и ключевых настроек каждого потока перед запуском. В работающем Node-RED получены 12 успешных вызовов Inject (HTTP 200), подтверждены пять HTTP-запросов с ожидаемыми статусами 200, 400 и 404. Последний runtime-прогон 48173035496 завершился success после добавления структурной проверки всех 12 JSON-потоков, типов нод, соединений и ключевых настроек. Журнал подтверждает подключение MQTT к HiveMQ и запуск Dashboard. [Результаты браузерной проверки](../evidence/browser-results.json), [журнал работы](../evidence/runtime.log).

### Скриншоты

Ниже — 12 схем из живого редактора Node-RED 5.0.10, 1920 × 1080, без приветственного окна. На этом стенде отдельно подтверждены локальные HTTP-ответы; MQTT подтверждён журналом подключения к HiveMQ и полученными сообщениями; Telegram подтверждён проверкой Telegram API и реальной перепиской, приложенной в screenshots.

![Поток 1](../screenshots/01-inject-debug.png)

![Поток 2](../screenshots/02-function.png)

![Поток 3](../screenshots/03-switch.png)

![Поток 4](../screenshots/04-change.png)

![Поток 5](../screenshots/05-template.png)

![Поток 6](../screenshots/06-http-request.png)

![Поток 7](../screenshots/07-mqtt.png)

![Поток 8](../screenshots/08-endpoints.png)

![Поток 9](../screenshots/09-dashboard.png)

![Поток 10](../screenshots/10-telegram.png)

![Поток 11](../screenshots/11-files.png)

![Поток 12](../screenshots/12-context.png)

- [Dashboard](../evidence/dashboard.png)
- [API text](../evidence/api-text.png), [API info](../evidence/api-info.png), [API items](../evidence/api-items.png), [400](../evidence/api-invalid.png), [404](../evidence/api-missing.png).

Скриншоты получены из запущенного редактора и браузера. Бот @tvl_lab2_smirnov_bot зарегистрирован через BotFather. В ходе реальной проверки Telegram API подтвердил токен, а работающий Node-RED отправил ответы на /start, /info и обычное сообщение. [Проверка API](../evidence/telegram-api.txt), [результаты отправки](../evidence/telegram-messages.txt), [журнал GitHub Actions](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/45511506170). [Скриншот реальной переписки с ботом](../screenshots/telegram-chat.webp) — обрезанная и сжатая копия предоставленного студентом снимка, на которой видны все три запроса и ответа. Сохранение файла после перезапуска подтверждено: [результат проверки](../evidence/persistence.txt), [скриншот чтения](../evidence/file-after-restart.png). MQTT возвращает сообщения в Debug, Dashboard отображает изменяющиеся значения. Учебная группа СДП УИР 241 внесена в настройки и названия потоков. Снимки после повторного запуска с группой сохранены также в [папке screenshots](../screenshots/).

## Вывод

При подготовке потоков рассмотрены способы передачи и преобразования сообщений, ветвления, работы с HTTP, MQTT и контекстом. Разделение потоков на JSON-файлы упрощает импорт и отслеживание изменений в Git. Запуск контейнера и проверка HTTP-запросов подтвердили работоспособность соответствующих частей проекта. Работа Telegram-бота подтверждена реальной перепиской и журналом отправки.


![dashboard](../screenshots/dashboard.png)

![api-text](../screenshots/api-text.png)

![api-info](../screenshots/api-info.png)

![api-items](../screenshots/api-items.png)

![api-invalid](../screenshots/api-invalid.png)

![api-missing](../screenshots/api-missing.png)

![file-after-restart](../screenshots/file-after-restart.png)

![Ответы бота в Telegram](../screenshots/telegram-chat.webp)

[Результаты Docker-проверки всех 12 потоков и отдельного теста Telegram](../evidence/last-runtime-run.md).
