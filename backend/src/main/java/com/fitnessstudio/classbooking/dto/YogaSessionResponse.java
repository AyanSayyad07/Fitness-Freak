
package com.fitnessstudio.classbooking.dto;

import com.fitnessstudio.classbooking.YogaSessionStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record YogaSessionResponse(

        UUID id,
        UUID batchId,
        String batchName,
        String instructorName,
        LocalDate sessionDate,
        Instant startAt,
        Instant endAt,
        Integer capacity,
        YogaSessionStatus status

) {}
