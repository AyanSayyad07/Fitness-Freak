package com.fitnessstudio.lead.service;

import com.fitnessstudio.lead.Lead;
import com.fitnessstudio.lead.LeadRepository;
import com.fitnessstudio.lead.LeadStatus;
import com.fitnessstudio.lead.dto.PublicLeadRequest;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class LeadService {

    private final LeadRepository leadRepository;
    private final UserRepository userRepository;

    public LeadService(
            LeadRepository leadRepository,
            UserRepository userRepository) {

        this.leadRepository = leadRepository;
        this.userRepository = userRepository;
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

    public Lead createPublicLead(PublicLeadRequest request) {

        Lead lead = new Lead();

        lead.setFullName(request.fullName().trim());
        lead.setPhone(request.phone().trim());

        String interest = request.interestedIn().trim().toUpperCase();

        if (interest.equals("GYM & FITNESS")) {
            interest = "GYM";
        }

        if (!List.of(
                "GYM",
                "YOGA",
                "COMBINED",
                "PERSONAL_TRAINING",
                "GROUP_FITNESS",
                "OTHER"
        ).contains(interest)) {
            throw new IllegalArgumentException("Invalid interest selected");
        }

        lead.setInterestedIn(interest);
        lead.setSource("Website");
        lead.setStatus(LeadStatus.NEW);

        lead.setNotes(
                request.message() == null || request.message().isBlank()
                        ? null
                        : request.message().trim()
        );

        return leadRepository.save(lead);
    }

    public Lead updateLeadStatus(UUID leadId, LeadStatus status) {

        Lead lead = getLeadById(leadId);
        lead.setStatus(status);

        return leadRepository.save(lead);
    }

    public Lead assignLeadToStaff(UUID leadId, UUID staffId) {

        Lead lead = getLeadById(leadId);

        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> new RuntimeException("Staff member not found"));

        if (staff.getRole() != Role.STAFF) {
            throw new IllegalArgumentException(
                    "Leads can only be assigned to STAFF members"
            );
        }

        if (staff.getStatus() != UserStatus.ACTIVE) {
            throw new IllegalArgumentException(
                    "Only active staff members can receive leads"
            );
        }

        lead.setAssignedTo(staff);

        return leadRepository.save(lead);
    }
}