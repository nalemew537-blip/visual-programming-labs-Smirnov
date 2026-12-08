# Redis

Redis 7.4.12 запускается отдельным сервисом Docker Compose и публикует порт 6379. Для credentials в n8n используется Host `host.docker.internal`, Port `6379`, Database `0`, пустой пароль, SSL выключен — как указано в задании.

`host.docker.internal` позволяет контейнеру n8n обратиться к опубликованному порту хоста. В Compose для этого задано `extra_hosts: host.docker.internal:host-gateway`. Порт Redis опубликован для связи через host-gateway; не выставляй Redis в публичный интернет и ограничь входящие подключения правилами firewall.

`flow-09-redis.json`: Manual Trigger → Redis Set (`smirnov`, `Smirnov / СДП УИР 241`) → Redis Get.

`flow-10-redis.json`: Manual Trigger → Redis Delete → Redis Get → Code (проверка отсутствия значения). Встроенная Redis node в использованной версии n8n не предоставляет отдельной операции Exists. Поэтому workflow проверяет результат GET после удаления, а CI дополнительно выполняет независимую команду `redis-cli EXISTS smirnov`; ожидаемый результат — `0`.

Docker Redis 7.4.12 запускается вместе с n8n. Импорт и выполнение подтверждаются `evidence/results.json`: GET вернул `Smirnov / СДП УИР 241`, после DELETE команда EXISTS вернула `0`.
