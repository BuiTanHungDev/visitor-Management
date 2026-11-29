
package com.visitor.management.registration.dto;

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

    private OffsetDateTime checkedInAt;
    private UUID checkedInBy;
    private String checkedInByName;

    private OffsetDateTime unitExitConfirmedAt;
    private UUID unitExitConfirmedBy;
    private String unitExitConfirmedByName;

    private OffsetDateTime gateExitConfirmedAt;
    private UUID gateExitConfirmedBy;
    private String gateExitConfirmedByName;

    private String notes;
}
