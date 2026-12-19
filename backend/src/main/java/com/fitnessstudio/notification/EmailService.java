package com.fitnessstudio.notification;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromEmail;

    @Value("${app.activation.base-url}")
    private String activationBaseUrl;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendActivationEmail(
            String recipientEmail,
            String recipientName,
            String activationToken) {

        String activationLink =
                activationBaseUrl + "/activate?token=" + activationToken;

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(fromEmail);
        message.setTo(recipientEmail);
        message.setSubject("Activate Your Fitness Freak Account");

        message.setText(
                "Hello " + recipientName + ",\n\n"
                + "Your Fitness Freak account has been created.\n\n"
                + "Click the link below to activate your account "
                + "and create your password:\n\n"
                + activationLink + "\n\n"
                + "This activation link is valid for 24 hours.\n\n"
                + "If you did not expect this invitation, please ignore this email.\n\n"
                + "Regards,\n"
                + "Fitness Freak Team"
        );

        mailSender.send(message);
    }

    public void sendAnnouncementEmail(
            String recipientEmail,
            String recipientName,
            String title,
            String content) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(fromEmail);
        message.setTo(recipientEmail);
        message.setSubject(title);

        message.setText(
                "Hello " + recipientName + ",\n\n"
                + content + "\n\n"
                + "Regards,\n"
                + "Fitness Freak Team"
        );

        mailSender.send(message);
    }
}