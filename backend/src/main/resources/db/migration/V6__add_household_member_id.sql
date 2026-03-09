-- R2DBC requires a single @Id column; add surrogate id to household_members
ALTER TABLE household_members ADD COLUMN id UUID DEFAULT gen_random_uuid();
UPDATE household_members SET id = gen_random_uuid() WHERE id IS NULL;
ALTER TABLE household_members ALTER COLUMN id SET NOT NULL;
