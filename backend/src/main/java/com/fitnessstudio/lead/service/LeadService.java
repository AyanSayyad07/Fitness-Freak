package com.fitnessstudio.lead.service;

import com.fitnessstudio.lead.Lead;
import com.fitnessstudio.lead.LeadRepository;
import com.fitnessstudio.lead.LeadStatus;
import com.fitnessstudio.lead.dto.CreateLeadRequest;
import com.fitnessstudio.lead.dto.PublicLeadRequest;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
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
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Lead not found"
                ));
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
        lead.setInterestedIn(normalizeInterest(request.interestedIn()));
        lead.setSource("Website");
        lead.setStatus(LeadStatus.NEW);
        lead.setNotes(
                request.message() == null || request.message().isBlank()
                        ? null
                        : request.message().trim()
        );

        return leadRepository.save(lead);
    }

    public Lead createLead(CreateLeadRequest request) {
        Lead lead = new Lead();
        lead.setFullName(request.fullName().trim());
        lead.setPhone(request.phone().trim());
        lead.setEmail(
                request.email() == null || request.email().isBlank()
                        ? null
                        : request.email().trim()
        );
        lead.setInterestedIn(normalizeInterest(request.interestedIn()));
        lead.setSource(
                request.source() == null || request.source().isBlank()
                        ? "Walk-in"
                        : request.source().trim()
        );
        lead.setStatus(LeadStatus.NEW);
        lead.setNotes(
                request.notes() == null || request.notes().isBlank()
                        ? null
                        : request.notes().trim()
        );

        return leadRepository.save(lead);
    }

    private String normalizeInterest(String rawInterest) {
        String interest = rawInterest.trim().toUpperCase().replace(' ', '_');

        if (interest.equals("GYM_&_FITNESS") || interest.equals("GYM & FITNESS")) {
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

        return interest;
    }

    public Lead updateLeadStatus(UUID leadId, LeadStatus status) {

        Lead lead = getLeadById(leadId);
        lead.setStatus(status);

        return leadRepository.save(lead);
    }

    public Lead updateLeadFollowUp(UUID leadId, Instant followUpAt, String notes) {
        Lead lead = getLeadById(leadId);
        lead.setFollowUpAt(followUpAt);
        lead.setNotes(
                notes == null || notes.isBlank()
                        ? null
                        : notes.trim()
        );
        return leadRepository.save(lead);
    }

    public Lead assignLeadToStaff(UUID leadId, UUID staffId) {

        Lead lead = getLeadById(leadId);

        if (staffId == null) {
            lead.setAssignedTo(null);
            return leadRepository.save(lead);
        }

        User staff = userRepository.findById(staffId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"
                ));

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