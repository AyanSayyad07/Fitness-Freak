
package com.fitnessstudio.staff.service;

import com.fitnessstudio.notification.AccountInvitationEvent;
import com.fitnessstudio.staff.dto.CreateStaffRequest;
import com.fitnessstudio.staff.dto.StaffResponse;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;
import com.fitnessstudio.user.activation.ActivationTokenService;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class StaffService {

    private final UserRepository userRepository;
    private final ActivationTokenService activationTokenService;
    private final ApplicationEventPublisher eventPublisher;

    public StaffService(
            UserRepository userRepository,
            ActivationTokenService activationTokenService,
            ApplicationEventPublisher eventPublisher) {

        this.userRepository = userRepository;
        this.activationTokenService = activationTokenService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<StaffResponse> getAllStaff() {

        return userRepository.findAllByRole(Role.STAFF)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public StaffResponse createStaff(CreateStaffRequest request) {

        String email = request.email().trim();
        String fullName = request.fullName().trim();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A user with this email already exists"
            );
        }

        User user = new User();

        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(request.phone());
        user.setRole(Role.STAFF);
        user.setStatus(UserStatus.PENDING);

        String activationToken =
                activationTokenService.generateToken();

        user.setActivationTokenHash(
                activationTokenService.hashToken(activationToken)
        );

        user.setActivationExpiresAt(
                activationTokenService.getTokenExpiry()
        );

        User savedUser = userRepository.save(user);

        eventPublisher.publishEvent(
                new AccountInvitationEvent(
                        savedUser.getEmail(),
                        savedUser.getFullName(),
                        activationToken
                )
        );

        return toResponse(savedUser);
    }

    private StaffResponse toResponse(User user) {

        return new StaffResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
