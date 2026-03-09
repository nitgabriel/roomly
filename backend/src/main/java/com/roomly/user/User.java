package com.roomly.user;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("users")
public record User(
    @Id UUID id,
    String name,
    String email,
    @Column("password_hash") String passwordHash,
    @Column("monthly_income") BigDecimal monthlyIncome,
    @Column("created_at") OffsetDateTime createdAt
) {}
