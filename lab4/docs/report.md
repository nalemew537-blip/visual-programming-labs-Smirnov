# Лабораторная работа №4. n8n

**Студент:** Смирнов Арсений, СДП УИР 241.

## Цель

Изучить автоматизацию с помощью n8n, базовые ноды, HTTP и Redis.

## Установка

Docker Compose: закреплённый образ n8nio/n8n:2.49.5, порт 5678, два bind volume (`/home/node/.n8n` и `/data`), Redis 7.4.12, порт 6379, часовой пояс Europe/Minsk. В браузере открыть http://localhost:5678 и зарегистрировать локального владельца. Для запуска: `docker compose up -d` в lab4. Локальные каталоги state и data создать до запуска. После запуска импортировать отдельные JSON через меню Import from File. Создать Redis credentials и выбрать их в двух Redis workflow: Host = host.docker.internal, Port = 6379, Database = 0, пароль пустой, SSL выключен. Для соответствия методичке в Compose настроен host-gateway.

## Workflow

| Файл | Назначение |
|---|---|
| [01 Manual Set](../flows/flow-01-manual-set.json) | Manual Trigger → Edit Fields → Code, фамилия и topic |
| [02 Code](../flows/flow-02-code.json) | массив, цикл, if/else, объект, NoOp |
| [03 IF](../flows/flow-03-if.json) | два элемента для обеих веток IF |
| [04 Set](../flows/flow-04-set.json) | topic, текущее время и payload |
| [05 HTTP](../flows/flow-05-http.json) | GET catfact.ninja, JSON |
| [06 Schedule](../flows/flow-06-schedule.json) | каждую минуту, текущее время; для регулярного запуска опубликовать/активировать |
| [09 Redis](../flows/flow-09-redis.json) | SET → GET |
| [10 Redis](../flows/flow-10-redis.json) | DELETE → GET → проверка отсутствия |

[Redis](redis.md). Встроенная Redis node не имеет отдельной операции Exists; проверка выполнена через GET/null, а в проверке контейнера предусмотрен redis-cli EXISTS.

## AI-промпты

В [ai-prompts.md](ai-prompts.md) сохранены четыре ключевых примера запросов и краткие ответы: генерация Code node, настройка IF, Set/Edit Fields и Redis. Формулировки приведены как воспроизводимые примеры, а не как дословная стенограмма переписки.

## Проверка и скриншоты

Исходники подготовлены в формате импорта n8n. Первый реальный запуск Docker подтвердил n8n 2.49.5 и Redis 7.4.12, а также успешную регистрацию владельца и вход (HTTP 200). [Версия n8n](../evidence/n8n-version.txt), [версия Redis](../evidence/redis-version.txt), [результаты](../evidence/results.json). Права доступа исправлены. Повторный запуск подтвердил импорт всех восьми workflow и их повторный [экспорт из n8n](../evidence/n8n-export.json). Получены [снимки редактора](../screenshots/). В CI каждый workflow запускается через редактор n8n, после чего проверяется сохранённая запись execution со статусом success; все восемь workflow завершились успешно. Redis GET вернул Smirnov / СДП УИР 241, после DELETE команда EXISTS вернула 0. [Фактические результаты](../evidence/results.json), [скриншоты](../screenshots/). После повторного импорта экспорта и перезапуска n8n отдельно подтверждён автоматический запуск Schedule Trigger: выполнение №9 для lab4workflow0006 завершилось со статусом success и режимом trigger, без кнопки Execute. Последняя проверка [GitHub Actions 48174403542](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48174403542) прошла все шаги. В ней все восемь workflow имеют сохранённые execution со статусом success; Redis GET вернул Smirnov / СДП УИР 241, а после DELETE команда EXISTS вернула 0. [JSON расписания](../evidence/scheduled-execution.json), [полные результаты](../evidence/results.json).

## Выполнение в редакторе

![Workflow 01-manual-set](../screenshots/01-manual-set.png)

![Workflow 02-code](../screenshots/02-code.png)

![Workflow 03-if](../screenshots/03-if.png)

![Workflow 04-set](../screenshots/04-set.png)

![Workflow 05-http](../screenshots/05-http.png)

![Workflow 06-schedule](../screenshots/06-schedule.png)

![Workflow 09-redis](../screenshots/09-redis.png)

![Workflow 10-redis](../screenshots/10-redis.png)

## Вывод

В ходе работы проверены все восемь workflow в n8n, включая работу с Redis. Получены результаты выполнения и экспорт из редактора. Ачивки не выполнялись.
