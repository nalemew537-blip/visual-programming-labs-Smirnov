# Последняя проверка лабораторной №4

GitHub Actions: [48174403542](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48174403542) — success.

- n8n: 2.49.5.
- Redis: 7.4.12.
- Регистрация владельца и вход: HTTP 200.
- Все 8 workflow импортированы и имеют сохранённый execution со статусом success.
- Redis SET/GET: значение Smirnov / СДП УИР 241 прочитано обратно.
- Redis DELETE: независимая команда redis-cli EXISTS smirnov вернула 0.
- Schedule Trigger: после повторного импорта и перезапуска n8n выполнен автоматически; execution №9, mode=trigger, status=success.
- Полный артефакт скриншотов и evidence доступен во вкладке Artifacts этого запуска.
