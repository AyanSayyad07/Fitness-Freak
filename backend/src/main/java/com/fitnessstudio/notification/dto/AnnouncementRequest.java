package com.fitnessstudio.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record AnnouncementRequest(

        @NotBlank
        @Size(max = 200)
        String title,

        @NotBlank
        String message,

        @NotNull
        Boolean sendEmail,

        List<UUID> clientIds

) {
}