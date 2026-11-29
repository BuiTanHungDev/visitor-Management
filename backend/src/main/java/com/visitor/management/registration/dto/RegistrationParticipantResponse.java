package com.visitor.management.registration.dto;

import java.time.LocalDate;
import java.util.UUID;

public record RegistrationParticipantResponse(
        UUID participantId,
        UUID visitorId,
        String fullName,
        LocalDate dateOfBirth,
        String identityDocumentType,
        String identityDocumentNumber,
        String relationshipType,
        String phone,
        Boolean representative,
        String status,
        String notes
) {
}