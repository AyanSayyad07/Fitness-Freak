package com.fitnessstudio.client.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateClientRequest(

        @NotBlank(message = "Full name is required")
        @Size(max = 150, message = "Name cannot exceed 150 characters")
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255)
        String email,

        @Pattern(
                regexp = "^$|^[+]?[0-9]{10,15}$",
                message = "Enter a valid phone number"
        )
        String phone,

        LocalDate dateOfBirth,

        @Size(max = 30)
        String gender,

        @Size(max = 500)
        String address,

        @Size(max = 150)
        String emergencyContactName,

        @Pattern(
                regexp = "^$|^[+]?[0-9]{10,15}$",
                message = "Enter a valid emergency contact number"
        )
        String emergencyContactPhone,

        @Size(max = 2000)
        String notes
) {
}