package com.fitnessstudio.lead.service;

import com.fitnessstudio.lead.Lead;
import com.fitnessstudio.lead.LeadRepository;
import com.fitnessstudio.lead.LeadStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class LeadService {

    private final LeadRepository leadRepository;

    public LeadService(LeadRepository leadRepository) {
        this.leadRepository = leadRepository;
    }

    @Transactional(readOnly = true)
    public List<Lead> getAllLeads() {
        return leadRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Lead getLeadById(UUID leadId) {
        return leadRepository.findById(leadId)
                .orElseThrow(() -> new RuntimeException("Lead not found"));
    }

    @Transactional(readOnly = true)
    public List<Lead> getLeadsByStatus(LeadStatus status) {
        return leadRepository.findByStatus(status);
    }

    @Transactional(readOnly = true)
    public List<Lead> getLeadsAssignedTo(UUID staffId) {
        return leadRepository.findByAssignedToId(staffId);
    }

    @Transactional(readOnly = true)
    public List<Lead> getLeadsByPhone(String phone) {
        return leadRepository.findByPhone(phone);
    }

    @Transactional(readOnly = true)
    public List<Lead> getLeadsByEmail(String email) {
        return leadRepository.findByEmail(email);
    }
}