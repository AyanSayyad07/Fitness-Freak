package com.fitnessstudio.lead.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record AssignLeadRequest(
        @NotNull(message = "Staff ID is required")
        UUID staffId
) {}