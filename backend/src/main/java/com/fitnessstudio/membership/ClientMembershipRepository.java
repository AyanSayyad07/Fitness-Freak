package com.fitnessstudio.membership;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ClientMembershipRepository
        extends JpaRepository<ClientMembership, UUID> {

    List<ClientMembership> findByClientId(UUID clientId);

    List<ClientMembership> findByStatus(MembershipStatus status);

    List<ClientMembership> findByClientIdAndStatus(
            UUID clientId,
            MembershipStatus status
    );

    long countByStatus(MembershipStatus status);
}