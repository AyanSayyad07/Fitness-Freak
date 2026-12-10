
package com.fitnessstudio.payment.dto;

import com.fitnessstudio.payment.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public record RecordPaymentRequest(

        @NotNull(message = "Membership ID is required")
        UUID membershipId,

        @NotNull(message = "Payment amount is required")
        @DecimalMin(
                value = "0.01",
                message = "Payment amount must be greater than zero"
        )
        BigDecimal amount,

        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod,

        @Size(max = 255, message = "Transaction reference cannot exceed 255 characters")
        String transactionReference,

        @Size(max = 2000, message = "Notes cannot exceed 2000 characters")
        String notes

) {
}
