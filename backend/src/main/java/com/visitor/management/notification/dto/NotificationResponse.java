package com.visitor.management.notification.dto;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record NotificationResponse(
        UUID id,
        UUID notificationId,
        String notificationCode,
        String title,
        String content,
        String notificationType,
        String referenceType,
        UUID referenceId,
        Map<String, Object> metadata,
        Instant createdAt,
        Instant expiresAt,
        Instant readAt,
        boolean read
) {
}