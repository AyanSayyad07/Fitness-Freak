package com.fitnessstudio.lead.dto;

import com.fitnessstudio.lead.Lead;
import java.time.Instant;
import java.util.UUID;

public record LeadResponse(
        UUID id,
        String fullName,
        String phone,
        String email,
        String interestedIn,
        String source,
        String status,
        Instant followUpAt,
        String notes,
        UUID assignedStaffId,
        String assignedStaffName
) {
    public static LeadResponse from(Lead lead) {

        return new LeadResponse(
                lead.getId(),
                lead.getFullName(),
                lead.getPhone(),
                lead.getEmail(),
                lead.getInterestedIn(),
                lead.getSource(),
                lead.getStatus().name(),
                lead.getFollowUpAt(),
                lead.getNotes(),
                lead.getAssignedTo() == null
                        ? null
                        : lead.getAssignedTo().getId(),
                lead.getAssignedTo() == null
                        ? null
                        : lead.getAssignedTo().getFullName()
        );
    }
}