
package com.fitnessstudio.attendance.dto;

import java.time.Instant;
import java.util.UUID;

public record AttendanceResponse(
        UUID id,
        UUID clientId,
        String clientName,
        UUID membershipId,
        String membershipPlanName,
        Instant checkInAt,
        Instant checkOutAt,
        String checkedInByName,
        String checkedOutByName,
        String notes
) {}
