package com.fitnessstudio.client.dto;

import com.fitnessstudio.client.ClientStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ClientResponse(
        UUID id,
        UUID userId,
        String fullName,
        String email,
        String phone,
        LocalDate dateOfBirth,
        String gender,
        String address,
        String emergencyContactName,
        String emergencyContactPhone,
        String notes,
        ClientStatus status,
        Instant createdAt,
        Instant updatedAt
) {
}