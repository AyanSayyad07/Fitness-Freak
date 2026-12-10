
package com.fitnessstudio.notification;

public record AccountInvitationEvent(
        String recipientEmail,
        String recipientName,
        String activationToken
) {
}

