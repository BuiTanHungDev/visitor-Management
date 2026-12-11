
package com.visitor.management.gate.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record GateVisitorDetailResponse(
        UUID id,
        UUID registrationId,
        String visitorName,
        String idNumber,
        String phoneNumber,
        String relationship,
        String soldierName,
        String soldierRank,
        UUID unitId,
        String unitCode,
        String unitName,
        String unitPath,
        LocalDate visitDate,
        OffsetDateTime checkInTime,
        OffsetDateTime checkOutTime,
        String checkedInBy,
        String checkedOutBy,
        String note,
        String status
) {
}
