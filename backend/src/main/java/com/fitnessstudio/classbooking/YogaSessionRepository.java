package com.fitnessstudio.classbooking;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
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
}