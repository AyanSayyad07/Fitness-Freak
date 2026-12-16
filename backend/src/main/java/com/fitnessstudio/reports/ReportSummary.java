
package com.fitnessstudio.reports;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

public record ReportSummary(
        LocalDate from,
        LocalDate to,

        // Revenue
        BigDecimal totalRevenue,
        BigDecimal outstandingBalance,
        Map<LocalDate, BigDecimal> dailyRevenue,
        Map<String, BigDecimal> monthlyRevenue,
        Map<String, BigDecimal> yearlyRevenue,
        Map<String, BigDecimal> revenueByPaymentMethod,

        // Clients
        long totalClients,
        long activeClients,
        long inactiveClients,
        long newClients,

        // Memberships
        long activeMemberships,
        long pendingMemberships,
        long expiredMemberships,
        long cancelledMemberships,

        // Attendance
        long totalVisits,
        long currentlyInside,

        // Yoga
        long totalYogaSessions,
        long confirmedYogaBookings,
        long cancelledYogaBookings,
        long attendedYogaBookings,
        long noShowYogaBookings,

        // Personal training
        long bookedTrainingSessions,
        long completedTrainingSessions,
        long cancelledTrainingSessions,
        long noShowTrainingSessions
) {
}
