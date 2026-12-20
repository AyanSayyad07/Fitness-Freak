package com.fitnessstudio.lead.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PublicLeadRequest(

        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name cannot exceed 150 characters")
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Pattern(
                regexp = "^[+]?[0-9]{10,15}$",
                message = "Enter a valid phone number"
        )
        String phone,

        @NotBlank(message = "Please select your interest")
        @Size(max = 100)
        String interestedIn,

        @Size(max = 2000, message = "Message cannot exceed 2000 characters")
        String message
) {
}