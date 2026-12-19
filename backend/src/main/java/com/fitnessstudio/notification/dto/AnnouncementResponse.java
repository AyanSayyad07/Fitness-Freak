package com.fitnessstudio.notification.dto;

public record AnnouncementResponse(
        int totalRecipients,
        int notificationsCreated,
        int emailsSent,
        int emailsFailed,
        int emailsNotRequested
) {
}