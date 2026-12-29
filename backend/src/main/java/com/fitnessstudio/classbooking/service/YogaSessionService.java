
package com.fitnessstudio.classbooking.service;

import com.fitnessstudio.classbooking.YogaBatch;
import com.fitnessstudio.classbooking.YogaBatchRepository;
import com.fitnessstudio.classbooking.YogaSession;
import com.fitnessstudio.classbooking.YogaSessionRepository;
import com.fitnessstudio.classbooking.YogaSessionStatus;
import com.fitnessstudio.classbooking.dto.YogaSessionRequest;
import com.fitnessstudio.classbooking.dto.YogaSessionResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class YogaSessionService {

    private static final ZoneId STUDIO_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final YogaSessionRepository sessionRepository;
    private final YogaBatchRepository batchRepository;

    public YogaSessionService(
            YogaSessionRepository sessionRepository,
            YogaBatchRepository batchRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.batchRepository = batchRepository;
    }

    @Transactional(readOnly = true)
    public List<YogaSessionResponse> getAllSessions() {
        return sessionRepository.findAll()
                .stream()
                .sorted((a, b) -> b.getSessionDate().compareTo(a.getSessionDate()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<YogaSessionResponse> getSessionsByDate(LocalDate date) {
        return sessionRepository.findBySessionDate(date)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<YogaSessionResponse> getSessionsByBatch(UUID batchId) {
        if (!batchRepository.existsById(batchId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Yoga batch not found"
            );
        }

        return sessionRepository.findByBatchId(batchId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public YogaSessionResponse getSessionById(UUID sessionId) {
        return toResponse(findSession(sessionId));
    }

    public YogaSessionResponse createSession(YogaSessionRequest request) {

        YogaBatch batch = batchRepository.findById(request.batchId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Yoga batch not found"
                ));

        if (!batch.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot create a session for an inactive batch"
            );
        }

        if (request.sessionDate().isBefore(LocalDate.now(STUDIO_ZONE))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session date cannot be in the past"
            );
        }

        if (sessionRepository.findByBatchId(batch.getId())
                .stream()
                .anyMatch(session -> session.getSessionDate()
                        .equals(request.sessionDate()))) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A session already exists for this batch and date"
            );
        }

        Instant startAt = request.sessionDate()
                .atTime(batch.getStartTime())
                .atZone(STUDIO_ZONE)
                .toInstant();

        Instant endAt = request.sessionDate()
                .atTime(batch.getEndTime())
                .atZone(STUDIO_ZONE)
                .toInstant();

        YogaSession session = new YogaSession();
        session.setBatch(batch);
        session.setSessionDate(request.sessionDate());
        session.setStartAt(startAt);
        session.setEndAt(endAt);
        session.setCapacity(batch.getCapacity());
        session.setStatus(YogaSessionStatus.SCHEDULED);

        return toResponse(sessionRepository.save(session));
    }

    public YogaSessionResponse cancelSession(UUID sessionId) {
        YogaSession session = findSession(sessionId);

        if (session.getStatus() != YogaSessionStatus.SCHEDULED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only scheduled sessions can be cancelled"
            );
        }

        session.setStatus(YogaSessionStatus.CANCELLED);

        return toResponse(sessionRepository.save(session));
    }

    public YogaSessionResponse completeSession(UUID sessionId) {
        YogaSession session = findSession(sessionId);

        if (session.getStatus() != YogaSessionStatus.SCHEDULED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only scheduled sessions can be completed"
            );
        }

        session.setStatus(YogaSessionStatus.COMPLETED);

        return toResponse(sessionRepository.save(session));
    }

    private YogaSession findSession(UUID sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Yoga session not found"
                ));
    }

    private YogaSessionResponse toResponse(YogaSession session) {
        YogaBatch batch = session.getBatch();

        String instructorName = batch.getInstructor() != null
                ? batch.getInstructor().getFullName()
                : null;

        return new YogaSessionResponse(
                session.getId(),
                batch.getId(),
                batch.getName(),
                instructorName,
                session.getSessionDate(),
                session.getStartAt(),
                session.getEndAt(),
                session.getCapacity(),
                session.getStatus()
        );
    }
}
