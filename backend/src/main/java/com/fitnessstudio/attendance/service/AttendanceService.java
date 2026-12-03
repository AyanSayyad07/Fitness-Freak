package com.fitnessstudio.attendance.service;

import com.fitnessstudio.attendance.Attendance;
import com.fitnessstudio.attendance.AttendanceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;

    public AttendanceService(AttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    @Transactional(readOnly = true)
    public List<Attendance> getAllAttendance() {
        return attendanceRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Attendance getAttendanceById(UUID attendanceId) {
        return attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new RuntimeException("Attendance record not found"));
    }

    @Transactional(readOnly = true)
    public List<Attendance> getClientAttendance(UUID clientId) {
        return attendanceRepository.findByClientIdOrderByCheckInAtDesc(clientId);
    }

    @Transactional(readOnly = true)
    public Attendance getActiveVisit(UUID clientId) {
        return attendanceRepository.findByClientIdAndCheckOutAtIsNull(clientId)
                .orElseThrow(() -> new RuntimeException("No active visit found"));
    }

    @Transactional(readOnly = true)
    public List<Attendance> getAllActiveVisits() {
        return attendanceRepository.findByCheckOutAtIsNull();
    }

    public Attendance saveAttendance(Attendance attendance) {
        return attendanceRepository.save(attendance);
    }
}