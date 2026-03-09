package com.roomly.auth.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record RegisterRequest(
    @NotBlank(message = "Name is required")
    String name,

    @NotBlank
    @Email(message = "Invalid email address")
    String email,

    @NotBlank
    @Size(min = 8, message = "Password must be at least 8 characters")
    String password,

    @DecimalMin(value = "0.0", inclusive = true, message = "Monthly income cannot be negative")
    BigDecimal monthlyIncome
) {}
