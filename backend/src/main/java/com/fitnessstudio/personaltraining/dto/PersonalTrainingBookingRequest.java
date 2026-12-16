
package com.fitnessstudio.personaltraining.dto;

import java.time.Instant;
import java.util.UUID;

public class PersonalTrainingBookingRequest {

    private UUID clientId;
    private UUID trainerId;
    private Instant startAt;
    private Instant endAt;
    private String notes;

    public PersonalTrainingBookingRequest() {
    }

    public UUID getClientId() {
        return clientId;
    }

    public void setClientId(UUID clientId) {
        this.clientId = clientId;
    }

    public UUID getTrainerId() {
        return trainerId;
    }

    public void setTrainerId(UUID trainerId) {
        this.trainerId = trainerId;
    }

    public Instant getStartAt() {
        return startAt;
    }

    public void setStartAt(Instant startAt) {
        this.startAt = startAt;
    }

    public Instant getEndAt() {
        return endAt;
    }

    public void setEndAt(Instant endAt) {
        this.endAt = endAt;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
