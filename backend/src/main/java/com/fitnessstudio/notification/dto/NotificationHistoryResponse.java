package com.fitnessstudio.notification.dto;

import com.fitnessstudio.notification.EmailDeliveryStatus;
import com.fitnessstudio.notification.NotificationType;

import java.time.Instant;
import java.util.UUID;

public record NotificationHistoryResponse(
        UUID id,
        UUID userId,
        String recipientName,
        String recipientEmail,
        NotificationType type,
        String title,
        String message,
        boolean read,
        EmailDeliveryStatus emailStatus,
        String emailError,
        Instant sentAt,
        Instant createdAt
) {
}