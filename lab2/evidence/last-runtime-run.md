# Последняя runtime-проверка Node-RED

GitHub Actions: [48173035496](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48173035496) — success.

- Docker: Node-RED 5.0.10, Node.js 24.22.3, Dashboard 3.6.6, Telegram node 19.0.5.
- Структурная проверка: все 12 flow JSON, типы нод, уникальные ID, соединения и ключевые настройки прошли.
- Inject: 12 вызовов HTTP 200.
- Switch: обе ветки high и low видны в runtime.log.
- MQTT: соединение с broker.hivemq.com и входящие сообщения подтверждены runtime.log.
- HTTP API: /api/text, /api/info, /api/items?id=1 — 200; id=abc — 400; id=99 — 404.
- Persistence: файл до и после перезапуска совпал побайтно; чтение после перезапуска успешно.
- Telegram: в этом runtime-прогоне не проверялся; отдельный Telegram workflow и реальная переписка подтверждены ранее.

Полный комплект свежих runtime-скриншотов, логов и browser-results.json доступен во вкладке Artifacts запуска 48173035496.
В отдельном [запуске Telegram](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48172998468) запрос getMe завершился сообщением Telegram API unreachable. До отправки и проверки сообщений дело не дошло. Предыдущие три ответа сохранены в telegram-messages.txt.
