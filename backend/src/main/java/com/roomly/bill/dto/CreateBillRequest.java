package com.roomly.bill.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

public record CreateBillRequest(
    String title,
    String description,
    LocalDate dueDate,
    String recurrence,
    BigDecimal totalAmount,
    String splitMode,
    Map<UUID, BigDecimal> percentages
) {}
