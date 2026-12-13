package com.fitnessstudio.classbooking.dto;

import com.fitnessstudio.classbooking.YogaBookingStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record YogaBookingResponse(

        UUID id,
        UUID sessionId,
        String batchName,
        LocalDate sessionDate,
        Instant startAt,
        Instant endAt,
        UUID clientId,
        String clientName,
        YogaBookingStatus status,
        Instant bookedAt,
        Instant cancelledAt

) {}