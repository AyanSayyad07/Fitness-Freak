
package com.fitnessstudio.membership;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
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

    @Query("""
        SELECT COUNT(m) > 0
        FROM ClientMembership m
        WHERE m.client.id = :clientId
        AND m.status IN :statuses
        AND m.startDate <= :endDate
        AND m.endDate >= :startDate
    """)
    boolean existsOverlappingMembership(
            @Param("clientId") UUID clientId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("statuses") List<MembershipStatus> statuses
    );
}
