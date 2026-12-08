# Лабораторная работа №1

**Тема:** Моделирование процессов с использованием Git и визуальных нотаций.

## Описание процесса

Выбран процесс бронирования номера в отеле. Система проверяет даты и наличие номера, обрабатывает оплату, а при успешном результате подтверждает бронирование. Подготовка номера и отправка подтверждения выполняются параллельно.

[Подробное описание](docs/process_description.md)

## Диаграммы

### BPMN

![BPMN](diagrams/process-bpmn.png)

[Исходник BPMN](diagrams/process.bpmn)

Я также открыл сохранённый XML в demo.bpmn.io и проверил обе ветви отказа и параллельные действия после оплаты.

![Бронирование в редакторе BPMN.io](screenshots/bpmn-io.png)

### UML Activity

![UML Activity](diagrams/activity-uml.png)

[Исходник draw.io](diagrams/activity.drawio)

### Sequence Diagram

![Sequence Diagram](diagrams/sequence.png)

[Mermaid-код](docs/sequence.md)

### Flowchart

![Flowchart](diagrams/flowchart.png)

[Mermaid-код](docs/flowchart.md)

## Демонстрация изменений Git

В BPMN добавлена задача «Записать в журнал». В UML Activity добавлено действие записи результата оплаты. В Sequence Diagram добавлено сообщение о получении подтверждения, а в Flowchart — округление стоимости.

- [Изменения BPMN на GitHub](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/compare/3ee72e2ec7e5431844eff0868b334f250de175d8...7b2cb5789f55f6da04a476572666d8971da2ef15)
- [Изменения UML и Mermaid на GitHub](https://github.com/nalemew537-blip/visual-programming-labs-Smirnov/compare/7b2cb5789f55f6da04a476572666d8971da2ef15...d517268033c6ebef822a1198e8aff14e0491faa7)
- [Текстовый diff BPMN и сведения об изменении PNG](docs/diff-bpmn.txt)
- [Текстовый diff UML и Mermaid и сведения об изменениях PNG](docs/diff-other.txt)

Для текстовых файлов GitHub показывает добавленные и удалённые строки. Для бинарных PNG текстовый patch отсутствует.

Проверка исходников в репозитории показала, что все 18 связей BPMN и 13 связей UML Activity ссылаются на существующие элементы. В Mermaid соблюдены обязательные элементы диаграммы последовательности и блок-схемы. Я открыл UML в draw.io Desktop, перенёс подписи двух решений влево от стрелок и экспортировал исправленную схему в PNG. Для BPMN я проверил импорт в локальном редакторе bpmn-js и экспорт SVG, из которого получил PNG. Обе Mermaid-диаграммы отрисовал из файлов отчёта.

![Ветка main и история изменений lab1](screenshots/git-history.png)

![Изменение XML и двоичного PNG](screenshots/git-diff.png)

## Вывод

Я сравнил две версии схемы бронирования. В XML я нашёл задачу «Записать в журнал» и стрелку к конечному событию. Для PNG Git показал только изменение файла. На диаграмме последовательности мне проще проследить ответ платёжного сервиса, а на BPMN видно, почему оформление заканчивается только после подготовки номера и отправки подтверждения.
