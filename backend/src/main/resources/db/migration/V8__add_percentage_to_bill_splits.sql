ALTER TABLE bill_splits
    ADD COLUMN percentage NUMERIC(5, 2),
    ADD CONSTRAINT chk_bill_splits_percentage
        CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100));
