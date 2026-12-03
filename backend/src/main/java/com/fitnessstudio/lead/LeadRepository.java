package com.fitnessstudio.lead;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface LeadRepository extends JpaRepository<Lead, UUID> {

    List<Lead> findByStatus(LeadStatus status);

    List<Lead> findByAssignedToId(UUID assignedToId);

    List<Lead> findByPhone(String phone);

    List<Lead> findByEmail(String email);

    long countByStatus(LeadStatus status);
}