package com.fitnessstudio.classbooking.service;

import com.fitnessstudio.classbooking.YogaBatch;
import com.fitnessstudio.classbooking.YogaBatchRepository;
import com.fitnessstudio.classbooking.YogaBooking;
import com.fitnessstudio.classbooking.YogaBookingRepository;
import com.fitnessstudio.classbooking.YogaBookingStatus;
import com.fitnessstudio.classbooking.YogaSession;
import com.fitnessstudio.classbooking.YogaSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class YogaBookingService {

    private final YogaBatchRepository batchRepository;
    private final YogaSessionRepository sessionRepository;
    private final YogaBookingRepository bookingRepository;

    public YogaBookingService(
            YogaBatchRepository batchRepository,
            YogaSessionRepository sessionRepository,
            YogaBookingRepository bookingRepository) {
        this.batchRepository = batchRepository;
        this.sessionRepository = sessionRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public List<YogaBatch> getActiveBatches() {
        return batchRepository.findByActiveTrue();
    }

    @Transactional(readOnly = true)
    public List<YogaSession> getSessionsByBatch(UUID batchId) {
        return sessionRepository.findByBatchId(batchId);
    }

    @Transactional(readOnly = true)
    public List<YogaBooking> getBookingsBySession(UUID sessionId) {
        return bookingRepository.findBySessionId(sessionId);
    }

    @Transactional(readOnly = true)
    public List<YogaBooking> getClientBookings(UUID clientId) {
        return bookingRepository.findByClientId(clientId);
    }

    @Transactional(readOnly = true)
    public long getConfirmedBookingCount(UUID sessionId) {
        return bookingRepository.countBySessionIdAndStatus(
                sessionId,
                YogaBookingStatus.CONFIRMED
        );
    }

    @Transactional(readOnly = true)
    public YogaBooking getBookingById(UUID bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Yoga booking not found"));
    }
}