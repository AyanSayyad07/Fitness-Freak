
package com.fitnessstudio.classbooking.controller;

import com.fitnessstudio.classbooking.dto.YogaSessionRequest;
import com.fitnessstudio.classbooking.dto.YogaSessionResponse;
import com.fitnessstudio.classbooking.service.YogaSessionService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/yoga/sessions")
public class YogaSessionController {

    private final YogaSessionService yogaSessionService;

    public YogaSessionController(YogaSessionService yogaSessionService) {
        this.yogaSessionService = yogaSessionService;
    }

    @GetMapping
    public List<YogaSessionResponse> getAllSessions() {
        return yogaSessionService.getAllSessions();
    }

    @GetMapping("/date/{date}")
    public List<YogaSessionResponse> getSessionsByDate(
            @PathVariable
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date
    ) {
        return yogaSessionService.getSessionsByDate(date);
    }

    @GetMapping("/batch/{batchId}")
    public List<YogaSessionResponse> getSessionsByBatch(
            @PathVariable UUID batchId
    ) {
        return yogaSessionService.getSessionsByBatch(batchId);
    }

    @GetMapping("/{sessionId}")
    public YogaSessionResponse getSessionById(
            @PathVariable UUID sessionId
    ) {
        return yogaSessionService.getSessionById(sessionId);
    }

    @PostMapping
    public YogaSessionResponse createSession(
            @Valid @RequestBody YogaSessionRequest request
    ) {
        return yogaSessionService.createSession(request);
    }

    @PatchMapping("/{sessionId}/cancel")
    public YogaSessionResponse cancelSession(
            @PathVariable UUID sessionId
    ) {
        return yogaSessionService.cancelSession(sessionId);
    }

    @PatchMapping("/{sessionId}/complete")
    public YogaSessionResponse completeSession(
            @PathVariable UUID sessionId
    ) {
        return yogaSessionService.completeSession(sessionId);
    }
}
