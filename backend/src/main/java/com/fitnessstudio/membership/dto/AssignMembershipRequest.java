
package com.fitnessstudio.membership.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record AssignMembershipRequest(

        @NotNull(message = "Client ID is required")
        UUID clientId,

        @NotNull(message = "Membership plan ID is required")
        UUID planId,

        @NotNull(message = "Membership start date is required")
        LocalDate startDate

) {
}
