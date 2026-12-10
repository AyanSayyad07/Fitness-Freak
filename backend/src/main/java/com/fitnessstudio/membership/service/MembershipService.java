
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
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class MembershipService {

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
        return planRepository.save(plan);
    }

    public MembershipPlan updatePlan(
            UUID planId,
            MembershipPlan updatedPlan) {

        MembershipPlan plan = getPlanById(planId);

        plan.setName(updatedPlan.getName());
        plan.setCategory(updatedPlan.getCategory());
        plan.setDescription(updatedPlan.getDescription());
        plan.setDurationDays(updatedPlan.getDurationDays());
        plan.setPrice(updatedPlan.getPrice());
        plan.setActive(updatedPlan.isActive());

        return planRepository.save(plan);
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

        if (request.startDate().isBefore(LocalDate.now())) {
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
        membership.setStatus(MembershipStatus.PENDING);

        return membershipRepository.save(membership);
    }

    @Transactional(readOnly = true)
    public List<ClientMembership> getClientMemberships(UUID clientId) {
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

    @Transactional(readOnly = true)
    public List<ClientMembership> getMembershipsByStatus(
            MembershipStatus status) {

        return membershipRepository.findByStatus(status);
    }
}
