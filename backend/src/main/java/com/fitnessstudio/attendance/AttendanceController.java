
package com.fitnessstudio.attendance;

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
    public Attendance checkIn(
            @PathVariable UUID clientId,
            @RequestBody(required = false) Map<String, String> request,
            Authentication authentication) {

        String notes = request != null ? request.get("notes") : null;

        return attendanceService.checkIn(
                clientId,
                authentication.getName(),
                notes
        );
    }

    @PostMapping("/check-out/{clientId}")
    public Attendance checkOut(
            @PathVariable UUID clientId,
            Authentication authentication) {

        return attendanceService.checkOut(
                clientId,
                authentication.getName()
        );
    }

    @GetMapping
    public List<Attendance> getAllAttendance() {
        return attendanceService.getAllAttendance();
    }

    @GetMapping("/active")
    public List<Attendance> getAllActiveVisits() {
        return attendanceService.getAllActiveVisits();
    }

    @GetMapping("/client/{clientId}")
    public List<Attendance> getClientAttendance(
            @PathVariable UUID clientId) {

        return attendanceService.getClientAttendance(clientId);
    }

    @GetMapping("/{attendanceId}")
    public Attendance getAttendanceById(
            @PathVariable UUID attendanceId) {

        return attendanceService.getAttendanceById(attendanceId);
    }
}
