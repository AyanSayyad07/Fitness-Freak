package com.fitnessstudio.staff.dto;

import java.time.Instant;
import java.util.UUID;

public record StaffResponse(
        UUID id,
        UUID userId,
        String fullName,
        String email,
        String phone,
        Instant createdAt,
        Instant updatedAt
) {
}