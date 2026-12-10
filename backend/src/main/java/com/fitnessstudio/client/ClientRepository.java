package com.fitnessstudio.client;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClientRepository extends JpaRepository<Client, UUID> {

    Optional<Client> findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);

    List<Client> findAllByStatus(ClientStatus status);
}