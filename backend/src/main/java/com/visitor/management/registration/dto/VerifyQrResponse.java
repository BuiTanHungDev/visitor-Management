
package com.visitor.management.registration.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record VerifyQrResponse(
        boolean valid,
        String message,
        UUID registrationId,
        String registrationCode,
        LocalDate visitDate,
        LocalTime expectedArrivalTime,
        LocalTime expectedDepartureTime,
        String soldierName,
        String soldierRank,
        String registrantName,
        List<RegistrationParticipantResponse> participants
) {
}
