package com.fitnessstudio.classbooking.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record YogaBookingRequest(

        @NotNull(message = "Session ID is required")
        UUID sessionId,

        @NotNull(message = "Client ID is required")
        UUID clientId

) {}