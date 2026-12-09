
package com.fitnessstudio.membership.controller;

import com.fitnessstudio.membership.ClientMembership;
import com.fitnessstudio.membership.MembershipPlan;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.membership.dto.AssignMembershipRequest;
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
    public ClientMembership assignMembership(
            @Valid @RequestBody AssignMembershipRequest request) {
        return membershipService.assignMembership(request);
    }

    @GetMapping("/client/{clientId}")
    public List<ClientMembership> getClientMemberships(
            @PathVariable UUID clientId) {
        return membershipService.getClientMemberships(clientId);
    }

    @GetMapping("/{membershipId}")
    public ClientMembership getMembershipById(
            @PathVariable UUID membershipId) {
        return membershipService.getMembershipById(membershipId);
    }

    @GetMapping("/status/{status}")
    public List<ClientMembership> getMembershipsByStatus(
            @PathVariable MembershipStatus status) {
        return membershipService.getMembershipsByStatus(status);
    }
}
