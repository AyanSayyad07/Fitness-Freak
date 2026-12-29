
package com.fitnessstudio.attendance.service;

import com.fitnessstudio.attendance.Attendance;
import com.fitnessstudio.attendance.AttendanceRepository;
import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.membership.ClientMembership;
import com.fitnessstudio.membership.ClientMembershipRepository;
import com.fitnessstudio.membership.MembershipCategory;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class AttendanceService {

    private static final ZoneId STUDIO_ZONE = ZoneId.of("Asia/Kolkata");

    private final AttendanceRepository attendanceRepository;
    private final ClientRepository clientRepository;
    private final ClientMembershipRepository membershipRepository;
    private final UserRepository userRepository;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            ClientRepository clientRepository,
            ClientMembershipRepository membershipRepository,
            UserRepository userRepository) {

        this.attendanceRepository = attendanceRepository;
        this.clientRepository = clientRepository;
        this.membershipRepository = membershipRepository;
        this.userRepository = userRepository;
    }

    public Attendance checkIn(
            UUID clientId,
            String staffEmail,
            String notes) {

        Client client = clientRepository.findById(clientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Client not found."));

        if (client.getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Inactive clients cannot check in.");
        }

        if (attendanceRepository
                .findByClientIdAndCheckOutAtIsNull(clientId)
                .isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This client already has an active gym visit.");
        }

        LocalDate today = LocalDate.now(STUDIO_ZONE);

        List<ClientMembership> activeMemberships =
                membershipRepository.findByClientIdAndStatus(
                        clientId, MembershipStatus.ACTIVE);

        ClientMembership validMembership = activeMemberships.stream()
                .filter(membership ->
                        !today.isBefore(membership.getStartDate())
                        && !today.isAfter(membership.getEndDate()))
                .filter(membership -> {
                    MembershipCategory category =
                            membership.getPlan().getCategory();

                    return category == MembershipCategory.GYM
                            || category == MembershipCategory.COMBINED;
                })
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Client does not have a valid active gym membership."));

        User staff = getAuthorizedStaff(staffEmail);

        Attendance attendance = new Attendance();
        attendance.setClient(client);
        attendance.setMembership(validMembership);
        attendance.setCheckInAt(Instant.now());
        attendance.setCheckedInBy(staff);
        attendance.setNotes(
                notes == null || notes.isBlank() ? null : notes.trim());

        return attendanceRepository.save(attendance);
    }

    public Attendance checkOut(UUID clientId, String staffEmail) {

        Attendance attendance = attendanceRepository
                .findByClientIdAndCheckOutAtIsNull(clientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No active gym visit found for this client."));

        User staff = getAuthorizedStaff(staffEmail);

        attendance.setCheckOutAt(Instant.now());
        attendance.setCheckedOutBy(staff);

        return attendanceRepository.save(attendance);
    }

    private User getAuthorizedStaff(String email) {

        User user = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found."));

        if (user.getStatus() != UserStatus.ACTIVE
                || (user.getRole() != Role.OWNER
                && user.getRole() != Role.STAFF)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only active staff or owners can manage attendance.");
        }

        return user;
    }

    @Transactional(readOnly = true)
    public List<Attendance> getAllAttendance() {
        return attendanceRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(
                        Attendance::getCheckInAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public Attendance getAttendanceById(UUID attendanceId) {
        return attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Attendance record not found."));
    }

    @Transactional(readOnly = true)
    public List<Attendance> getClientAttendance(UUID clientId) {
        return attendanceRepository
                .findByClientIdOrderByCheckInAtDesc(clientId);
    }

    @Transactional(readOnly = true)
    public Attendance getActiveVisit(UUID clientId) {
        return attendanceRepository
                .findByClientIdAndCheckOutAtIsNull(clientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No active visit found."));
    }

    @Transactional(readOnly = true)
    public List<Attendance> getAllActiveVisits() {
        return attendanceRepository.findByCheckOutAtIsNull()
                .stream()
                .sorted(Comparator.comparing(
                        Attendance::getCheckInAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .toList();
    }
}
