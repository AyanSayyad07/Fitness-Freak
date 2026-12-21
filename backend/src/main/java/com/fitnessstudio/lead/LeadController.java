package com.fitnessstudio.lead;

import com.fitnessstudio.lead.dto.AssignLeadRequest;
import com.fitnessstudio.lead.dto.LeadResponse;
import com.fitnessstudio.lead.dto.PublicLeadRequest;
import com.fitnessstudio.lead.dto.UpdateLeadStatusRequest;
import com.fitnessstudio.lead.service.LeadService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/leads")
public class LeadController {

    private final LeadService leadService;

    public LeadController(LeadService leadService) {
        this.leadService = leadService;
    }

    // Public website enquiry submission
    @PostMapping("/public")
    @ResponseStatus(HttpStatus.CREATED)
    public void createPublicLead(
            @Valid @RequestBody PublicLeadRequest request) {

        leadService.createPublicLead(request);
    }

    // View all leads in the admin panel
    @GetMapping
    public List<LeadResponse> getAllLeads() {

        return leadService.getAllLeads()
                .stream()
                .map(LeadResponse::from)
                .toList();
    }

    // Update lead status
    @PatchMapping("/{leadId}/status")
    public LeadResponse updateLeadStatus(
            @PathVariable UUID leadId,
            @Valid @RequestBody UpdateLeadStatusRequest request) {

        return LeadResponse.from(
                leadService.updateLeadStatus(leadId, request.status())
        );
    }

    // Assign lead to a staff member
    @PatchMapping("/{leadId}/assign")
    public LeadResponse assignLead(
            @PathVariable UUID leadId,
            @Valid @RequestBody AssignLeadRequest request) {

        return LeadResponse.from(
                leadService.assignLeadToStaff(
                        leadId,
                        request.staffId()
                )
        );
    }
}