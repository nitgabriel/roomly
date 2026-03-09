package com.roomly.bill;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bills")
public record Bill(
    @Id UUID id,
    @Column("household_id") UUID householdId,
    String title,
    String description,
    @Column("due_date") LocalDate dueDate,
    String recurrence,
    @Column("total_amount") BigDecimal totalAmount,
    @Column("split_mode") String splitMode,
    @Column("created_by") UUID createdBy,
    @Column("created_at") OffsetDateTime createdAt
) {}
