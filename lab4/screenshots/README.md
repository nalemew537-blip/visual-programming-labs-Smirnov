# Скриншоты лабораторной №4

В папке сохранены реальные скриншоты редактора n8n после импорта и выполнения восьми workflow:

| Файл | Что показывает |
|---|---|
| 01-version-editor.png | Версия n8n и открытый редактор |
| 01-manual-set.png | Manual Trigger → Set/Edit Fields → Code |
| 02-code.png | JavaScript Code |
| 03-if.png | Успешное выполнение обеих веток IF |
| 04-set.png | Set/Edit Fields с topic, timestamp и payload |
| 05-http.png | HTTP Request и JSON-ответ |
| 06-schedule.png | Schedule Trigger |
| 09-redis.png | Redis SET → GET |
| 10-redis.png | Redis DELETE → GET → Exists check |

Результаты автоматического прогона и сохранённый экспорт находятся в `../evidence/`. Скриншоты подтверждают визуальную конфигурацию редактора; автоматические результаты в evidence подтверждают исполнение. Ачивки и дополнительные REST API workflows не заявлены.


Последний полный комплект и артефакт проверки: [GitHub Actions 48171028003](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/actions/runs/48171028003). Все восемь execution имеют статус success; расписание подтверждено автоматическим запуском после повторного импорта и перезапуска.
