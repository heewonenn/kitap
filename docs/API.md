# Контракт API v0.1

Все пути начинаются с /api. JSON camelCase. Идентификаторы — целые положительные числа, даты — ISO 8601 UTC. Cookie-сессия same-origin. Записывающие запросы требуют заголовок `X-Kitap-Request: 1`; CORS не включён. Бронь, отмена, выдача и возврат дополнительно требуют UUID `Idempotency-Key`. Повтор после неопределённого результата должен использовать тот же ключ и тело.

| Метод | Путь                      | Назначение                                                                                    |
| ----- | ------------------------- | --------------------------------------------------------------------------------------------- |
| GET   | /config, /organizations   | Публичные настройки и организации                                                             |
| POST  | /auth/login               | email, password, organizationId                                                               |
| POST  | /auth/logout              | Завершить сессию                                                                              |
| POST  | /auth/demo                | role, organizationId; только явно включённый Development                                      |
| GET   | /me                       | Текущий пользователь и правила организации                                                    |
| GET   | /books                    | Книги своей организации, available, total, queueCount, favorite                               |
| GET   | /books/{id}/copies        | Экземпляры книги своей организации                                                            |
| POST  | /books/{id}/favorite      | enabled: boolean                                                                              |
| GET   | /me/activity              | loans, reservations, notifications текущего пользователя                                      |
| POST  | /notifications/read       | Отметить свои уведомления прочитанными                                                        |
| POST  | /reservations             | bookId; ready при свободном экземпляре, иначе waiting                                         |
| POST  | /reservations/{id}/cancel | Отменить свою активную заявку                                                                 |
| GET   | /staff                    | readers, copies, loans, reservations; только сотрудники                                       |
| POST  | /loans                    | copyId, userId; только сотрудники                                                             |
| POST  | /loans/{id}/return        | Фактический возврат; только сотрудники                                                        |
| POST  | /books                    | title, author, isbn?, category, language, description, cover, publishedYear, copies, location |
| POST  | /books/{id}/edit          | Поля книги; copies/location не изменяют экземпляры                                            |
| POST  | /books/{id}/archive       | Архивировать книгу без активных операций                                                      |
| POST  | /admin/users              | name, email, password, role                                                                   |
| POST  | /admin/users/{id}         | role, active, password?; сброс сессий                                                         |
| POST  | /admin/settings           | loanDays 1–90, holdHours 1–168                                                                |

Успешная операция выдачи/брони возвращает `{ "id": 123, "success": true }`. Ошибка: `{ "status": 409, "code": "ALREADY_QUEUED", "traceId": "..." }`. Серверные ошибки могут содержать только code и traceId. Клиент использует локализованные сообщения по code. 401 — нужна сессия, 403 — запрещено, 404 — объект недоступен, 409 — бизнес-конфликт, 429 — лимит попыток входа, 503 — БД недоступна.

Состояния заявки: waiting, ready, completed, cancelled, expired. Active=true только для waiting/ready. Состояния экземпляра: available, held, loaned, withdrawn. Выдача открыта при returnedAt=null, просрочка определяется по dueAt.
