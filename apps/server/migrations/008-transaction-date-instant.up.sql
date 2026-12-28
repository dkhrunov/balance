ALTER TABLE transactions
    ALTER COLUMN transaction_date TYPE timestamptz
    USING (transaction_date::timestamp AT TIME ZONE 'UTC');
