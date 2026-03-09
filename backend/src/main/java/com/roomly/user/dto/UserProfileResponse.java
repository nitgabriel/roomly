package com.roomly.user.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record UserProfileResponse(UUID id, String name, String email, BigDecimal monthlyIncome) {}
