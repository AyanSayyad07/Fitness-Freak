
package com.fitnessstudio.classbooking.service;

import com.fitnessstudio.classbooking.*;
import com.fitnessstudio.classbooking.dto.YogaBookingRequest;
import com.fitnessstudio.classbooking.dto.YogaBookingResponse;
import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.membership.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class YogaBookingService {

    private final YogaBookingRepository bookingRepository;
    private final YogaSessionRepository sessionRepository;
    private final ClientRepository clientRepository;
    private final ClientMembershipRepository membershipRepository;

    public YogaBookingService(
            YogaBookingRepository bookingRepository,
            YogaSessionRepository sessionRepository,
            ClientRepository clientRepository,
            ClientMembershipRepository membershipRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.sessionRepository = sessionRepository;
        this.clientRepository = clientRepository;
        this.membershipRepository = membershipRepository;
    }

    @Transactional(readOnly = true)
    public List<YogaBookingResponse> getAllBookings() {
        return bookingRepository.findAll()
                .stream()
                .sorted((a, b) -> {
                    if (a.getBookedAt() == null && b.getBookedAt() == null) return 0;
                    if (a.getBookedAt() == null) return 1;
                    if (b.getBookedAt() == null) return -1;
                    return b.getBookedAt().compareTo(a.getBookedAt());
                })
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<YogaBookingResponse> getBookingsBySession(UUID sessionId) {

        if (!sessionRepository.existsById(sessionId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Yoga session not found"
            );
        }

        return bookingRepository.findBySessionId(sessionId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<YogaBookingResponse> getClientBookings(UUID clientId) {

        if (!clientRepository.existsById(clientId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Client not found"
            );
        }

        return bookingRepository.findByClientId(clientId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public YogaBookingResponse getBookingById(UUID bookingId) {
        return toResponse(findBooking(bookingId));
    }

    public YogaBookingResponse createBooking(YogaBookingRequest request) {

        Instant now = Instant.now();

        YogaSession session = sessionRepository.findByIdForUpdate(request.sessionId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Yoga session not found"
                ));

        Client client = clientRepository.findByIdForUpdate(request.clientId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Client not found"
                ));

        if (client.getStatus() != ClientStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot book a session for an inactive client"
            );
        }

        if (session.getStatus() != YogaSessionStatus.SCHEDULED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This yoga session is not available for booking"
            );
        }

        if (!session.getStartAt().isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot book a session that has already started"
            );
        }

        LocalDate sessionDate = session.getSessionDate();

        boolean hasValidMembership = membershipRepository
                .findByClientIdAndStatus(
                        client.getId(),
                        MembershipStatus.ACTIVE
                )
                .stream()
                .anyMatch(membership -> {

                    MembershipCategory category =
                            membership.getPlan().getCategory();

                    boolean eligibleCategory =
                            category == MembershipCategory.YOGA
                            || category == MembershipCategory.COMBINED;

                    boolean coversSessionDate =
                            !membership.getStartDate().isAfter(sessionDate)
                            && !membership.getEndDate().isBefore(sessionDate);

                    return eligibleCategory && coversSessionDate;
                });

        if (!hasValidMembership) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Client must have an active Yoga or Combined membership covering the session date"
            );
        }

        YogaBooking existingBooking = bookingRepository
                .findBySessionIdAndClientId(
                        session.getId(),
                        client.getId()
                )
                .orElse(null);

        if (existingBooking != null
                && existingBooking.getStatus() != YogaBookingStatus.CANCELLED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Client already has a booking for this session"
            );
        }

        long upcomingBookings = bookingRepository.countUpcomingBookings(
                client.getId(),
                YogaBookingStatus.CONFIRMED,
                now
        );

        if (upcomingBookings > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Client can have only one upcoming yoga booking at a time"
            );
        }

        long confirmedBookings = bookingRepository.countBySessionIdAndStatus(
                session.getId(),
                YogaBookingStatus.CONFIRMED
        );

        if (confirmedBookings >= session.getCapacity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Yoga session is fully booked"
            );
        }

        YogaBooking booking;

        if (existingBooking != null) {

            booking = existingBooking;
            booking.setStatus(YogaBookingStatus.CONFIRMED);
            booking.setCancelledAt(null);

        } else {

            booking = new YogaBooking();
            booking.setSession(session);
            booking.setClient(client);
            booking.setStatus(YogaBookingStatus.CONFIRMED);
        }

        return toResponse(bookingRepository.save(booking));
    }

    public YogaBookingResponse cancelBooking(UUID bookingId) {

        YogaBooking booking = findBooking(bookingId);

        if (booking.getStatus() != YogaBookingStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only confirmed bookings can be cancelled"
            );
        }

        if (!booking.getSession().getStartAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Booking cannot be cancelled after the session has started"
            );
        }

        booking.setStatus(YogaBookingStatus.CANCELLED);
        booking.setCancelledAt(Instant.now());

        return toResponse(bookingRepository.save(booking));
    }

    public YogaBookingResponse markAttended(UUID bookingId) {
        YogaBooking booking = findBooking(bookingId);

        if (booking.getStatus() != YogaBookingStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only confirmed bookings can be marked as attended"
            );
        }

        booking.setStatus(YogaBookingStatus.ATTENDED);
        return toResponse(bookingRepository.save(booking));
    }

    public YogaBookingResponse markNoShow(UUID bookingId) {
        YogaBooking booking = findBooking(bookingId);

        if (booking.getStatus() != YogaBookingStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only confirmed bookings can be marked as no-show"
            );
        }

        booking.setStatus(YogaBookingStatus.NO_SHOW);
        return toResponse(bookingRepository.save(booking));
    }

    private YogaBooking findBooking(UUID bookingId) {

        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Yoga booking not found"
                ));
    }

    private YogaBookingResponse toResponse(YogaBooking booking) {

        YogaSession session = booking.getSession();
        Client client = booking.getClient();

        String clientName = client.getUser() != null
                ? client.getUser().getFullName()
                : null;

        return new YogaBookingResponse(
                booking.getId(),
                session.getId(),
                session.getBatch().getName(),
                session.getSessionDate(),
                session.getStartAt(),
                session.getEndAt(),
                client.getId(),
                clientName,
                booking.getStatus(),
                booking.getBookedAt(),
                booking.getCancelledAt()
        );
    }
}
