package com.fitnessstudio.notification;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.notification.dto.AnnouncementRequest;
import com.fitnessstudio.notification.dto.AnnouncementResponse;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserStatus;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final ClientRepository clientRepository;
    private final EmailService emailService;

    public NotificationService(
            NotificationRepository notificationRepository,
            ClientRepository clientRepository,
            EmailService emailService) {

        this.notificationRepository = notificationRepository;
        this.clientRepository = clientRepository;
        this.emailService = emailService;
    }

    @Transactional(readOnly = true)
    public List<Notification> getUserNotifications(UUID userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<Notification> getUnreadNotifications(UUID userId) {
        return notificationRepository.findByUserIdAndReadFalse(userId);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByType(NotificationType type) {
        return notificationRepository.findByType(type);
    }

    public Notification markAsRead(UUID notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Notification not found"
                ));

        notification.setRead(true);

        return notificationRepository.save(notification);
    }

    public Notification createNotification(Notification notification) {
        return notificationRepository.save(notification);
    }

    public AnnouncementResponse sendAnnouncement(AnnouncementRequest request) {

        List<Client> recipients = resolveRecipients(request.clientIds());

        if (recipients.isEmpty()) {
            throw new IllegalArgumentException("No eligible clients found.");
        }

        int emailsSent = 0;
        int emailsFailed = 0;
        int emailsNotRequested = 0;
        int notificationsCreated = 0;

        List<Notification> notifications = new ArrayList<>();

        for (Client client : recipients) {

            User user = client.getUser();

            Notification notification = new Notification();
            notification.setUser(user);
            notification.setType(NotificationType.GENERAL);
            notification.setTitle(request.title().trim());
            notification.setMessage(request.message().trim());
            notification.setSentAt(Instant.now());

            if (!Boolean.TRUE.equals(request.sendEmail())) {

                notification.setEmailStatus(EmailDeliveryStatus.NOT_REQUESTED);
                emailsNotRequested++;

            } else {

                try {
                    emailService.sendAnnouncementEmail(
                            user.getEmail(),
                            user.getFullName(),
                            request.title().trim(),
                            request.message().trim()
                    );

                    notification.setEmailStatus(EmailDeliveryStatus.SENT);
                    emailsSent++;

                } catch (Exception exception) {

                    notification.setEmailStatus(EmailDeliveryStatus.FAILED);
                    notification.setEmailError(
                            exception.getMessage() == null
                                    ? "Email delivery failed."
                                    : exception.getMessage()
                    );

                    emailsFailed++;
                }
            }

            notifications.add(notification);
        }

        notificationRepository.saveAll(notifications);
        notificationsCreated = notifications.size();

        return new AnnouncementResponse(
                recipients.size(),
                notificationsCreated,
                emailsSent,
                emailsFailed,
                emailsNotRequested
        );
    }

    private List<Client> resolveRecipients(List<UUID> clientIds) {

        if (clientIds == null || clientIds.isEmpty()) {
            return clientRepository.findEligibleNotificationRecipients(
                    ClientStatus.ACTIVE,
                    Role.CLIENT,
                    UserStatus.ACTIVE
            );
        }

        Set<UUID> uniqueIds = new HashSet<>(clientIds);

        if (uniqueIds.size() != clientIds.size()) {
            throw new IllegalArgumentException(
                    "Duplicate client IDs are not allowed."
            );
        }

        List<Client> recipients = clientRepository.findAllById(uniqueIds);

        if (recipients.size() != uniqueIds.size()) {
            throw new IllegalArgumentException(
                    "One or more selected clients were not found."
            );
        }

        for (Client client : recipients) {

            User user = client.getUser();

            if (client.getStatus() != ClientStatus.ACTIVE
                    || user == null
                    || user.getRole() != Role.CLIENT
                    || user.getStatus() != UserStatus.ACTIVE) {

                throw new IllegalArgumentException(
                        "Selected clients must have active client accounts."
                );
            }
        }

        return recipients;
    }
}