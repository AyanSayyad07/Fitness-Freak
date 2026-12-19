package com.fitnessstudio.client;

import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClientRepository extends JpaRepository<Client, UUID> {

    Optional<Client> findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);

    List<Client> findAllByStatus(ClientStatus status);

    @Query("""
            SELECT c FROM Client c
            JOIN FETCH c.user u
            WHERE c.status = :clientStatus
            AND u.role = :role
            AND u.status = :userStatus
            ORDER BY u.fullName ASC
            """)
    List<Client> findEligibleNotificationRecipients(
            @Param("clientStatus") ClientStatus clientStatus,
            @Param("role") Role role,
            @Param("userStatus") UserStatus userStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Client c WHERE c.id = :clientId")
    Optional<Client> findByIdForUpdate(
            @Param("clientId") UUID clientId
    );
}