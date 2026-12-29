
package com.fitnessstudio.payment.controller;

import com.fitnessstudio.payment.Payment;
import com.fitnessstudio.payment.PaymentMethod;
import com.fitnessstudio.payment.PaymentStatus;
import com.fitnessstudio.payment.dto.PaymentResponse;
import com.fitnessstudio.payment.dto.RecordPaymentRequest;
import com.fitnessstudio.payment.service.PaymentService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // Record a payment
    @PostMapping
    public PaymentResponse recordPayment(
            @Valid @RequestBody RecordPaymentRequest request,
            Authentication authentication) {

        Payment payment = paymentService.recordPayment(
                request,
                authentication.getName()
        );

        return toResponse(payment);
    }

    // Get all payments
    @GetMapping
    public List<PaymentResponse> getAllPayments() {
        return paymentService.getAllPayments()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get payment by ID
    @GetMapping("/{paymentId}")
    public PaymentResponse getPaymentById(
            @PathVariable UUID paymentId) {

        return toResponse(
                paymentService.getPaymentById(paymentId)
        );
    }

    // Get payments for a membership
    @GetMapping("/membership/{membershipId}")
    public List<PaymentResponse> getPaymentsByMembership(
            @PathVariable UUID membershipId) {

        return paymentService.getPaymentsByMembership(membershipId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get payments by status
    @GetMapping("/status/{status}")
    public List<PaymentResponse> getPaymentsByStatus(
            @PathVariable PaymentStatus status) {

        return paymentService.getPaymentsByStatus(status)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get payments by method
    @GetMapping("/method/{method}")
    public List<PaymentResponse> getPaymentsByMethod(
            @PathVariable PaymentMethod method) {

        return paymentService.getPaymentsByMethod(method)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // OWNER authorizes activation with an outstanding balance
    @PostMapping("/membership/{membershipId}/authorize-partial-payment")
    public void authorizePartialPayment(
            @PathVariable UUID membershipId,
            Authentication authentication) {

        paymentService.authorizePartialPayment(
                membershipId,
                authentication.getName()
        );
    }

    // OWNER refunds a completed payment
    @PostMapping("/{paymentId}/refund")
    public PaymentResponse refundPayment(
            @PathVariable UUID paymentId,
            Authentication authentication) {

        return toResponse(
                paymentService.refundPayment(paymentId, authentication.getName())
        );
    }

    // Convert Payment entity into a safe response DTO
    private PaymentResponse toResponse(Payment payment) {

        return new PaymentResponse(
                payment.getId(),
                payment.getMembership().getId(),
                payment.getMembership().getClient().getId(),
                payment.getMembership().getClient().getUser().getFullName(),
                payment.getAmount(),
                payment.getPaymentMethod(),
                payment.getPaymentStatus(),
                payment.getTransactionReference(),
                payment.getReceivedBy() != null
                        ? payment.getReceivedBy().getFullName()
                        : null,
                payment.getPaymentDate(),
                payment.getNotes()
        );
    }
}
