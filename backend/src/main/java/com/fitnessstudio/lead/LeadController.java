package com.fitnessstudio.lead;

import com.fitnessstudio.lead.dto.PublicLeadRequest;
import com.fitnessstudio.lead.service.LeadService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leads")
public class LeadController {

    private final LeadService leadService;

    public LeadController(LeadService leadService) {
        this.leadService = leadService;
    }

    @PostMapping("/public")
    @ResponseStatus(HttpStatus.CREATED)
    public void createPublicLead(
            @Valid @RequestBody PublicLeadRequest request) {

        leadService.createPublicLead(request);
    }
}