package com.fitnessstudio.user.activation;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ActivateAccountRequest {

    @NotBlank(message = "Activation token is required.")
    private String token;

    @NotBlank(message = "Password is required.")
    @Size(min = 12, max = 72,
            message = "Password must be between 12 and 72 characters.")
    private String newPassword;

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }
}