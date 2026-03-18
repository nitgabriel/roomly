package com.roomly.household.dto;

import java.util.UUID;

public record MemberResponse(UUID id, String name, String role) {}
