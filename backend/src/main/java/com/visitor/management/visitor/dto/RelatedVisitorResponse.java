package com.visitor.management.visitor.dto;

import java.util.UUID;

public record RelatedVisitorResponse(
        UUID visitorId,
        String fullName,
        String phone,
        String relationshipType,
        String note
) {
}