ALTER TABLE transactions
    ALTER COLUMN transaction_date TYPE date
    USING ((transaction_date AT TIME ZONE 'UTC')::date);
