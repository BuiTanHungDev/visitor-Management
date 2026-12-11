
package com.visitor.management.gate.dto;

import java.util.UUID;

public record UnitReportItemResponse(
        UUID organizationUnitId,
        String organizationUnitCode,
        String organizationUnitName,
        String organizationUnitPath,
        long registrationCount,
        long participantCount,
        long checkedInCount,
        long checkedOutCount
) {
}
