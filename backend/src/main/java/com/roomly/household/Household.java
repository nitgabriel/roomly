package com.roomly.household;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("households")
public record Household(
    @Id UUID id,
    String name,
    @Column("invite_code") String inviteCode,
    @Column("created_by") UUID createdBy,
    @Column("created_at") OffsetDateTime createdAt
) {}
