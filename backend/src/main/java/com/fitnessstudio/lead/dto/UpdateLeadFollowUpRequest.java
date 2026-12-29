package com.fitnessstudio.lead.dto;

import jakarta.validation.constraints.Size;
import java.time.Instant;

public record UpdateLeadFollowUpRequest(
        Instant followUpAt,

        @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
        String notes
) {}
