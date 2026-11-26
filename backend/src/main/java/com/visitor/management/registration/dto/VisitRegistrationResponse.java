
package com.visitor.management.registration.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record VisitRegistrationResponse(
        UUID id,
        String registrationCode,

        UUID soldierId,
        String soldierName,
        String soldierRank,

        UUID registrantVisitorId,
        String registrantName,

        String registrationChannel,

        LocalDate visitDate,
        LocalTime expectedArrivalTime,
        LocalTime expectedDepartureTime,

        String purpose,
        String notes,

        String status,

        String qrToken,

        List<RegistrationParticipantResponse> participants,

        Instant createdAt,
        Instant updatedAt) {
}
