
package com.fitnessstudio.reports.service;

import com.fitnessstudio.attendance.Attendance;
import com.fitnessstudio.attendance.AttendanceRepository;
import com.fitnessstudio.classbooking.*;
import com.fitnessstudio.client.*;
import com.fitnessstudio.membership.*;
import com.fitnessstudio.payment.*;
import com.fitnessstudio.personaltraining.*;
import com.fitnessstudio.reports.ReportSummary;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final ZoneId STUDIO_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final PaymentRepository paymentRepository;
    private final ClientRepository clientRepository;
    private final ClientMembershipRepository membershipRepository;
    private final AttendanceRepository attendanceRepository;
    private final YogaSessionRepository yogaSessionRepository;
    private final YogaBookingRepository yogaBookingRepository;
    private final PersonalTrainingBookingRepository trainingRepository;

    public ReportService(
            PaymentRepository paymentRepository,
            ClientRepository clientRepository,
            ClientMembershipRepository membershipRepository,
            AttendanceRepository attendanceRepository,
            YogaSessionRepository yogaSessionRepository,
            YogaBookingRepository yogaBookingRepository,
            PersonalTrainingBookingRepository trainingRepository) {

        this.paymentRepository = paymentRepository;
        this.clientRepository = clientRepository;
        this.membershipRepository = membershipRepository;
        this.attendanceRepository = attendanceRepository;
        this.yogaSessionRepository = yogaSessionRepository;
        this.yogaBookingRepository = yogaBookingRepository;
        this.trainingRepository = trainingRepository;
    }

    public ReportSummary getReport(LocalDate from, LocalDate to) {

        if (from == null || to == null || from.isAfter(to)) {
            throw new IllegalArgumentException(
                    "Please provide a valid date range."
            );
        }

        if (from.plusDays(365).isBefore(to)) {
            throw new IllegalArgumentException(
                    "Report date range cannot exceed 366 days."
            );
        }

        Instant start = from.atStartOfDay(STUDIO_ZONE).toInstant();
        Instant end = to.plusDays(1).atStartOfDay(STUDIO_ZONE).toInstant();

        List<Payment> payments = paymentRepository.findAll();
        List<Client> clients = clientRepository.findAll();
        List<ClientMembership> memberships = membershipRepository.findAll();
        List<Attendance> attendance = attendanceRepository.findAll();
        List<YogaSession> yogaSessions = yogaSessionRepository.findAll();
        List<YogaBooking> yogaBookings = yogaBookingRepository.findAll();
        List<PersonalTrainingBooking> trainingBookings = trainingRepository.findAll();

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal outstandingBalance = BigDecimal.ZERO;

        Map<LocalDate, BigDecimal> dailyRevenue = new TreeMap<>();
        Map<String, BigDecimal> monthlyRevenue = new TreeMap<>();
        Map<String, BigDecimal> yearlyRevenue = new TreeMap<>();
        Map<String, BigDecimal> revenueByPaymentMethod = new TreeMap<>();

        DateTimeFormatter monthFormat =
                DateTimeFormatter.ofPattern("yyyy-MM");

        for (Payment payment : payments) {

            if (payment.getPaymentStatus() != PaymentStatus.COMPLETED
                    || payment.getPaymentDate() == null) {
                continue;
            }

            Instant paymentDate = payment.getPaymentDate();

            if (paymentDate.isBefore(start) || !paymentDate.isBefore(end)) {
                continue;
            }

            BigDecimal amount = payment.getAmount();

            if (amount == null) {
                continue;
            }

            totalRevenue = totalRevenue.add(amount);

            LocalDate date = paymentDate
                    .atZone(STUDIO_ZONE)
                    .toLocalDate();

            String month = date.format(monthFormat);
            String year = String.valueOf(date.getYear());

            dailyRevenue.merge(date, amount, BigDecimal::add);
            monthlyRevenue.merge(month, amount, BigDecimal::add);
            yearlyRevenue.merge(year, amount, BigDecimal::add);

            String method = payment.getPaymentMethod() == null
                    ? "OTHER"
                    : payment.getPaymentMethod().name();

            revenueByPaymentMethod.merge(
                    method, amount, BigDecimal::add
            );
        }

        for (ClientMembership membership : memberships) {

            if (membership.getStatus() != MembershipStatus.ACTIVE
                    && membership.getStatus() != MembershipStatus.PENDING) {
                continue;
            }

            BigDecimal total = membership.getTotalAmount();
            BigDecimal paid = membership.getPaidAmount();

            if (total != null) {
                BigDecimal balance = total.subtract(
                        paid == null ? BigDecimal.ZERO : paid
                );

                if (balance.compareTo(BigDecimal.ZERO) > 0) {
                    outstandingBalance =
                            outstandingBalance.add(balance);
                }
            }
        }

        long activeClients = clients.stream()
                .filter(c -> c.getStatus() == ClientStatus.ACTIVE)
                .count();

        long inactiveClients = clients.stream()
                .filter(c -> c.getStatus() == ClientStatus.INACTIVE)
                .count();

        long newClients = clients.stream()
                .filter(c -> c.getUser() != null)
                .filter(c -> c.getUser().getCreatedAt() != null)
                .filter(c -> isWithin(
                        c.getUser().getCreatedAt(), start, end
                ))
                .count();

        long activeMemberships = memberships.stream()
                .filter(m -> m.getStatus() == MembershipStatus.ACTIVE)
                .count();

        long pendingMemberships = memberships.stream()
                .filter(m -> m.getStatus() == MembershipStatus.PENDING)
                .count();

        long expiredMemberships = memberships.stream()
                .filter(m -> m.getStatus() == MembershipStatus.EXPIRED)
                .count();

        long cancelledMemberships = memberships.stream()
                .filter(m -> m.getStatus() == MembershipStatus.CANCELLED)
                .count();

        long totalVisits = attendance.stream()
                .filter(a -> a.getCheckInAt() != null)
                .filter(a -> isWithin(a.getCheckInAt(), start, end))
                .count();

        long currentlyInside = attendance.stream()
                .filter(a -> a.getCheckOutAt() == null)
                .count();

        long totalYogaSessions = yogaSessions.stream()
                .filter(s -> !s.getSessionDate().isBefore(from))
                .filter(s -> !s.getSessionDate().isAfter(to))
                .count();

        long confirmedYogaBookings = countYogaBookings(
                yogaBookings, from, to, YogaBookingStatus.CONFIRMED
        );

        long cancelledYogaBookings = countYogaBookings(
                yogaBookings, from, to, YogaBookingStatus.CANCELLED
        );

        long attendedYogaBookings = countYogaBookings(
                yogaBookings, from, to, YogaBookingStatus.ATTENDED
        );

        long noShowYogaBookings = countYogaBookings(
                yogaBookings, from, to, YogaBookingStatus.NO_SHOW
        );

        long bookedTrainingSessions = countTraining(
                trainingBookings, start, end, PersonalTrainingStatus.BOOKED
        );

        long completedTrainingSessions = countTraining(
                trainingBookings, start, end, PersonalTrainingStatus.COMPLETED
        );

        long cancelledTrainingSessions = countTraining(
                trainingBookings, start, end, PersonalTrainingStatus.CANCELLED
        );

        long noShowTrainingSessions = countTraining(
                trainingBookings, start, end, PersonalTrainingStatus.NO_SHOW
        );

        return new ReportSummary(
                from,
                to,
                totalRevenue,
                outstandingBalance,
                dailyRevenue,
                monthlyRevenue,
                yearlyRevenue,
                revenueByPaymentMethod,
                clientRepository.count(),
                activeClients,
                inactiveClients,
                newClients,
                activeMemberships,
                pendingMemberships,
                expiredMemberships,
                cancelledMemberships,
                totalVisits,
                currentlyInside,
                totalYogaSessions,
                confirmedYogaBookings,
                cancelledYogaBookings,
                attendedYogaBookings,
                noShowYogaBookings,
                bookedTrainingSessions,
                completedTrainingSessions,
                cancelledTrainingSessions,
                noShowTrainingSessions
        );
    }

    private boolean isWithin(
            Instant value, Instant start, Instant end) {
        return !value.isBefore(start) && value.isBefore(end);
    }

    private long countYogaBookings(
            List<YogaBooking> bookings,
            LocalDate from,
            LocalDate to,
            YogaBookingStatus status) {

        return bookings.stream()
                .filter(b -> b.getStatus() == status)
                .filter(b -> b.getSession() != null)
                .filter(b -> !b.getSession().getSessionDate().isBefore(from))
                .filter(b -> !b.getSession().getSessionDate().isAfter(to))
                .count();
    }

    private long countTraining(
            List<PersonalTrainingBooking> bookings,
            Instant start,
            Instant end,
            PersonalTrainingStatus status) {

        return bookings.stream()
                .filter(b -> b.getStatus() == status)
                .filter(b -> b.getStartAt() != null)
                .filter(b -> isWithin(b.getStartAt(), start, end))
                .count();
    }
}
