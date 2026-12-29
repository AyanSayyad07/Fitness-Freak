
package com.fitnessstudio.client.service;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.client.dto.ClientResponse;
import com.fitnessstudio.client.dto.CreateClientRequest;
import com.fitnessstudio.notification.AccountInvitationEvent;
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
public class ClientService {

    private final ClientRepository clientRepository;
    private final UserRepository userRepository;
    private final ActivationTokenService activationTokenService;
    private final ApplicationEventPublisher eventPublisher;

    public ClientService(
            ClientRepository clientRepository,
            UserRepository userRepository,
            ActivationTokenService activationTokenService,
            ApplicationEventPublisher eventPublisher) {

        this.clientRepository = clientRepository;
        this.userRepository = userRepository;
        this.activationTokenService = activationTokenService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<ClientResponse> getAllClients() {
        return clientRepository.findAll()
                .stream()
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null && b.getCreatedAt() == null) return 0;
                    if (a.getCreatedAt() == null) return 1;
                    if (b.getCreatedAt() == null) return -1;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClientResponse getClientById(UUID clientId) {
        return toResponse(findActiveClient(clientId));
    }

    @Transactional(readOnly = true)
    public Client getClientByUserId(UUID userId) {
        Client client = clientRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Client not found"
                        ));

        if (client.getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Active client not found"
            );
        }

        return client;
    }

    public ClientResponse createClient(CreateClientRequest request) {

        String email = request.email().trim();
        String fullName = request.fullName().trim();

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElse(null);

        if (user != null) {

            if (user.getRole() != Role.CLIENT) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This email is already registered to another user."
                );
            }

            Client existingClient = clientRepository.findByUserId(user.getId())
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.CONFLICT,
                                    "An account with this email already exists."
                            ));

            if (existingClient.getStatus() != ClientStatus.INACTIVE) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This client is already active."
                );
            }

            user.setFullName(fullName);
            user.setPhone(request.phone());

            updateClientDetails(existingClient, request);
            existingClient.setStatus(ClientStatus.ACTIVE);

            if (user.getStatus() == UserStatus.PENDING) {

                String activationToken =
                        activationTokenService.generateToken();

                user.setActivationTokenHash(
                        activationTokenService.hashToken(activationToken)
                );

                user.setActivationExpiresAt(
                        activationTokenService.getTokenExpiry()
                );

                eventPublisher.publishEvent(
                        new AccountInvitationEvent(
                                user.getEmail(),
                                user.getFullName(),
                                activationToken
                        )
                );
            }

            userRepository.save(user);

            Client savedClient = clientRepository.save(existingClient);

            return toResponse(savedClient);
        }

        User newUser = new User();
        newUser.setFullName(fullName);
        newUser.setEmail(email);
        newUser.setPhone(request.phone());
        newUser.setRole(Role.CLIENT);
        newUser.setStatus(UserStatus.PENDING);

        String activationToken = activationTokenService.generateToken();

        newUser.setActivationTokenHash(
                activationTokenService.hashToken(activationToken)
        );

        newUser.setActivationExpiresAt(
                activationTokenService.getTokenExpiry()
        );

        User savedUser = userRepository.save(newUser);

        Client client = new Client();
        client.setUser(savedUser);
        client.setStatus(ClientStatus.ACTIVE);

        updateClientDetails(client, request);

        Client savedClient = clientRepository.save(client);

        eventPublisher.publishEvent(
                new AccountInvitationEvent(
                        savedUser.getEmail(),
                        savedUser.getFullName(),
                        activationToken
                )
        );

        return toResponse(savedClient);
    }

    // Resend activation invitation to a pending client
    public void resendActivationInvitation(UUID clientId) {

        Client client = findActiveClient(clientId);
        User user = client.getUser();

        if (user == null || user.getRole() != Role.CLIENT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This client has no valid user account."
            );
        }

        if (user.getStatus() != UserStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An invitation can only be resent to a pending account."
            );
        }

        String activationToken = activationTokenService.generateToken();

        user.setActivationTokenHash(
                activationTokenService.hashToken(activationToken)
        );

        user.setActivationExpiresAt(
                activationTokenService.getTokenExpiry()
        );

        userRepository.save(user);

        eventPublisher.publishEvent(
                new AccountInvitationEvent(
                        user.getEmail(),
                        user.getFullName(),
                        activationToken
                )
        );
    }

    public ClientResponse updateClient(
            UUID clientId,
            CreateClientRequest request) {

        Client client = clientRepository.findById(clientId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Client not found"
                        ));
        User user = client.getUser();

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This client has no linked user account."
            );
        }

        String email = request.email().trim();

        boolean emailChanged =
                !user.getEmail().equalsIgnoreCase(email);

        if (emailChanged &&
                userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A user with this email already exists."
            );
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(normalizeOptional(request.phone()));

        updateClientDetails(client, request);

        userRepository.save(user);

        return toResponse(clientRepository.save(client));
    }

    public void deleteClient(UUID clientId) {

        Client client = findActiveClient(clientId);

        client.setStatus(ClientStatus.INACTIVE);

        clientRepository.save(client);
    }

    public void reactivateClient(UUID clientId) {

        Client client = clientRepository.findById(clientId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Client not found"
                        ));

        if (client.getStatus() == ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This client is already active."
            );
        }

        client.setStatus(ClientStatus.ACTIVE);
        clientRepository.save(client);
    }

    private void updateClientDetails(
            Client client,
            CreateClientRequest request) {

        client.setDateOfBirth(request.dateOfBirth());
        client.setGender(normalizeOptional(request.gender()));
        client.setAddress(normalizeOptional(request.address()));
        client.setEmergencyContactName(normalizeOptional(request.emergencyContactName()));
        client.setEmergencyContactPhone(normalizeOptional(request.emergencyContactPhone()));
        client.setNotes(normalizeOptional(request.notes()));
    }

    private String normalizeOptional(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private Client findActiveClient(UUID clientId) {

        Client client = clientRepository.findById(clientId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Client not found"
                        ));

        if (client.getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Active client not found"
            );
        }

        return client;
    }

    private ClientResponse toResponse(Client client) {

        User user = client.getUser();

        UUID userId = user == null ? null : user.getId();
        String fullName = user == null ? null : user.getFullName();
        String email = user == null ? null : user.getEmail();
        String phone = user == null ? null : user.getPhone();
        UserStatus userStatus = user == null ? null : user.getStatus();

        return new ClientResponse(
                client.getId(),
                userId,
                fullName,
                email,
                phone,
                client.getDateOfBirth(),
                client.getGender(),
                client.getAddress(),
                client.getEmergencyContactName(),
                client.getEmergencyContactPhone(),
                client.getNotes(),
                client.getStatus(),
                userStatus,
                client.getCreatedAt(),
                client.getUpdatedAt()
        );
    }
}
