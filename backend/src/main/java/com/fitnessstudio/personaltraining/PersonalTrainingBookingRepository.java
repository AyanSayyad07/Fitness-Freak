
package com.fitnessstudio.personaltraining;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface PersonalTrainingBookingRepository
        extends JpaRepository<PersonalTrainingBooking, UUID> {

    List<PersonalTrainingBooking> findByClientId(UUID clientId);

    List<PersonalTrainingBooking> findByTrainerId(UUID trainerId);

    List<PersonalTrainingBooking> findByStatus(
            PersonalTrainingStatus status
    );

    List<PersonalTrainingBooking> findByTrainerIdAndStartAtBetween(
            UUID trainerId,
            Instant start,
            Instant end
    );

    @Query("""
        SELECT COUNT(b) > 0
        FROM PersonalTrainingBooking b
        WHERE b.client.id = :clientId
        AND b.status = com.fitnessstudio.personaltraining.PersonalTrainingStatus.BOOKED
        AND b.startAt < :endAt
        AND b.endAt > :startAt
    """)
    boolean existsClientOverlap(
            @Param("clientId") UUID clientId,
            @Param("startAt") Instant startAt,
            @Param("endAt") Instant endAt
    );

    @Query("""
        SELECT COUNT(b) > 0
        FROM PersonalTrainingBooking b
        WHERE b.trainer.id = :trainerId
        AND b.status = com.fitnessstudio.personaltraining.PersonalTrainingStatus.BOOKED
        AND b.startAt < :endAt
        AND b.endAt > :startAt
    """)
    boolean existsTrainerOverlap(
            @Param("trainerId") UUID trainerId,
            @Param("startAt") Instant startAt,
            @Param("endAt") Instant endAt
    );
}
