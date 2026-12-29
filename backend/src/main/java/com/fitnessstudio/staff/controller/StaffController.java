package com.fitnessstudio.staff.controller;

import com.fitnessstudio.staff.dto.CreateStaffRequest;
import com.fitnessstudio.staff.dto.StaffResponse;
import com.fitnessstudio.staff.service.StaffService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public List<StaffResponse> getAllStaff() {
        return staffService.getAllStaff();
    }

    @PostMapping
    public StaffResponse createStaff(
            @Valid @RequestBody CreateStaffRequest request) {

        return staffService.createStaff(request);
    }

    @PostMapping("/{staffId}/resend-invitation")
    public void resendInvitation(@PathVariable UUID staffId) {
        staffService.resendInvitation(staffId);
    }

    @PatchMapping("/{staffId}/deactivate")
    public StaffResponse deactivateStaff(@PathVariable UUID staffId) {
        return staffService.deactivateStaff(staffId);
    }

    @PatchMapping("/{staffId}/reactivate")
    public StaffResponse reactivateStaff(@PathVariable UUID staffId) {
        return staffService.reactivateStaff(staffId);
    }
}