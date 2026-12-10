package com.fitnessstudio.user.activation;

import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Optional;

@Service
public class AccountActivationService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ActivationTokenService activationTokenService;

    public AccountActivationService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            ActivationTokenService activationTokenService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.activationTokenService = activationTokenService;
    }

    @Transactional
    public void activateAccount(String token, String newPassword) {

        if (token == null || token.isBlank()
                || newPassword == null || newPassword.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid activation request."
            );
        }

        if (newPassword.length() < 12
                || newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException(
                    "Password must be at least 12 characters and no more than 72 UTF-8 bytes."
            );
        }

        String tokenHash = activationTokenService.hashToken(token);

        Optional<User> optionalUser =
                userRepository.findByActivationTokenHash(tokenHash);

        User user = optionalUser.orElseThrow(() ->
                new IllegalArgumentException(
                        "Invalid or expired activation link."
                )
        );

        if (user.getStatus() != UserStatus.PENDING
                || user.getActivationExpiresAt() == null
                || !user.getActivationExpiresAt().isAfter(Instant.now())) {

            throw new IllegalArgumentException(
                    "Invalid or expired activation link."
            );
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setStatus(UserStatus.ACTIVE);

        user.setActivationTokenHash(null);
        user.setActivationExpiresAt(null);

        userRepository.save(user);
    }
}