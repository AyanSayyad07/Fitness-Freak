package com.fitnessstudio.classbooking;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(
    name = "yoga_sessions",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_yoga_session_batch_date",
            columnNames = {"batch_id", "session_date"}
        )
    }
)
public class YogaSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id", nullable = false)
    private YogaBatch batch;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "end_at", nullable = false)
    private Instant endAt;

    @Column(nullable = false)
    private Integer capacity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private YogaSessionStatus status = YogaSessionStatus.SCHEDULED;

    public YogaSession() {
    }

    public UUID getId() {
        return id;
    }

    public YogaBatch getBatch() {
        return batch;
    }

    public void setBatch(YogaBatch batch) {
        this.batch = batch;
    }

    public LocalDate getSessionDate() {
        return sessionDate;
    }

    public void setSessionDate(LocalDate sessionDate) {
        this.sessionDate = sessionDate;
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

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public YogaSessionStatus getStatus() {
        return status;
    }

    public void setStatus(YogaSessionStatus status) {
        this.status = status;
    }
}