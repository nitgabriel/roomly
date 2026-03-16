package com.roomly.bill;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bill_splits")
public record BillSplit(
    @Id UUID id,
    @Column("bill_id") UUID billId,
    @Column("user_id") UUID userId,
    @Column("amount_owed") BigDecimal amountOwed,
    @Column("paid_at") OffsetDateTime paidAt,
    @Column("paid_by") UUID paidBy,
    String note,
    BigDecimal percentage
) {}
