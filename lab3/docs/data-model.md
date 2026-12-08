# Data model: Book and ReadingLog

## Existing data type: Book

| Field | Type | Purpose |
|---|---|---|
| title | text | Book title |
| author | text | Author |
| is_read | yes/no | Reading status |
| Owner | User | Optional owner reference |
| Public | yes/no | Whether the book is public |

Bubble also provides system fields such as Creator, Created Date and Modified Date.

## New data type: ReadingLog

ReadingLog is separate from Book and records a reading event.

| Field | Bubble type | Purpose |
|---|---|---|
| Book | Book (Thing reference) | Link to an existing Book record |
| LogDate | date | Date of the reading event |
| Finished | yes/no | Whether the book was finished |
| Notes | text | Optional reading notes |

This gives four application fields across different types: a Thing reference, date, yes/no and text.

Three ReadingLog demonstration records were reported as created in Bubble App Data. Their Book references need to be checked and corrected: the previous Preview showed «Книга: не указана» for some rows and the report records incorrect mappings. Do not treat the links as verified until each row opens the intended existing Book record.

Existing Book test records reported in App Data:
- Война и мир — Лев Толстой.
- Маленький принц — Антуан де Сент-Экзюпери.
- Дюна — Фрэнк Герберт.

## Verification status

This document records the intended schema from the current lab report. It is not a substitute for opening Data → Data types in Bubble and confirming the live field names and types. The current outstanding checks are the Book relation mapping, date display and full CRUD in Preview.
