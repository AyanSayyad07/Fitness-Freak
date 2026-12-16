
package com.fitnessstudio.personaltraining.dto;

import com.fitnessstudio.personaltraining.PersonalTrainingBooking;
import com.fitnessstudio.personaltraining.PersonalTrainingStatus;

import java.time.Instant;
import java.util.UUID;

public class PersonalTrainingBookingResponse {

    private UUID id;
    private UUID clientId;
    private String clientName;
    private UUID trainerId;
    private String trainerName;
    private Instant startAt;
    private Instant endAt;
    private PersonalTrainingStatus status;
    private String notes;

    public PersonalTrainingBookingResponse(
            PersonalTrainingBooking booking) {

        this.id = booking.getId();
        this.clientId = booking.getClient().getId();
        this.clientName = booking.getClient().getUser().getFullName();
        this.trainerId = booking.getTrainer().getId();
        this.trainerName = booking.getTrainer().getFullName();
        this.startAt = booking.getStartAt();
        this.endAt = booking.getEndAt();
        this.status = booking.getStatus();
        this.notes = booking.getNotes();
    }

    public UUID getId() {
        return id;
    }

    public UUID getClientId() {
        return clientId;
    }

    public String getClientName() {
        return clientName;
    }

    public UUID getTrainerId() {
        return trainerId;
    }

    public String getTrainerName() {
        return trainerName;
    }

    public Instant getStartAt() {
        return startAt;
    }

    public Instant getEndAt() {
        return endAt;
    }

    public PersonalTrainingStatus getStatus() {
        return status;
    }

    public String getNotes() {
        return notes;
    }
}
