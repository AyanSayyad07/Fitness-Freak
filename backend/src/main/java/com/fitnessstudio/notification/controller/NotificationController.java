package com.fitnessstudio.notification.controller;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.notification.Notification;
import com.fitnessstudio.notification.NotificationService;
import com.fitnessstudio.notification.NotificationType;
import com.fitnessstudio.notification.dto.AnnouncementRequest;
import com.fitnessstudio.notification.dto.AnnouncementResponse;
import com.fitnessstudio.notification.dto.NotificationHistoryResponse;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.UserStatus;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final ClientRepository clientRepository;

    public NotificationController(
            NotificationService notificationService,
            ClientRepository clientRepository) {
        this.notificationService = notificationService;
        this.clientRepository = clientRepository;
    }

    @PostMapping("/announcements")
    public AnnouncementResponse sendAnnouncement(
            @Valid @RequestBody AnnouncementRequest request) {

        if (request.title().trim().isEmpty()
                || request.message().trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Title and message are required."
            );
        }

        return notificationService.sendAnnouncement(request);
    }

    @GetMapping("/recipients")
    public List<RecipientResponse> getRecipients() {

        return clientRepository.findEligibleNotificationRecipients(
                ClientStatus.ACTIVE,
                Role.CLIENT,
                UserStatus.ACTIVE
        ).stream()
                .map(client -> new RecipientResponse(
                        client.getId(),
                        client.getUser().getFullName(),
                        client.getUser().getEmail()
                ))
                .toList();
    }

    @GetMapping("/history")
    public List<NotificationHistoryResponse> getHistory() {

        return notificationService.getNotificationsByType(
                NotificationType.GENERAL
        ).stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(this::toHistoryResponse)
                .toList();
    }

    @PatchMapping("/{notificationId}/read")
    public NotificationHistoryResponse markAsRead(
            @PathVariable UUID notificationId) {

        Notification notification =
                notificationService.markAsRead(notificationId);

        return toHistoryResponse(notification);
    }

    private NotificationHistoryResponse toHistoryResponse(
            Notification notification) {

        return new NotificationHistoryResponse(
                notification.getId(),
                notification.getUser().getId(),
                notification.getUser().getFullName(),
                notification.getUser().getEmail(),
                notification.getType(),
                notification.getTitle(),
                notification.getMessage(),
                notification.isRead(),
                notification.getEmailStatus(),
                notification.getEmailError(),
                notification.getSentAt(),
                notification.getCreatedAt()
        );
    }

    public record RecipientResponse(
            UUID clientId,
            String fullName,
            String email
    ) {
    }
}