---
id: domain.account-balance
status: draft
applies: [web, server, dto]
implementation: none
---

# Баланс счёта

## Постановка задачи

Текущий баланс каждого счёта отдаёт сервер. Web не загружает журнал операций ради суммы. Решение — ADR-0015.

## Правила и инварианты

- Баланс = `initialBalance` + `INCOME` + `TRANSFER_IN` − `EXPENSE` − `TRANSFER_OUT` по не удалённым операциям счёта, в валюте счёта. Учитываются все операции счёта. Новых операций с будущей `transactionDate` не бывает ([`transactions.md`](./transactions.md)).
- Источник истины — ledger. `accounts.balance` — хранимый кэш этой формулы.
- Кэш меняется только в той же DB-транзакции, что и мутация ledger:
  - создание дохода / расхода — `±amount` на счёт операции;
  - перевод — `−amount` на счёт-источник и `+amount` на счёт-получатель, оба счёта блокируются в порядке `id`;
  - soft-delete операции — обратная дельта; у перевода — по обеим ногам;
  - исправление операции — обратная дельта исходной и дельта новой в одной DB-транзакции.
- Расход и `TRANSFER_OUT` применяются только при `balance >= amount` в момент записи (под row lock). Иначе `TRANSACTION_INSUFFICIENT_FUNDS`, ledger и кэш не меняются.
- Изменение `balance` **не** увеличивает `accounts.version`. `version` защищает правку имени и иконки; чужая операция не должна давать `409` при переименовании.
- Soft-delete счёта не обнуляет `balance`. Удалённый счёт не входит в итоги.
- Повтор мутации с тем же `operationId` (после `transactions-operation-id`) не применяет дельту второй раз.

### Сверка

- Команда сервера пересчитывает derive по ledger для каждого счёта и сравнивает с `balance`.
- Расхождение логируется (`accountId`, stored, derived) и исправляется до derived. Совпадение не логируется.
- Расписание — внешнее (cron деплоя, техокно). Сверка блокирует строку счёта на время сравнения и записи; конкурентная мутация ждёт.

## Контракты

- `@balance/dto/accounts`: `Account.balance: string` (decimal-safe, в `Account.currency`).
- Ответы создания транзакции, перевода, замены и удаления возвращают новый баланс затронутых счетов: `accountBalances: readonly { accountId, balance, currency }[]`.

## Поведение на web

- Tiles счетов и summary берут `Account.balance`; `AccountBalance.derive` на web не вызывается.
- После мутации web применяет `accountBalances` из ответа к кэшу счетов, без перезагрузки ledger.
- История транзакций выбранного счёта грузится постранично (cursor, infinite scroll / «Загрузить ещё»); `fetchAllTransactions` удаляется.
- Перед отправкой расхода форма может предупредить по `Account.balance`, но решение принимает сервер.

## Поведение на server

- Миграция добавляет `accounts.balance NUMERIC(20,2) NOT NULL` и заполняет его derive-значением по текущему ledger в той же миграции.
- `assertSufficientOutboundFunds` с чтением ledger заменяется условным `UPDATE accounts … WHERE balance >= amount` в DB-транзакции записи.
- `GET /accounts` и `GET /accounts/:id` отдают `balance`.

## Вне целей

- Баланс на произвольную прошлую дату и история баланса.
- Конвертация валют и общий баланс в одной валюте (`exchange-rates`, `capital-analytics-api`).
- Запрет отрицательного баланса при удалении дохода или `TRANSFER_IN` (поведение не меняется).

## Нужно сделать

- (миграция) колонка `accounts.balance` + backfill.
- server: дельты в репозиториях транзакций, атомарная проверка средств, команда сверки.
- dto: `Account.balance`, `accountBalances` в ответах мутаций.
- web: tiles/summary на `Account.balance`, пагинируемая история.

## Связанное

- ADR-0005, ADR-0015
- [`accounts.md`](./accounts.md), [`transactions.md`](./transactions.md), [`analytics.md`](./analytics.md)
- [`idempotency-concurrency.md`](./idempotency-concurrency.md)
