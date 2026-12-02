# Запуск и проверка

1. Откройте https://creator.kodular.io.
2. Выберите Import project (.aia) и загрузите exports/lab6-smirnov.aia.
3. Проверьте Designer: пять компонентов и подписи должны соответствовать docs/report.md.
4. Перейдите в Blocks и проверьте обработчик SmirnovHello.Click с if/else.
5. Запустите Test / Companion.
6. Проверьте пустое имя, «Арсений» и «Анна».
7. Сделайте реальные скриншоты Designer и Blocks.
8. Экспортируйте итоговый .aia из Kodular Creator и замените исходный архив только после успешного импорта.

## Автоматическая структурная проверка

GitHub Actions запускает python lab6/check.py. Проверяются ZIP/CRC, три обязательных файла в архиве, совпадение исходников, JSON Screen1.scm и XML Screen1.bky.

Эта проверка не заменяет импорт в Creator и проверку на устройстве.
