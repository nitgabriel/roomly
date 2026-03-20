-- Indexes for common query patterns
CREATE INDEX idx_household_members_user_id ON household_members(user_id);
CREATE INDEX idx_bills_household_id ON bills(household_id);

-- Prevent duplicate splits for same user on same bill
ALTER TABLE bill_splits
    ADD CONSTRAINT uq_bill_splits_bill_user UNIQUE (bill_id, user_id);

-- Enforce positive monetary values
ALTER TABLE bills
    ADD CONSTRAINT chk_bills_total_amount_positive CHECK (total_amount > 0);

ALTER TABLE bill_splits
    ADD CONSTRAINT chk_bill_splits_amount_positive CHECK (amount_owed > 0);
