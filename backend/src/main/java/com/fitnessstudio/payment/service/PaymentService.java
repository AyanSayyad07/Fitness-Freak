
package com.fitnessstudio.payment.service;

import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.membership.ClientMembership;
import com.fitnessstudio.membership.ClientMembershipRepository;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.payment.Payment;
import com.fitnessstudio.payment.PaymentMethod;
import com.fitnessstudio.payment.PaymentRepository;
import com.fitnessstudio.payment.PaymentStatus;
import com.fitnessstudio.payment.dto.RecordPaymentRequest;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final ClientMembershipRepository membershipRepository;
    private final UserRepository userRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            ClientMembershipRepository membershipRepository,
            UserRepository userRepository) {

        this.paymentRepository = paymentRepository;
        this.membershipRepository = membershipRepository;
        this.userRepository = userRepository;
    }

    public Payment recordPayment(
            RecordPaymentRequest request,
            String authenticatedEmail) {

        if (request.paymentMethod() == PaymentMethod.ONLINE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Online payments are not available until a payment gateway is configured"
            );
        }

        ClientMembership membership = membershipRepository
                .findByIdForUpdate(request.membershipId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership not found"
                ));

        if (membership.getClient().getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot record payment for an inactive client"
            );
        }

        if (membership.getStatus() == MembershipStatus.CANCELLED
                || membership.getStatus() == MembershipStatus.EXPIRED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot record payment for a cancelled or expired membership"
            );
        }

        User receivedBy = userRepository
                .findByEmailIgnoreCase(authenticatedEmail.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        BigDecimal amount = request.amount();

        BigDecimal remainingAmount = membership.getTotalAmount()
                .subtract(membership.getPaidAmount());

        if (amount.compareTo(remainingAmount) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment exceeds the remaining membership balance of "
                            + remainingAmount
            );
        }

        Payment payment = new Payment();

        payment.setMembership(membership);
        payment.setAmount(amount);
        payment.setPaymentMethod(request.paymentMethod());
        payment.setPaymentStatus(PaymentStatus.COMPLETED);
        payment.setTransactionReference(request.transactionReference());
        payment.setNotes(request.notes());
        payment.setReceivedBy(receivedBy);
        payment.setPaymentDate(Instant.now());

        BigDecimal updatedPaidAmount = membership.getPaidAmount()
                .add(amount);

        membership.setPaidAmount(updatedPaidAmount);

        if (updatedPaidAmount.compareTo(membership.getTotalAmount()) == 0
                && membership.getStatus() == MembershipStatus.PENDING) {

            membership.setStatus(MembershipStatus.ACTIVE);
            membership.setActivatedBy(receivedBy);
        }

        Payment savedPayment = paymentRepository.save(payment);
        membershipRepository.save(membership);

        return savedPayment;
    }

    public void authorizePartialPayment(
            UUID membershipId,
            String authenticatedEmail) {

        ClientMembership membership = membershipRepository
                .findByIdForUpdate(membershipId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership not found"
                ));

        User owner = userRepository
                .findByEmailIgnoreCase(authenticatedEmail.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        if (!"OWNER".equals(owner.getRole().name())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the owner can authorize partial payment"
            );
        }

        if (membership.getClient().getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot activate a membership for an inactive client"
            );
        }

        if (membership.getStatus() != MembershipStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only pending memberships can be authorized"
            );
        }

        BigDecimal paidAmount = membership.getPaidAmount();
        BigDecimal totalAmount = membership.getTotalAmount();

        if (paidAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A partial payment must be received before authorization"
            );
        }

        if (paidAmount.compareTo(totalAmount) >= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This membership does not have an outstanding balance"
            );
        }

        membership.setPartialPaymentAuthorizedBy(owner);
        membership.setActivatedBy(owner);
        membership.setStatus(MembershipStatus.ACTIVE);

        membershipRepository.save(membership);
    }

    public Payment refundPayment(UUID paymentId, String authenticatedEmail) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment not found"
                ));

        User owner = userRepository
                .findByEmailIgnoreCase(authenticatedEmail.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        if (!"OWNER".equals(owner.getRole().name())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the owner can refund payments"
            );
        }

        if (payment.getPaymentStatus() != PaymentStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only completed payments can be refunded"
            );
        }

        ClientMembership membership = membershipRepository
                .findByIdForUpdate(payment.getMembership().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Membership not found"
                ));

        BigDecimal newPaid = membership.getPaidAmount().subtract(payment.getAmount());
        if (newPaid.compareTo(BigDecimal.ZERO) < 0) {
            newPaid = BigDecimal.ZERO;
        }

        membership.setPaidAmount(newPaid);

        if (newPaid.compareTo(membership.getTotalAmount()) < 0
                && membership.getPartialPaymentAuthorizedBy() == null
                && membership.getStatus() == MembershipStatus.ACTIVE) {
            membership.setStatus(MembershipStatus.PENDING);
        }

        payment.setPaymentStatus(PaymentStatus.REFUNDED);

        membershipRepository.save(membership);
        return paymentRepository.save(payment);
    }

    @Transactional(readOnly = true)
    public Payment getPaymentById(UUID paymentId) {
        return paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment not found"
                ));
    }

    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByMembership(UUID membershipId) {
        return paymentRepository.findByMembershipId(membershipId);
    }

    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByStatus(PaymentStatus status) {
        return paymentRepository.findByPaymentStatus(status);
    }

    @Transactional(readOnly = true)
    public List<Payment> getPaymentsByMethod(PaymentMethod method) {
        return paymentRepository.findByPaymentMethod(method);
    }

    @Transactional(readOnly = true)
    public List<Payment> getAllPayments() {
        return paymentRepository.findAll()
                .stream()
                .sorted((a, b) -> {
                    if (a.getPaymentDate() == null && b.getPaymentDate() == null) return 0;
                    if (a.getPaymentDate() == null) return 1;
                    if (b.getPaymentDate() == null) return -1;
                    return b.getPaymentDate().compareTo(a.getPaymentDate());
                })
                .toList();
    }
}
