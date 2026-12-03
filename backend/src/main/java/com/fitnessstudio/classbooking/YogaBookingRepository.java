package com.fitnessstudio.classbooking;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface YogaBookingRepository extends JpaRepository<YogaBooking, UUID> {

    List<YogaBooking> findByClientId(UUID clientId);

    List<YogaBooking> findBySessionId(UUID sessionId);

    Optional<YogaBooking> findBySessionIdAndClientId(
            UUID sessionId,
            UUID clientId
    );

    boolean existsByClientIdAndStatus(
            UUID clientId,
            YogaBookingStatus status
    );

    long countBySessionIdAndStatus(
            UUID sessionId,
            YogaBookingStatus status
    );
}