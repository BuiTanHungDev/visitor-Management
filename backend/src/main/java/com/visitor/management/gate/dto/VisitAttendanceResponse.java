
package com.visitor.management.gate.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record VisitAttendanceResponse(
        UUID attendanceId,
        UUID participantId,
        String participantName,
        Boolean representative,

        String status,

        // Xác nhận vào cổng
        OffsetDateTime checkedInAt,
        UUID checkedInBy,
        String checkedInByName,

        // Xác nhận ra cổng
        OffsetDateTime gateExitConfirmedAt,
        UUID gateExitConfirmedBy,
        String gateExitConfirmedByName,

        String notes
) {
}
