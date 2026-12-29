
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
import java.util.UUID;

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
        user.setPhone(
                request.phone() == null || request.phone().isBlank()
                        ? null
                        : request.phone().trim()
        );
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

    public void resendInvitation(UUID staffId) {
        User user = findStaffUser(staffId);

        if (user.getStatus() != UserStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An invitation can only be resent to a pending staff account."
            );
        }

        String activationToken = activationTokenService.generateToken();
        user.setActivationTokenHash(activationTokenService.hashToken(activationToken));
        user.setActivationExpiresAt(activationTokenService.getTokenExpiry());
        userRepository.save(user);

        eventPublisher.publishEvent(
                new AccountInvitationEvent(
                        user.getEmail(),
                        user.getFullName(),
                        activationToken
                )
        );
    }

    public StaffResponse deactivateStaff(UUID staffId) {
        User user = findStaffUser(staffId);
        if (user.getStatus() == UserStatus.INACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This staff member is already inactive."
            );
        }
        user.setStatus(UserStatus.INACTIVE);
        return toResponse(userRepository.save(user));
    }

    public StaffResponse reactivateStaff(UUID staffId) {
        User user = findStaffUser(staffId);
        if (user.getStatus() == UserStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Pending staff must activate their account via email invitation."
            );
        }
        if (user.getStatus() == UserStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This staff member is already active."
            );
        }
        user.setStatus(UserStatus.ACTIVE);
        return toResponse(userRepository.save(user));
    }

    private User findStaffUser(UUID staffId) {
        User user = userRepository.findById(staffId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"
                ));

        if (user.getRole() != Role.STAFF) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User is not a staff member"
            );
        }

        return user;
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
