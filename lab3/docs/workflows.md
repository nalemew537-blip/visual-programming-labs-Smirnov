# ReadingLog CRUD workflows — implementation specification

This is the target configuration for the existing Bubble page reading_log. The current report says the page and partial workflows exist, but the complete CRUD sequence has not been verified in Preview.

## Repeating Group

Element: RG ReadingLog  
- Type of content: ReadingLog
- Data source: Do a search for ReadingLogs
- Sort by: LogDate, descending

Inside each cell display:
- Current cell's ReadingLog's Book's title
- Current cell's ReadingLog's LogDate
- Current cell's ReadingLog's Finished
- Current cell's ReadingLog's Notes

## Dropdown rl_book

The previous editor inspection found an incorrect static-list configuration. Set:
- Type of choices: Book
- Choices source: Do a search for Books
- Option caption: Current option's title
- Default value: empty for a new record

Do not use a static list or the literal caption "Choose book" as the source.

## Separate workflows

| Event | Actions |
|---|---|
| Button Добавить is clicked | Data → Create a new thing → ReadingLog. Set Book = Dropdown rl_book's value; LogDate = Date Picker's value; Finished = Checkbox Finished is checked; Notes = Input Notes's value. Only when Book and LogDate are set. Reset inputs after success. |
| Button Показать записи is clicked | Element actions → Show RG ReadingLog. The Repeating Group data source remains Do a search for ReadingLogs. |
| Button Изменить is clicked | Display data in Popup Edit = Current cell's ReadingLog, then Show Popup Edit. |
| Button Сохранить is clicked | Data → Make changes to a thing → Popup Edit's ReadingLog. Update Book, LogDate, Finished and Notes from the edit controls. Hide Popup Edit after success. |
| Button Удалить is clicked | Data → Delete a thing → Current cell's ReadingLog. |

Popup Edit:
- Type of content: ReadingLog
- Initial content: the selected ReadingLog
- Dropdown's initial value: Popup Edit's ReadingLog's Book
- Date Picker's initial value: Popup Edit's ReadingLog's LogDate
- Checkbox's initial value: Popup Edit's ReadingLog's Finished
- Notes input's initial value: Popup Edit's ReadingLog's Notes

## End-to-end Preview test

1. Open the development version of reading_log.
2. Click «Показать записи» and verify all three existing records and their linked Book titles.
3. Create a temporary record linked to an existing Book, set LogDate, Finished and Notes. Verify it appears in the list.
4. Edit that temporary record. Change Book or Notes and toggle Finished. Verify the same record updates.
5. Delete the temporary record. Verify the list returns to its original count.
6. Re-open each remaining row and verify the Book relation and LogDate.

The previous report identified two known defects:
- Dropdown rl_book used a static list instead of a dynamic Book search.
- Some ReadingLog Book references were incorrect and Preview showed «Книга: не указана».

The previous report also noted dates appearing one day earlier than expected in Preview. Verify date-only/time-zone handling before changing stored dates.

## Evidence required

Save real screenshots of:
- the Dropdown configuration;
- the Repeating Group data source;
- Create, Read, Update and Delete workflows;
- Preview before and after the temporary CRUD test.

Do not mark CRUD as complete until all four operations pass in the live Bubble Preview.
