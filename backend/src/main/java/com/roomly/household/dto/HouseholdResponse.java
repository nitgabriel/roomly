package com.roomly.household.dto;
import java.util.UUID;
public record HouseholdResponse(UUID id, String name, String inviteCode) {}
