
package com.fitnessstudio.membership.service;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.membership.ClientMembership;
import com.fitnessstudio.membership.ClientMembershipRepository;
import com.fitnessstudio.membership.MembershipPlan;
import com.fitnessstudio.membership.MembershipPlanRepository;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.membership.dto.AssignMembershipRequest;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class MembershipService {

    private static final ZoneId STUDIO_ZONE = ZoneId.of("Asia/Kolkata");

    private final MembershipPlanRepository planRepository;
    private final ClientMembershipRepository membershipRepository;
    private final ClientRepository clientRepository;

    public MembershipService(
            MembershipPlanRepository planRepository,
            ClientMembershipRepository membershipRepository,
            ClientRepository clientRepository) {

        this.planRepository = planRepository;
        this.membershipRepository = membershipRepository;
        this.clientRepository = clientRepository;
    }

    @Transactional(readOnly = true)
    public List<MembershipPlan> getAllPlans() {
        return planRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<MembershipPlan> getActivePlans() {
        return planRepository.findByActiveTrue();
    }

    @Transactional(readOnly = true)
    public MembershipPlan getPlanById(UUID planId) {
        return planRepository.findById(planId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership plan not found"
                ));
    }

    public MembershipPlan createPlan(MembershipPlan plan) {
        validatePlan(plan);
        plan.setName(plan.getName().trim());
        plan.setDescription(
                plan.getDescription() == null || plan.getDescription().isBlank()
                        ? null
                        : plan.getDescription().trim()
        );
        return planRepository.save(plan);
    }

    public MembershipPlan updatePlan(
            UUID planId,
            MembershipPlan updatedPlan) {

        validatePlan(updatedPlan);
        MembershipPlan plan = getPlanById(planId);

        plan.setName(updatedPlan.getName().trim());
        plan.setCategory(updatedPlan.getCategory());
        plan.setDescription(
                updatedPlan.getDescription() == null || updatedPlan.getDescription().isBlank()
                        ? null
                        : updatedPlan.getDescription().trim()
        );
        plan.setDurationDays(updatedPlan.getDurationDays());
        plan.setPrice(updatedPlan.getPrice());
        plan.setActive(updatedPlan.isActive());

        return planRepository.save(plan);
    }

    private void validatePlan(MembershipPlan plan) {
        if (plan == null || plan.getName() == null || plan.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Plan name is required"
            );
        }
        if (plan.getCategory() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Plan category is required"
            );
        }
        if (plan.getDurationDays() == null || plan.getDurationDays() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Membership plan duration must be greater than zero"
            );
        }
        if (plan.getPrice() == null || plan.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Membership plan price cannot be negative"
            );
        }
    }

    public ClientMembership assignMembership(
            AssignMembershipRequest request) {

        Client client = clientRepository.findById(request.clientId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Client not found"
                ));

        if (client.getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot assign membership to an inactive client"
            );
        }

        MembershipPlan plan = planRepository.findById(request.planId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership plan not found"
                ));

        if (!plan.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot assign an inactive membership plan"
            );
        }

        if (request.startDate().isBefore(LocalDate.now(STUDIO_ZONE))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Membership start date cannot be in the past"
            );
        }

        if (plan.getDurationDays() == null
                || plan.getDurationDays() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Membership plan duration must be greater than zero"
            );
        }

        if (plan.getPrice() == null
                || plan.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Membership plan price cannot be negative"
            );
        }

        LocalDate endDate = request.startDate()
                .plusDays(plan.getDurationDays() - 1L);

        boolean overlapping = membershipRepository
                .existsOverlappingMembership(
                        client.getId(),
                        request.startDate(),
                        endDate,
                        List.of(
                                MembershipStatus.PENDING,
                                MembershipStatus.ACTIVE
                        )
                );

        if (overlapping) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This client already has a pending or active membership during these dates"
            );
        }

        ClientMembership membership = new ClientMembership();

        membership.setClient(client);
        membership.setPlan(plan);
        membership.setStartDate(request.startDate());
        membership.setEndDate(endDate);
        membership.setTotalAmount(plan.getPrice());
        membership.setPaidAmount(BigDecimal.ZERO);
        membership.setStatus(
                plan.getPrice().compareTo(BigDecimal.ZERO) == 0
                        ? MembershipStatus.ACTIVE
                        : MembershipStatus.PENDING
        );

        return membershipRepository.save(membership);
    }

    public ClientMembership cancelMembership(UUID membershipId) {
        ClientMembership membership = membershipRepository.findByIdForUpdate(membershipId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership not found"
                ));

        if (membership.getStatus() == MembershipStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This membership is already cancelled"
            );
        }

        if (membership.getStatus() == MembershipStatus.EXPIRED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expired memberships cannot be cancelled"
            );
        }

        membership.setStatus(MembershipStatus.CANCELLED);
        return membershipRepository.save(membership);
    }

    private void expireOverdueMemberships() {
        LocalDate today = LocalDate.now(STUDIO_ZONE);
        List<ClientMembership> activeMemberships =
                membershipRepository.findByStatus(MembershipStatus.ACTIVE);

        List<ClientMembership> expired = activeMemberships.stream()
                .filter(m -> m.getEndDate() != null && m.getEndDate().isBefore(today))
                .peek(m -> m.setStatus(MembershipStatus.EXPIRED))
                .toList();

        if (!expired.isEmpty()) {
            membershipRepository.saveAll(expired);
        }
    }

    public List<ClientMembership> getClientMemberships(UUID clientId) {
        expireOverdueMemberships();
        return membershipRepository.findByClientId(clientId);
    }

    @Transactional(readOnly = true)
    public ClientMembership getMembershipById(UUID membershipId) {
        return membershipRepository.findById(membershipId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership not found"
                ));
    }

    public List<ClientMembership> getMembershipsByStatus(
            MembershipStatus status) {

        expireOverdueMemberships();
        return membershipRepository.findByStatus(status);
    }
}
