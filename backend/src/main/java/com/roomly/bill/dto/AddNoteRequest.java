package com.roomly.bill.dto;

import jakarta.validation.constraints.NotBlank;

public record AddNoteRequest(
    @NotBlank(message = "Note content cannot be empty")
    String content
) {}
