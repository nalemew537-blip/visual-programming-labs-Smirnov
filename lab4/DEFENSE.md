# n8n и Redis

Смирнов Арсений · СДП УИР 241

[Отчёт и результаты проверок](docs/report.md)

## Демонстрация

Из lab4 запусти `docker compose up -d`, открой http://localhost:5678. Импортируй JSON из flows. Выполни 01–05 через Execute workflow, открой Output последнего узла. На 03 открой оба выхода IF. Для 06 опубликуй workflow и дождись новой записи в Executions без ручного запуска. Redis credentials: Host host.docker.internal, Port 6379, Database 0. Выполни 09, затем 10. Между ними выполни `docker compose exec redis redis-cli GET smirnov`, после 10 — `docker compose exec redis redis-cli EXISTS smirnov`.

История работы из корня репозитория — `git log --oneline -- lab4`.

## Вопросы на защите

1. **Что делает Manual Trigger?** Запускает сценарий по нажатию.
2. **Что возвращает Code?** Набор items с полем json.
3. **Для чего Set?** Задаёт поля элемента.
4. **Что проверяет IF?** Равен ли payload значению high.
5. **Как проверить false?** Открыть выход для элемента с low.
6. **Зачем Schedule Trigger?** Запуск по времени.
7. **Чем подтвердить расписание?** Записью выполнения по таймеру.
8. **Каков ключ Redis?** smirnov.
9. **Что вернёт GET после 09?** Smirnov / СДП УИР 241.
10. **Как подтвердить удаление?** EXISTS возвращает 0.
