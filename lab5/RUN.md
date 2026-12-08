# Локальный Typebot (трек C)

Вариант self-hosted: Builder на порту 8080, Viewer на 8081, Mailpit на 8025. Docker Compose запускает PostgreSQL, Redis, Mailpit и Typebot.

## 1. Создать локальные секреты и запустить

В PowerShell из папки `lab5`:

```powershell
$key=[guid]::NewGuid().ToString("N")
$relay=[guid]::NewGuid().ToString("N")
$db=[guid]::NewGuid().ToString("N")
"ENCRYPTION_SECRET=$key`nWEBHOOK_RELAY_SECRET=$relay`nPOSTGRES_PASSWORD=$db`nADMIN_EMAIL=lab5@example.com" | Set-Content -Encoding ascii .env
docker compose up -d
```

Открыть Builder: http://localhost:8080. Открыть локальную почту: http://localhost:8025. Выполнить регистрацию для `lab5@example.com`; письмо со ссылкой входа приходит в Mailpit. Не публиковать ссылку авторизации и не отправлять файл `.env` в Git.

## 2. Импорт и проверка

1. Создать workspace `Smirnov / СДП УИР 241`.
2. Импортировать `exports/flow-01-faq.json`.
3. Проверить группы «Приветствие», «Меню», «Погода», «Другой вопрос», «Расписание» и переменные.
4. Нажать Publish и открыть Share.
5. В Viewer ввести имя, выбрать «Другой вопрос» и написать «расписание».
6. В новой сессии проверить произвольный вопрос и погоду в Гродно.

## 3. Автоматическая проверка

`node lab5/validate.cjs` выполняет статическую проверку JSON, графа, переменных, Condition и HTTP-блока.

GitHub Actions `Lab5 Typebot editor and viewer end-to-end verification` дополнительно создаёт временный стенд, регистрирует пользователя, импортирует JSON в реальный Builder, публикует бота и проверяет Viewer. Последний успешный запуск: https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48158403141.

Viewer URL в CI относится к контейнеру `127.0.0.1:8081` и не доступен извне после завершения workflow. Для постоянной публичной ссылки нужно импортировать JSON в свой Typebot Cloud workspace или развернуть сервис на постоянно доступном хостинге.

## 4. Скриншоты и экспорт

Сохраняй реальные снимки из Builder и Viewer. Не рисуй скриншоты и не выдавай временный URL за публичный. Подготовленный JSON хранится в `exports/flow-01-faq.json`; экспорт из редактора после импорта пока не сохранён.

В `.env` лежат локальные секреты; файл не отправлять на GitHub.
