
package com.fitnessstudio.classbooking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface YogaSessionRepository extends JpaRepository<YogaSession, UUID> {

    List<YogaSession> findBySessionDate(LocalDate sessionDate);

    List<YogaSession> findByBatchId(UUID batchId);

    List<YogaSession> findBySessionDateAndStatus(
            LocalDate sessionDate,
            YogaSessionStatus status
    );

    long countBySessionDateAndStatus(
            LocalDate sessionDate,
            YogaSessionStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM YogaSession s WHERE s.id = :sessionId")
    Optional<YogaSession> findByIdForUpdate(
            @Param("sessionId") UUID sessionId
    );
}
