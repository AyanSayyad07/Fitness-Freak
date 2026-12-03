package com.fitnessstudio.dashboard;

public record DashboardSummary(
        long totalClients,
        long activeMemberships,
        long newLeads,
        long todayCheckIns,
        long todayYogaSessions,
        long completedPayments
) {
}