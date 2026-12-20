
package com.fitnessstudio.lead.dto;

import com.fitnessstudio.lead.LeadStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateLeadStatusRequest(

        @NotNull(message = "Lead status is required")
        LeadStatus status

) {}
