
package com.fitnessstudio.attendance;

import com.fitnessstudio.attendance.dto.AttendanceResponse;
import com.fitnessstudio.attendance.service.AttendanceService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/check-in/{clientId}")
    public AttendanceResponse checkIn(
            @PathVariable UUID clientId,
            @RequestBody(required = false) Map<String, String> request,
            Authentication authentication) {

        String notes = request != null ? request.get("notes") : null;

        return toResponse(attendanceService.checkIn(
                clientId,
                authentication.getName(),
                notes
        ));
    }

    @PostMapping("/check-out/{clientId}")
    public AttendanceResponse checkOut(
            @PathVariable UUID clientId,
            Authentication authentication) {

        return toResponse(attendanceService.checkOut(
                clientId,
                authentication.getName()
        ));
    }

    @GetMapping
    public List<AttendanceResponse> getAllAttendance() {
        return attendanceService.getAllAttendance()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/active")
    public List<AttendanceResponse> getAllActiveVisits() {
        return attendanceService.getAllActiveVisits()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/client/{clientId}")
    public List<AttendanceResponse> getClientAttendance(
            @PathVariable UUID clientId) {

        return attendanceService.getClientAttendance(clientId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/{attendanceId}")
    public AttendanceResponse getAttendanceById(
            @PathVariable UUID attendanceId) {

        return toResponse(
                attendanceService.getAttendanceById(attendanceId)
        );
    }

    private AttendanceResponse toResponse(Attendance attendance) {

        return new AttendanceResponse(
                attendance.getId(),
                attendance.getClient().getId(),
                attendance.getClient().getUser().getFullName(),

                attendance.getMembership() != null
                        ? attendance.getMembership().getId()
                        : null,

                attendance.getMembership() != null
                        ? attendance.getMembership().getPlan().getName()
                        : null,

                attendance.getCheckInAt(),
                attendance.getCheckOutAt(),

                attendance.getCheckedInBy() != null
                        ? attendance.getCheckedInBy().getFullName()
                        : null,

                attendance.getCheckedOutBy() != null
                        ? attendance.getCheckedOutBy().getFullName()
                        : null,

                attendance.getNotes()
        );
    }
}
