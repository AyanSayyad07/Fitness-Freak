
package com.fitnessstudio.classbooking.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record YogaSessionRequest(

        @NotNull(message = "Batch ID is required")
        UUID batchId,

        @NotNull(message = "Session date is required")
        LocalDate sessionDate

) {}
