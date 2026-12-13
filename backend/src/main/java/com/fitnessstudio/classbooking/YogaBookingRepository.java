
package com.fitnessstudio.classbooking;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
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

    @Query("""
        SELECT COUNT(b)
        FROM YogaBooking b
        WHERE b.client.id = :clientId
        AND b.status = :status
        AND b.session.startAt > :now
        AND b.session.status = com.fitnessstudio.classbooking.YogaSessionStatus.SCHEDULED
    """)
    long countUpcomingBookings(
            @Param("clientId") UUID clientId,
            @Param("status") YogaBookingStatus status,
            @Param("now") Instant now
    );
}
