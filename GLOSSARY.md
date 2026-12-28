# Balance

One **financial space** where several people keep shared accounts and operations.

## Language

**Financial space** — финансовое пространство:
The single shared place of record for 1–n people. **Account**s in it are shared, not personal.
_Avoid_: workspace, tenant, бюджет семьи

**Account** — счёт:
An account inside one **Financial space**, in one currency.
_Avoid_: wallet, card; кошелёк, карта

**Transaction** — доход / расход:
An income or an expense on one **Account**.
_Avoid_: operation, entry, payment; операция, проводка, платёж

**Transfer** — перевод:
A movement between two **Account**s in the same currency. It is neither income nor an expense.
_Avoid_: exchange, conversion; обмен, конвертация

**Transfer leg** — «ноги» или «плечи» перевода/сделки:
Separate, independent stages or sides of one complex financial operation, settlement, or transfer of funds.
_Avoid_: entry, posting; проводка, операция

**Transaction date** — дата транзакции:
The moment a **Transaction** or a **Transfer** occupies on the timeline. Both **Transfer leg**s share that moment.
_Avoid_: posting date, calendar day; дата проводки, календарный день

**Bucket** — интервал:
One 24-hour slice of a cashflow period. Income and expenses whose **Transaction date** falls in that slice are added together. An empty slice is zero.
_Avoid_: segment, basket; сегмент, корзина

**Ledger** — журнал:
The **Transaction**s and **Transfer leg**s recorded on one **Account**. That **Account**'s balance is the amount it opened with plus this ledger.
_Avoid_: book; книга

**Correction** — исправление:
A replacement of a **Transaction** or a **Transfer**: the original record is withdrawn and a new one takes its place.
_Avoid_: edit, in-place change; редактирование, правка на месте

**Money** — деньги:
An amount together with its currency. The amount is a decimal string, not a floating-point number.
_Avoid_: amount, price; сумма, цена

**Category** — категория:
A class of income or expense. Its kind matches the kind of **Transaction**.
_Avoid_: tag, budget line; тег, статья бюджета

**Attribution** — авторство:
Who created a record (`createdBy`). The record is not owned by that person.
_Avoid_: owner; владелец
