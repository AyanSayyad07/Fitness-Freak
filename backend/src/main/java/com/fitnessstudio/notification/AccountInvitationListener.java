
package com.fitnessstudio.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class AccountInvitationListener {

    private static final Logger logger =
            LoggerFactory.getLogger(AccountInvitationListener.class);

    private final EmailService emailService;

    public AccountInvitationListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleAccountInvitation(AccountInvitationEvent event) {

        try {
            emailService.sendActivationEmail(
                    event.recipientEmail(),
                    event.recipientName(),
                    event.activationToken()
            );

            logger.info(
                    "Account invitation email sent to {}",
                    event.recipientEmail()
            );

        } catch (Exception exception) {

            logger.error(
                    "Failed to send account invitation email to {}",
                    event.recipientEmail(),
                    exception
            );
        }
    }
}
