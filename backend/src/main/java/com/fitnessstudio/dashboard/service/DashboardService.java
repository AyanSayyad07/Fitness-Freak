package com.fitnessstudio.dashboard.service;

import com.fitnessstudio.attendance.AttendanceRepository;
import com.fitnessstudio.classbooking.YogaSessionRepository;
import com.fitnessstudio.classbooking.YogaSessionStatus;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.dashboard.DashboardSummary;
import com.fitnessstudio.lead.LeadRepository;
import com.fitnessstudio.lead.LeadStatus;
import com.fitnessstudio.membership.ClientMembershipRepository;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.payment.PaymentRepository;
import com.fitnessstudio.payment.PaymentStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private static final ZoneId STUDIO_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final ClientRepository clientRepository;
    private final ClientMembershipRepository membershipRepository;
    private final LeadRepository leadRepository;
    private final AttendanceRepository attendanceRepository;
    private final YogaSessionRepository yogaSessionRepository;
    private final PaymentRepository paymentRepository;

    public DashboardService(
            ClientRepository clientRepository,
            ClientMembershipRepository membershipRepository,
            LeadRepository leadRepository,
            AttendanceRepository attendanceRepository,
            YogaSessionRepository yogaSessionRepository,
            PaymentRepository paymentRepository) {

        this.clientRepository = clientRepository;
        this.membershipRepository = membershipRepository;
        this.leadRepository = leadRepository;
        this.attendanceRepository = attendanceRepository;
        this.yogaSessionRepository = yogaSessionRepository;
        this.paymentRepository = paymentRepository;
    }

    public DashboardSummary getDashboardSummary() {

        LocalDate today = LocalDate.now(STUDIO_ZONE);

        Instant startOfDay = today.atStartOfDay(STUDIO_ZONE)
                .toInstant();

        Instant endOfDay = today.plusDays(1)
                .atStartOfDay(STUDIO_ZONE)
                .toInstant();

        long totalClients = clientRepository.count();

        long activeMemberships =
                membershipRepository.countByStatus(MembershipStatus.ACTIVE);

        long newLeads =
                leadRepository.countByStatus(LeadStatus.NEW);

        long todayCheckIns =
                attendanceRepository.countByCheckInAtBetween(
                        startOfDay,
                        endOfDay
                );

        long todayYogaSessions =
                yogaSessionRepository.countBySessionDateAndStatus(
                        today,
                        YogaSessionStatus.SCHEDULED
                );

        long completedPayments =
                paymentRepository.countByPaymentStatus(
                        PaymentStatus.COMPLETED
                );

        return new DashboardSummary(
                totalClients,
                activeMemberships,
                newLeads,
                todayCheckIns,
                todayYogaSessions,
                completedPayments
        );
    }
}