---
id: domain.analytics
status: draft
applies: [web, server, dto]
implementation: none
---

# Analytics и capital

## Постановка задачи

Графики дохода/расхода и итоги в валюте отчёта.

## Правила и инварианты

- Carbon Charts; фильтры по дате / счёту / createdBy / категории / валюте.
- Никогда не суммировать операции в разных валютах без конвертации.
- Производительность: индексы, агрегаты, материализованные представления — по результатам профилирования; не Redis «на всякий случай».

### Сводка за период (без конвертации)

- Считает сервер SQL-агрегатом; web не загружает ledger ради итогов.
- Период — `from`..`to` по `transactionDate`, обе границы включительно. Необязательный фильтр `accountIds`; по умолчанию — все активные счета.
- Итоги группируются **по валюте**: на каждую валюту `income`, `expense`, `net = income − expense`. Строки разных валют не складываются.
- Переводы (`TRANSFER_IN` / `TRANSFER_OUT`) в доход и расход не входят.
- Текущий капитал по валюте — сумма `Account.balance` активных счетов этой валюты ([`account-balance.md`](./account-balance.md)), не зависит от периода.
- Операции на soft-deleted счетах в сводку не входят.
- Ряд для графика: те же итоги, разбитые на корзины `day` | `month` по `transactionDate`, по валюте. Пустые корзины внутри периода возвращаются с нулями.

## Контракты

- `@balance/dto/analytics` (новый домен):
  - `GET /analytics/summary?from&to&accountIds` → `{ from, to, totals: { currency, income, expense, net }[], capital: { currency, balance }[] }`;
  - `GET /analytics/cashflow?from&to&granularity&accountIds` → `{ from, to, granularity, points: { bucket, currency, income, expense }[] }`.
- Суммы — decimal-строки; `from`/`to`/`bucket` — `YYYY-MM-DD`.

## Поведение на web

- Summary на Dashboard показывает итоги по всем счетам за выбранный preset, отдельный tile или строку на валюту. Выбор счёта в ленте на summary не влияет.
- График — Carbon Charts поверх `cashflow`; empty / loading / error.

## Поведение на server

- Аутентификация обязательна. Агрегаты по существующим индексам `transactions` (`deleted_at IS NULL`, `transaction_date`, `account_id`).
- `from > to` или период длиннее лимита из `constraints/` → `400` с кодом `ANALYTICS_VALIDATION_FAILED`.

## Нужно сделать

- dto `analytics`, endpoints `summary` и `cashflow`, тесты на группировку по валюте и исключение переводов.
- web: summary по всем счетам, график cashflow.

## Связанное

- [`currency.md`](./currency.md), [`account-balance.md`](./account-balance.md)
- ADR-0015
