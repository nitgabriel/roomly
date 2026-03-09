package com.roomly.bill.dto;

import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateBillRequest(
    String title,
    String description,
    LocalDate dueDate,
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    BigDecimal totalAmount
) {}
