package com.roomly.bill;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bill_notes")
public record BillNote(
    @Id UUID id,
    @Column("bill_id") UUID billId,
    @Column("user_id") UUID userId,
    String content,
    @Column("created_at") OffsetDateTime createdAt
) {}
