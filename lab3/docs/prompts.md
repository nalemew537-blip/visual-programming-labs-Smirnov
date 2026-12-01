# AI prompts — Bubble

## Prompt 1. Initial app (used in Bubble AI Agent)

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

## Prompt 2. New data type (planned; not yet run)

```text
Предложи новую сущность для приложения «Список книг», отличную от Book, чтобы можно было реализовать полный CRUD в Bubble. Укажи не менее трёх полей разных типов: text, date, yes/no. Предложи три учебные записи. Не используй плагины и внешние API.
```

## Prompt 3. New page (planned; not yet run)

```text
На отдельной странице reading_log создай русскоязычный UI для существующего Data Type ReadingLog. Поля: title (text), reading_date (date), finished (yes/no). Добавь форму из Input, Date/Time Picker, Checkbox и кнопку «Добавить». Добавь кнопку «Показать записи», Repeating Group для ReadingLog, в каждой ячейке вывод названия, даты и статуса, кнопки «Изменить» и «Удалить». Добавь Popup Edit с такими же полями и кнопкой «Сохранить». Используй header, body, footer, оформление основного приложения. Не создавай новые типы данных или плагины; нужна только заготовка интерфейса.
```

Prompts 2 and 3 are planned prompts for later steps, not evidence that they have been run.
