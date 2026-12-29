
package com.fitnessstudio.membership.controller;

import com.fitnessstudio.membership.ClientMembership;
import com.fitnessstudio.membership.MembershipPlan;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.membership.dto.AssignMembershipRequest;
import com.fitnessstudio.membership.dto.MembershipResponse;
import com.fitnessstudio.membership.service.MembershipService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/memberships")
public class MembershipController {

    private final MembershipService membershipService;

    public MembershipController(MembershipService membershipService) {
        this.membershipService = membershipService;
    }

    @GetMapping("/plans")
    public List<MembershipPlan> getAllPlans() {
        return membershipService.getAllPlans();
    }

    @GetMapping("/plans/active")
    public List<MembershipPlan> getActivePlans() {
        return membershipService.getActivePlans();
    }

    @GetMapping("/plans/{planId}")
    public MembershipPlan getPlanById(@PathVariable UUID planId) {
        return membershipService.getPlanById(planId);
    }

    @PostMapping("/plans")
    public MembershipPlan createPlan(@RequestBody MembershipPlan plan) {
        return membershipService.createPlan(plan);
    }

    @PutMapping("/plans/{planId}")
    public MembershipPlan updatePlan(
            @PathVariable UUID planId,
            @RequestBody MembershipPlan updatedPlan) {

        return membershipService.updatePlan(planId, updatedPlan);
    }

    @PostMapping
    public MembershipResponse assignMembership(
            @Valid @RequestBody AssignMembershipRequest request) {

        return toResponse(membershipService.assignMembership(request));
    }

    @GetMapping("/client/{clientId}")
    public List<MembershipResponse> getClientMemberships(
            @PathVariable UUID clientId) {

        return membershipService.getClientMemberships(clientId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/{membershipId}")
    public MembershipResponse getMembershipById(
            @PathVariable UUID membershipId) {

        return toResponse(
                membershipService.getMembershipById(membershipId)
        );
    }

    @GetMapping("/status/{status}")
    public List<MembershipResponse> getMembershipsByStatus(
            @PathVariable MembershipStatus status) {

        return membershipService.getMembershipsByStatus(status)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @PostMapping("/{membershipId}/cancel")
    public MembershipResponse cancelMembership(
            @PathVariable UUID membershipId) {

        return toResponse(
                membershipService.cancelMembership(membershipId)
        );
    }

    private MembershipResponse toResponse(ClientMembership membership) {

        return new MembershipResponse(
                membership.getId(),

                membership.getClient().getId(),
                membership.getClient().getUser().getFullName(),

                membership.getPlan().getId(),
                membership.getPlan().getName(),
                membership.getPlan().getCategory(),

                membership.getStartDate(),
                membership.getEndDate(),

                membership.getTotalAmount(),
                membership.getPaidAmount(),
                membership.getTotalAmount().subtract(
                        membership.getPaidAmount()
                ),

                membership.getStatus(),

                membership.getActivatedBy() != null
                        ? membership.getActivatedBy().getFullName()
                        : null,

                membership.getPartialPaymentAuthorizedBy() != null
                        ? membership.getPartialPaymentAuthorizedBy().getFullName()
                        : null,

                membership.getCreatedAt(),
                membership.getUpdatedAt()
        );
    }
}
