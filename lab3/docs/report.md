# Лабораторная работа №3. Bubble

**Студент:** Смирнов Арсений, СДП УИР 241.  
**Тема приложения:** Book List / «Список книг».  
**Цель:** освоить Bubble как no-code платформу; создать приложение с помощью AI-генерации, вручную доработать UI, спроектировать базу данных и реализовать CRUD через workflows.

## 1. Промпт и генерация каркаса

Первый промпт отправлен в Bubble AI Agent. Bubble сгенерировал приложение с русскоязычным интерфейсом. На полученном скриншоте видны Header с текстом «ТВП: Смирнов Арсений», форма «Новая книга» с полями названия и автора, checkbox «Прочитано», кнопка «Добавить книгу», область «Мои книги (0)» и Footer. В редакторе отображалось «0 issues».

Исходный промпт из [prompts.md](prompts.md)

```text
Create a web application called "Book List" with a Russian-language interface.

The application should be public and work without user registration. It is designed for an educational demonstration.

Structure the page into three sections: Header, Body and Footer.

In the header, display the text: "ТВП: Смирнов Арсений".

The main purpose is to manage a personal list of books.

Create a database entity called Book with the following fields:
- title (text) — book title
- author (text) — author's name
- is_read (yes/no) — reading status

Implement CRUD functionality:
1. Create: add a new book using a form.
2. Read: display all books in a list.
3. Update: edit an existing book.
4. Delete: remove a book.

Add the following interface elements:
- Input fields for title and author.
- A checkbox for reading status.
- An "Добавить книгу" button.
- A list of books with their authors and reading status.
- "Редактировать" and "Удалить" buttons for each book.

Use a clean, modern, responsive design. Keep the interface simple and intuitive. Do not use paid plugins or external APIs.
```

[Главная страница до ручной доработки](../screenshots/01-index.png). Момент завершения генерации отдельно не зафиксирован в этом наборе.

Проверка операций с журналом чтения приведена в разделе 4.

## 2. Исследование идеи

В персональных рекомендациях для Book List я выбрал Book data type and database, чтобы разобраться, как хранить сведения о книге и её владельце.

![Список Build Guides для Book List](../screenshots/02-buildguide-01.png)

### Build Guide 1 — Book data type and database

Руководство открыто и изучено. По его рекомендациям в существующий тип Book добавлены поля Owner (User) и Public (yes/no). На скриншоте редактора подтверждены Title (text), Author (text), Is read (yes/no), Owner (User), Public (yes/no), а также встроенные Creator, Modified Date и Created Date.

По инструкции также добавлены три тестовые записи через App data. Получен и сохранён скриншот таблицы, на котором видны ровно три записи:
- Война и мир — Лев Толстой — Is read: no — Public: yes;
- Маленький принц — Антуан де Сент-Экзюпери — Is read: yes — Public: yes;
- Дюна — Фрэнк Герберт — Is read: no — Public: yes.

Поле Owner у записей оставлено пустым, поскольку в учебном приложении пока не настроена регистрация пользователей. На таблице App data видны ровно три записи без дубликатов. Скриншот получен в переписке, но пока не добавлен в репозиторий.

![Рекомендации Bubble по структуре Book](../screenshots/02-buildguide-02.png)

Поле Public хранит отметку о публичности книги, Owner связывает её с пользователем. Доступ к данным определяется правилами Privacy. В исходном промпте для Book указаны три поля. На снимке после доработки видно пять полей, включая Owner и Public. Снимок исходной структуры пока отсутствует.

![Структура Book после доработки](../screenshots/02-buildguide-after.png)

## 3. Ручная доработка интерфейса

Я изменил заголовок на «ТВП: Смирнов Арсений — Моя библиотека». В Global → Variables создал переменную цвета `primary-color` со значением `#2563EB`. В стиле `PrimaryButton` выбрал эту переменную для фона и применил стиль к кнопке «Добавить книгу». Теперь цвет кнопок с этим стилем можно менять в одном месте.

Из раздела Marketing добавил компонент Group Hero 2. Заменил заголовок, описание и подписи кнопок на русский текст о библиотеке. Для кнопки «Журнал чтения» настроил переход на страницу `reading-log` по нажатию.

## 4. Data и Workflows

В App data есть три исходные записи журнала за 01.12.2026. На отдельной странице `reading-log` размещены форма и список записей с кнопками редактирования и удаления.

| Поле ReadingLog | Тип | Назначение |
|---|---|---|
| Book | Book | Ссылка на выбранную книгу |
| Finished | yes/no | Отметка о завершении чтения |
| LogDate | date | Дата записи |
| Notes | text | Заметка читателя |

### Как связаны книги и журнал

