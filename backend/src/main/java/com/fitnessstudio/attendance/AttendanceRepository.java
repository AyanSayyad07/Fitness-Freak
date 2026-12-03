package com.fitnessstudio.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AttendanceRepository extends JpaRepository<Attendance, UUID> {

    List<Attendance> findByClientId(UUID clientId);

    List<Attendance> findByClientIdOrderByCheckInAtDesc(UUID clientId);

    Optional<Attendance> findByClientIdAndCheckOutAtIsNull(UUID clientId);

    List<Attendance> findByCheckOutAtIsNull();

    long countByCheckInAtBetween(Instant start, Instant end);
}