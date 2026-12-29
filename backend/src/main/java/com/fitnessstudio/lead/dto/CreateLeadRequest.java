package com.fitnessstudio.lead.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateLeadRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 150, message = "Name cannot exceed 150 characters")
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Pattern(
                regexp = "^[+]?[0-9]{10,15}$",
                message = "Enter a valid phone number"
        )
        String phone,

        @Email(message = "Enter a valid email address")
        @Size(max = 255)
        String email,

        @NotBlank(message = "Interest is required")
        String interestedIn,

        @Size(max = 80, message = "Source cannot exceed 80 characters")
        String source,

        @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
        String notes
) {}
