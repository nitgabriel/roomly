package com.roomly.auth.dto;
import java.math.BigDecimal;
public record RegisterRequest(String name, String email, String password, BigDecimal monthlyIncome) {}
