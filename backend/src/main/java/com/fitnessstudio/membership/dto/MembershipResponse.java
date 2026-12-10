package com.fitnessstudio.membership.dto;

import com.fitnessstudio.membership.MembershipCategory;
import com.fitnessstudio.membership.MembershipStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Instant;
import java.util.UUID;

public record MembershipResponse(

        UUID id,

        UUID clientId,
        String clientName,

        UUID planId,
        String planName,
        MembershipCategory category,

        LocalDate startDate,
        LocalDate endDate,

        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal remainingAmount,

        MembershipStatus status,

        String activatedByName,
        String partialPaymentAuthorizedByName,

        Instant createdAt,
        Instant updatedAt

) {}