
package com.fitnessstudio.payment.dto;

import com.fitnessstudio.payment.PaymentMethod;
import com.fitnessstudio.payment.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record PaymentResponse(

        UUID id,

        UUID membershipId,

        UUID clientId,

        String clientName,

        BigDecimal amount,

        PaymentMethod paymentMethod,

        PaymentStatus paymentStatus,

        String transactionReference,

        String receivedByName,

        Instant paymentDate,

        String notes

) {
}
