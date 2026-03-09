package com.roomly.bill.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

public record CreateBillRequest(
    @NotBlank(message = "Title is required")
    String title,

    String description,

    @NotNull(message = "Due date is required")
    LocalDate dueDate,

    @NotNull
    @Pattern(regexp = "ONCE|MONTHLY|WEEKLY", message = "Recurrence must be ONCE, MONTHLY or WEEKLY")
    String recurrence,

    @NotNull
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    BigDecimal totalAmount,

    @NotNull
    @Pattern(regexp = "EQUAL|PERCENTAGE|INCOME_RATIO", message = "Split mode must be EQUAL, PERCENTAGE or INCOME_RATIO")
    String splitMode,

    Map<UUID, BigDecimal> percentages
) {}
