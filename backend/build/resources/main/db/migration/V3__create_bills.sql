CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id UUID NOT NULL REFERENCES households(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date DATE NOT NULL,
    recurrence VARCHAR(10) NOT NULL CHECK (recurrence IN ('ONCE', 'MONTHLY', 'WEEKLY')),
    total_amount NUMERIC(10, 2) NOT NULL,
    split_mode VARCHAR(15) NOT NULL CHECK (split_mode IN ('EQUAL', 'PERCENTAGE', 'INCOME_RATIO')),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