Одна книга может встречаться в журнале несколько раз. Например, у «Дюны» может быть запись о начале чтения и ещё одна о последней главе. Поле `ReadingLog.Book` хранит ссылку на карточку, а заголовок берётся из её поля `Title`. При удалении заметки сама книга должна остаться в каталоге.

### Проверка в Preview

[Открыть журнал чтения в dev-версии](https://book-list-39862.bubbleapps.io/version-test/reading-log)

| Операция | Результат |
|---|---|
| Create | В журнале появилась запись о «Дюне» от 16.12.2026 с заметкой «прочитал 100 стр» и статусом «Нет». |
| Read | В списке видны название книги, дата, статус и заметка. Для выбора доступны три книги. |
| Update | У записи за 16 декабря изменились текст заметки и статус с «Нет» на «Да». |
| Delete | После удаления остались три исходные записи от 1 декабря. Запись о «Дюне» с заметкой «Читаю сейчас» сохранилась. |

### Сценарии на странице reading-log

| Событие | Действия |
|---|---|
| Добавить запись | Если выбраны книга и дата, Bubble создаёт ReadingLog. Следующий шаг сбрасывает поля формы при выполнении его условия. |
| Загрузка страницы | Сценарий «Загрузить записи» запускается по событию `Page is loaded`. Действие `Display list in Reading Log List` передаёт список в повторяющуюся группу. |
| Редактировать | Сценарий сбрасывает форму Ed Popup, задаёт состояние editing и открывает окно. |
| Сохранить | Bubble изменяет ReadingLog и закрывает окно. |
| Удалить | Bubble удаляет выбранную запись ReadingLog. |

После добавления отдельного Read я обновил страницу, проверил загрузку списка, добавил временную запись и удалил её. Проверка прошла успешно.

#### Запрос в Bubble AI для сценария чтения

```text
Generate a workflow that Создай отдельный Workflow для операции Read на странице reading-log. Название Workflow: Загрузить записи. Событие: Page is loaded. Действие: Display list in a repeating group. Используй существующую Repeating Group журнала чтения. Источник данных: Do a search for ReadingLogs без дополнительных ограничений, с сортировкой по LogDate от новых записей к старым. При загрузке страницы должны отображаться все существующие записи ReadingLog. Не изменяй существующие workflows создания, редактирования и удаления, структуру базы данных и дизайн страницы. Не создавай новые элементы интерфейса.
```

## 5. Материалы работы

Первый запрос и запрос для Read приведены выше. В [prompts.md](prompts.md) есть также черновики. Дословный запрос для создания ReadingLog из части 4.1 пока не восстановлен.

### Повторная проверка структуры ReadingLog в Bubble AI

```text
Предложи структуру сущности ReadingLog для приложения
«Моя библиотека» со следующими полями:
Book (ссылка на Book), Finished (yes/no),
LogDate (date), Notes (text).

Объясни назначение каждого поля и предложи три
тестовые записи. Проверь соответствие существующей
структуры этой модели. Ничего не изменяй в приложении,
не создавай новые сущности и записи.
```

Bubble AI подтвердил соответствие всех четырёх полей. Finished фиксирует статус на дату заметки, тогда как Is read относится к карточке книги. Ссылка Book позволяет получить название и автора без дублирования. ИИ предложил три примера, в том числе запись без заметки. В базу эти примеры не добавлялись. В учебном журнале используются только тестовые данные.

### Интерфейс

![Переменная primary-color](../screenshots/03-global-variable.png)

![Фон стиля PrimaryButton](../screenshots/04-style.png)

![Стиль кнопки «Добавить книгу»](../screenshots/04a-button.png)

![Компонент Hero после адаптации](../screenshots/05-component.png)

![Переход в журнал](../screenshots/05a-navigation.png)

### База данных

![Поля ReadingLog](../screenshots/06-data-type.png)

![Три исходные записи](../screenshots/07-data-records.png)

### Проверка в Preview

![Создание записи о «Дюне»](../screenshots/08-workflow-create.png)

![Изменение статуса и заметки](../screenshots/08a-update.png)

![Журнал после удаления тестовой записи](../screenshots/08b-delete.png)

### Сценарии

![Workflow создания](../screenshots/09-workflow-create.png)

![Загрузка списка при открытии страницы](../screenshots/10a-workflow-read.png)

![Открытие формы редактирования](../screenshots/10c-edit.png)

![Сохранение изменений](../screenshots/10b-workflow-update.png)

![Workflow удаления](../screenshots/10-workflow-delete.png)

## 6. Вывод

Я научился связывать записи журнала с книгами и проверять изменения через Preview. На примере двух записей о «Дюне» видно, почему при редактировании и удалении важно выбирать конкретную запись журнала. После удаления заметки за 16 декабря запись за 1 декабря осталась в списке.
