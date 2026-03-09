package com.roomly.sse;

import java.time.OffsetDateTime;
import java.util.UUID;

public record BillEvent(
    String type,
    UUID billId,
    UUID splitId,
    UUID triggeredBy,
    OffsetDateTime timestamp
) {}
