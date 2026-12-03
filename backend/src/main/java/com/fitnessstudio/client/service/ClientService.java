package com.fitnessstudio.client.service;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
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
    public List<Client> getAllClients() {
        return clientRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Client getClientById(UUID clientId) {
        return clientRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
    }

    @Transactional(readOnly = true)
    public Client getClientByUserId(UUID userId) {
        return clientRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
    }

    public Client createClient(Client client) {
        return clientRepository.save(client);
    }

    public Client updateClient(UUID clientId, Client updatedClient) {
        Client client = getClientById(clientId);

        client.setUser(updatedClient.getUser());
        client.setDateOfBirth(updatedClient.getDateOfBirth());
        client.setGender(updatedClient.getGender());
        client.setAddress(updatedClient.getAddress());
        client.setEmergencyContactName(updatedClient.getEmergencyContactName());
        client.setEmergencyContactPhone(updatedClient.getEmergencyContactPhone());
        client.setNotes(updatedClient.getNotes());

        return clientRepository.save(client);
    }

    public void deleteClient(UUID clientId) {
        Client client = getClientById(clientId);
        clientRepository.delete(client);
    }
}