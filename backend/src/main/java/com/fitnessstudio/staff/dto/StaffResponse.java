package com.fitnessstudio.staff.dto;

import com.fitnessstudio.user.UserStatus;

import java.time.Instant;
import java.util.UUID;

public record StaffResponse(
        UUID id,
        String fullName,
        String email,
        String phone,
        UserStatus status,
        Instant createdAt,
        Instant updatedAt
) {
}