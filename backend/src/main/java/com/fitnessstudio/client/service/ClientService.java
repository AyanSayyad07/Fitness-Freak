
package com.fitnessstudio.client.service;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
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
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ClientResponse getClientById(UUID clientId) {
        return toResponse(findClient(clientId));
    }

    @Transactional(readOnly = true)
    public Client getClientByUserId(UUID userId) {
        return clientRepository.findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Client not found"
                        ));
    }

    public ClientResponse createClient(CreateClientRequest request) {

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
        user.setRole(Role.CLIENT);
        user.setStatus(UserStatus.PENDING);

        // Generate a secure activation token
        String activationToken = activationTokenService.generateToken();

        // Store only the token hash in the database
        user.setActivationTokenHash(
                activationTokenService.hashToken(activationToken)
        );

        // Set token expiry to 24 hours
        user.setActivationExpiresAt(
                activationTokenService.getTokenExpiry()
        );

        User savedUser = userRepository.save(user);

        Client client = new Client();
        client.setUser(savedUser);
        client.setDateOfBirth(request.dateOfBirth());
        client.setGender(request.gender());
        client.setAddress(request.address());
        client.setEmergencyContactName(request.emergencyContactName());
        client.setEmergencyContactPhone(request.emergencyContactPhone());
        client.setNotes(request.notes());

        Client savedClient = clientRepository.save(client);

        // Publish invitation event after creating the client.
        // The listener sends the email after the transaction commits.
        eventPublisher.publishEvent(
                new AccountInvitationEvent(
                        savedUser.getEmail(),
                        savedUser.getFullName(),
                        activationToken
                )
        );

        return toResponse(savedClient);
    }

    public ClientResponse updateClient(
            UUID clientId,
            CreateClientRequest request) {

        Client client = findClient(clientId);

        User user = client.getUser();

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This client has no linked user account. Account linking is required before updating."
            );
        }

        String email = request.email().trim();

        boolean emailChanged =
                !user.getEmail().equalsIgnoreCase(email);

        if (emailChanged &&
                userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A user with this email already exists"
            );
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone());

        client.setDateOfBirth(request.dateOfBirth());
        client.setGender(request.gender());
        client.setAddress(request.address());
        client.setEmergencyContactName(request.emergencyContactName());
        client.setEmergencyContactPhone(request.emergencyContactPhone());
        client.setNotes(request.notes());

        userRepository.save(user);

        return toResponse(clientRepository.save(client));
    }

    public void deleteClient(UUID clientId) {
        Client client = findClient(clientId);
        clientRepository.delete(client);
    }

    private Client findClient(UUID clientId) {
        return clientRepository.findById(clientId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Client not found"
                        ));
    }

    private ClientResponse toResponse(Client client) {

        User user = client.getUser();

        UUID userId = user == null ? null : user.getId();
        String fullName = user == null ? null : user.getFullName();
        String email = user == null ? null : user.getEmail();
        String phone = user == null ? null : user.getPhone();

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
                client.getCreatedAt(),
                client.getUpdatedAt()
        );
    }
}
