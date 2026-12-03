
package com.fitnessstudio.client.service;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.dto.ClientResponse;
import com.fitnessstudio.client.dto.CreateClientRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ClientService {

    private final ClientRepository clientRepository;

    public ClientService(ClientRepository clientRepository) {
        this.clientRepository = clientRepository;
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
                .orElseThrow(() -> new RuntimeException("Client not found"));
    }

    public ClientResponse createClient(CreateClientRequest request) {

        Client client = new Client();

        client.setDateOfBirth(request.dateOfBirth());
        client.setGender(request.gender());
        client.setAddress(request.address());
        client.setEmergencyContactName(request.emergencyContactName());
        client.setEmergencyContactPhone(request.emergencyContactPhone());
        client.setNotes(request.notes());

        return toResponse(clientRepository.save(client));
    }

    public ClientResponse updateClient(
            UUID clientId,
            CreateClientRequest request) {

        Client client = findClient(clientId);

        client.setDateOfBirth(request.dateOfBirth());
        client.setGender(request.gender());
        client.setAddress(request.address());
        client.setEmergencyContactName(request.emergencyContactName());
        client.setEmergencyContactPhone(request.emergencyContactPhone());
        client.setNotes(request.notes());

        return toResponse(clientRepository.save(client));
    }

    public void deleteClient(UUID clientId) {
        Client client = findClient(clientId);
        clientRepository.delete(client);
    }

    private Client findClient(UUID clientId) {
        return clientRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
    }

    private ClientResponse toResponse(Client client) {

        UUID userId = client.getUser() == null
                ? null
                : client.getUser().getId();

        String fullName = client.getUser() == null
                ? null
                : client.getUser().getFullName();

        String email = client.getUser() == null
                ? null
                : client.getUser().getEmail();

        String phone = client.getUser() == null
                ? null
                : client.getUser().getPhone();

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
