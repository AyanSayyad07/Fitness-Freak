package com.fitnessstudio.personaltraining;

import org.springframework.data.jpa.repository.JpaRepository;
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
}