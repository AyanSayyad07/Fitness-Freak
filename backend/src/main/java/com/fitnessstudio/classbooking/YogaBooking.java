package com.fitnessstudio.classbooking;

import com.fitnessstudio.client.Client;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "yoga_bookings",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_yoga_booking_session_client",
            columnNames = {"session_id", "client_id"}
        )
    }
)
public class YogaBooking {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private YogaSession session;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id", nullable = false)
    private Client client;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private YogaBookingStatus status = YogaBookingStatus.CONFIRMED;

    @Column(name = "booked_at", nullable = false)
    private Instant bookedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    public YogaBooking() {
    }

    @PrePersist
    protected void onCreate() {
        if (bookedAt == null) {
            bookedAt = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public YogaSession getSession() {
        return session;
    }

    public void setSession(YogaSession session) {
        this.session = session;
    }

    public Client getClient() {
        return client;
    }

    public void setClient(Client client) {
        this.client = client;
    }

    public YogaBookingStatus getStatus() {
        return status;
    }

    public void setStatus(YogaBookingStatus status) {
        this.status = status;
    }

    public Instant getBookedAt() {
        return bookedAt;
    }

    public Instant getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(Instant cancelledAt) {
        this.cancelledAt = cancelledAt;
    }
}