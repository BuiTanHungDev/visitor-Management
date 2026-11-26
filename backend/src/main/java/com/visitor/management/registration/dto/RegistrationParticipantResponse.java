
package com.visitor.management.registration.dto;

import java.util.UUID;

public record RegistrationParticipantResponse(
        UUID participantId,
        UUID visitorId,
        String fullName,
        String phone,
        Boolean representative,
        String status,
        String notes
) {
}
