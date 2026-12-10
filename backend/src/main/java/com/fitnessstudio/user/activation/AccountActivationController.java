package com.fitnessstudio.user.activation;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AccountActivationController {

    private final AccountActivationService accountActivationService;

    public AccountActivationController(
            AccountActivationService accountActivationService) {
        this.accountActivationService = accountActivationService;
    }

    @PostMapping("/activate")
    public ResponseEntity<String> activateAccount(
            @Valid @RequestBody ActivateAccountRequest request) {

        accountActivationService.activateAccount(
                request.getToken(),
                request.getNewPassword()
        );

        return ResponseEntity.ok(
                "Account activated successfully. You can now log in."
        );
    }
}