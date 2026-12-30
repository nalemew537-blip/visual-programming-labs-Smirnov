# Сверка с заданием преподавателя · №8

| Требование | Фактическое состояние |
|---|---|
| Индивидуальная модель, промпты, ответ и уточнения, бесплатный workspace, 4+ коммитов | Реализовано в Free Plan, промпты в отчёте; требуется подтвердить имя workspace с фамилией Smirnov |
| 3–4 таблицы, не менее 3 полей и 10 записей в каждой | Созданы 3 таблицы; импорт всех CSV подтверждён студентом; bookings содержит 10 строк до CRUD-теста, обе связанные таблицы представлены ссылками на 10 разных записей |
| Две связи, text/integer/decimal/boolean/timestamp/enum/reference | Настроены; на снимке bookings все 20 ссылок заполнены |
| CRUD, path и query параметры, JSON | 5 опубликованных endpoint, GET list/id/status, POST/PATCH/DELETE подтверждены снимками; PATCH со строго частичным телом не проверен |
| Swagger | [Открытая документация](https://x8ki-letl-twmt.n7.xano.io/api:hrxSLvtR), пять операций видны на снимке |
| Отчёт и 3–5 промптов | [Отчёт](docs/report.md), [протокол реальных результатов](evidence/live-xano-results.md) |
| Снимки dashboard, таблиц, связей, функций, Swagger | [14 реальных снимков](screenshots) сохранены: схемы, связи, API group, Swagger, GET/POST/PATCH/DELETE; дополнить dashboard, заполненные studios/equipment и Function Stack |

[Демонстрация](DEFENSE.md). Ачивки не выполнялись.
