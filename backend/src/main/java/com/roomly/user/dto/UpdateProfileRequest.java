package com.roomly.user.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record UpdateProfileRequest(
    @Size(min = 1, message = "Name cannot be empty")
    String name,

    @DecimalMin(value = "0.0", inclusive = true, message = "Monthly income cannot be negative")
    BigDecimal monthlyIncome
) {}
