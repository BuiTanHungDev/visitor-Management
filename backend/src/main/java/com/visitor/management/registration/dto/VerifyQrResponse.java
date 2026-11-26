
package com.visitor.management.registration.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record VerifyQrResponse(
        boolean valid,
        String message,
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
