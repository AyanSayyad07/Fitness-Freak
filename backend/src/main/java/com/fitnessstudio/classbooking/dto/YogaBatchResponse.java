
package com.fitnessstudio.classbooking.dto;

import java.time.LocalTime;
import java.util.UUID;

public record YogaBatchResponse(

        UUID id,
        String name,
        UUID instructorId,
        String instructorName,
        LocalTime startTime,
        LocalTime endTime,
        Integer capacity,
        boolean active

) {}
