
package com.fitnessstudio.client.controller;

import com.fitnessstudio.client.dto.ClientResponse;
import com.fitnessstudio.client.dto.CreateClientRequest;
import com.fitnessstudio.client.service.ClientService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/clients")
public class ClientController {

    private final ClientService clientService;

    public ClientController(ClientService clientService) {
        this.clientService = clientService;
    }

    @GetMapping
    public List<ClientResponse> getAllClients() {
        return clientService.getAllClients();
    }

    @GetMapping("/{clientId}")
    public ClientResponse getClientById(@PathVariable UUID clientId) {
        return clientService.getClientById(clientId);
    }

    @PostMapping
    public ClientResponse createClient(
            @Valid @RequestBody CreateClientRequest request) {
        return clientService.createClient(request);
    }

    @PutMapping("/{clientId}")
    public ClientResponse updateClient(
            @PathVariable UUID clientId,
            @Valid @RequestBody CreateClientRequest request) {
        return clientService.updateClient(clientId, request);
    }

    @DeleteMapping("/{clientId}")
    public void deleteClient(@PathVariable UUID clientId) {
        clientService.deleteClient(clientId);
    }

    @PostMapping("/{clientId}/reactivate")
    public void reactivateClient(@PathVariable UUID clientId) {
        clientService.reactivateClient(clientId);
    }

    @PostMapping("/{clientId}/resend-invitation")
    public void resendActivationInvitation(@PathVariable UUID clientId) {
        clientService.resendActivationInvitation(clientId);
    }
}
