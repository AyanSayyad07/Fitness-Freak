package com.fitnessstudio.staff.controller;

import com.fitnessstudio.staff.dto.CreateStaffRequest;
import com.fitnessstudio.staff.dto.StaffResponse;
import com.fitnessstudio.staff.service.StaffService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;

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
}