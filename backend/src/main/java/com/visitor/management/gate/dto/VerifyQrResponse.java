package com.visitor.management.gate.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.visitor.management.registration.dto.RegistrationParticipantResponse;

public record VerifyQrResponse(
        boolean valid,
        boolean checkoutOnly,
        boolean completed,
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