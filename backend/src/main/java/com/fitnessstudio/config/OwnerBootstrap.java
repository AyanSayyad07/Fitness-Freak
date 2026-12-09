
package com.fitnessstudio.config;

import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Component
public class OwnerBootstrap implements ApplicationRunner {

    private static final Logger logger =
            LoggerFactory.getLogger(OwnerBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${OWNER_FULL_NAME:}")
    private String ownerFullName;

    @Value("${OWNER_EMAIL:}")
    private String ownerEmail;

    @Value("${OWNER_PASSWORD:}")
    private String ownerPassword;

    public OwnerBootstrap(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        boolean nameMissing =
                ownerFullName == null || ownerFullName.isBlank();

        boolean emailMissing =
                ownerEmail == null || ownerEmail.isBlank();

        boolean passwordMissing =
                ownerPassword == null || ownerPassword.isBlank();

        if (nameMissing && emailMissing && passwordMissing) {
            logger.warn("OWNER bootstrap skipped: configuration is missing.");
            return;
        }

        if (nameMissing || emailMissing || passwordMissing) {
            throw new IllegalStateException(
                    "OWNER configuration is incomplete. Check backend .env."
            );
        }

        String email = ownerEmail.trim().toLowerCase(Locale.ROOT);

        if (!email.contains("@")) {
            throw new IllegalStateException(
                    "OWNER_EMAIL must be a valid email address."
            );
        }

        if (ownerPassword.length() < 16) {
            throw new IllegalStateException(
                    "OWNER_PASSWORD must contain at least 16 characters."
            );
        }

        var existingUser = userRepository.findByEmailIgnoreCase(email);

        if (existingUser.isPresent()) {
            User user = existingUser.get();

            if (user.getRole() == Role.OWNER
                    && user.getStatus() == UserStatus.ACTIVE) {
                logger.info("Active OWNER account already exists. Bootstrap skipped.");
                return;
            }

            throw new IllegalStateException(
                    "OWNER email already belongs to an existing account. "
                    + "Bootstrap will not modify that account."
            );
        }

        User owner = new User();
        owner.setFullName(ownerFullName.trim());
        owner.setEmail(email);
        owner.setPasswordHash(passwordEncoder.encode(ownerPassword));
        owner.setRole(Role.OWNER);
        owner.setStatus(UserStatus.ACTIVE);

        userRepository.save(owner);

        logger.info("Initial OWNER account created successfully.");
    }
}
