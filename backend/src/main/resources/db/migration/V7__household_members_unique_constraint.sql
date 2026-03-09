-- Prevent a user from joining the same household more than once
ALTER TABLE household_members
    ADD CONSTRAINT uq_household_members_household_user UNIQUE (household_id, user_id);
