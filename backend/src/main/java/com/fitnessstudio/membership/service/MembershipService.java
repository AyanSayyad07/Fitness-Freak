package com.fitnessstudio.membership.service;

import com.fitnessstudio.membership.ClientMembership;
import com.fitnessstudio.membership.ClientMembershipRepository;
import com.fitnessstudio.membership.MembershipPlan;
import com.fitnessstudio.membership.MembershipPlanRepository;
import com.fitnessstudio.membership.MembershipStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class MembershipService {

    private final MembershipPlanRepository planRepository;
    private final ClientMembershipRepository membershipRepository;

    public MembershipService(
            MembershipPlanRepository planRepository,
            ClientMembershipRepository membershipRepository) {
        this.planRepository = planRepository;
        this.membershipRepository = membershipRepository;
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
                .orElseThrow(() -> new RuntimeException("Membership plan not found"));
    }

    public MembershipPlan createPlan(MembershipPlan plan) {
        return planRepository.save(plan);
    }

    public MembershipPlan updatePlan(UUID planId, MembershipPlan updatedPlan) {
        MembershipPlan plan = getPlanById(planId);

        plan.setName(updatedPlan.getName());
        plan.setCategory(updatedPlan.getCategory());
        plan.setDescription(updatedPlan.getDescription());
        plan.setDurationDays(updatedPlan.getDurationDays());
        plan.setPrice(updatedPlan.getPrice());
        plan.setActive(updatedPlan.isActive());

        return planRepository.save(plan);
    }

    @Transactional(readOnly = true)
    public List<ClientMembership> getClientMemberships(UUID clientId) {
        return membershipRepository.findByClientId(clientId);
    }

    @Transactional(readOnly = true)
    public ClientMembership getMembershipById(UUID membershipId) {
        return membershipRepository.findById(membershipId)
                .orElseThrow(() -> new RuntimeException("Membership not found"));
    }

    @Transactional(readOnly = true)
    public List<ClientMembership> getMembershipsByStatus(MembershipStatus status) {
        return membershipRepository.findByStatus(status);
    }
}