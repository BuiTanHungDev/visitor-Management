
package com.visitor.management.gate.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class AttendanceResponse {

    private UUID attendanceId;
    private UUID registrationId;
    private UUID participantId;
    private String participantName;
    private Boolean representative;

    private String status;

    // Xác nhận vào cổng
    private OffsetDateTime checkedInAt;
    private UUID checkedInBy;
    private String checkedInByName;

    // Xác nhận ra cổng
    private OffsetDateTime gateExitConfirmedAt;
    private UUID gateExitConfirmedBy;
    private String gateExitConfirmedByName;

    private String notes;
}
