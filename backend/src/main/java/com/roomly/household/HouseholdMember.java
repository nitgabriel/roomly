package com.roomly.household;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("household_members")
public record HouseholdMember(
    @Id UUID id,
    @Column("household_id") UUID householdId,
    @Column("user_id") UUID userId,
    String role,
    @Column("joined_at") OffsetDateTime joinedAt
) {}
