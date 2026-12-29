
package com.fitnessstudio.personaltraining.service;

import com.fitnessstudio.client.Client;
import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.common.BusinessException;
import com.fitnessstudio.membership.ClientMembershipRepository;
import com.fitnessstudio.membership.MembershipCategory;
import com.fitnessstudio.membership.MembershipStatus;
import com.fitnessstudio.personaltraining.PersonalTrainingBooking;
import com.fitnessstudio.personaltraining.PersonalTrainingBookingRepository;
import com.fitnessstudio.personaltraining.PersonalTrainingStatus;
import com.fitnessstudio.personaltraining.dto.PersonalTrainingBookingRequest;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class PersonalTrainingService {

    private static final ZoneId STUDIO_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final PersonalTrainingBookingRepository bookingRepository;
    private final ClientRepository clientRepository;
    private final UserRepository userRepository;
    private final ClientMembershipRepository membershipRepository;

    public PersonalTrainingService(
            PersonalTrainingBookingRepository bookingRepository,
            ClientRepository clientRepository,
            UserRepository userRepository,
            ClientMembershipRepository membershipRepository) {

        this.bookingRepository = bookingRepository;
        this.clientRepository = clientRepository;
        this.userRepository = userRepository;
        this.membershipRepository = membershipRepository;
    }

    public PersonalTrainingBooking createBooking(
            PersonalTrainingBookingRequest request) {

        if (request == null ||
                request.getClientId() == null ||
                request.getTrainerId() == null ||
                request.getStartAt() == null ||
                request.getEndAt() == null) {
            throw new BusinessException(
                    "All booking details are required");
        }

        Instant startAt = request.getStartAt();
        Instant endAt = request.getEndAt();

        if (!startAt.isAfter(Instant.now())) {
            throw new BusinessException(
                    "Booking must be in the future");
        }

        if (!endAt.isAfter(startAt)) {
            throw new BusinessException(
                    "End time must be after start time");
        }

        Client client = clientRepository
                .findByIdForUpdate(request.getClientId())
                .orElseThrow(() ->
                        new BusinessException("Client not found"));

        if (client.getStatus() != ClientStatus.ACTIVE) {
            throw new BusinessException("Client is not active");
        }

        User trainer = userRepository.findById(request.getTrainerId())
                .orElseThrow(() ->
                        new BusinessException("Trainer not found"));

        if (trainer.getRole() != Role.STAFF ||
                trainer.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessException(
                    "Trainer must be an active staff member");
        }

        LocalDate bookingDate = startAt
                .atZone(STUDIO_ZONE)
                .toLocalDate();

        boolean hasValidMembership = membershipRepository
                .findByClientIdAndStatus(
                        client.getId(),
                        MembershipStatus.ACTIVE)
                .stream()
                .anyMatch(membership ->
                        membership.getPlan().getCategory()
                                == MembershipCategory.PERSONAL_TRAINING
                        && !bookingDate.isBefore(membership.getStartDate())
                        && !bookingDate.isAfter(membership.getEndDate())
                );

        if (!hasValidMembership) {
            throw new BusinessException(
                    "Client must have an active Personal Training membership covering the booking date");
        }

        if (bookingRepository.existsClientOverlap(
                client.getId(), startAt, endAt)) {
            throw new BusinessException(
                    "Client already has another booking during this time");
        }

        if (bookingRepository.existsTrainerOverlap(
                trainer.getId(), startAt, endAt)) {
            throw new BusinessException(
                    "Trainer already has another booking during this time");
        }

        PersonalTrainingBooking booking = new PersonalTrainingBooking();

        booking.setClient(client);
        booking.setTrainer(trainer);
        booking.setStartAt(startAt);
        booking.setEndAt(endAt);
        booking.setStatus(PersonalTrainingStatus.BOOKED);
        booking.setNotes(request.getNotes());

        return bookingRepository.save(booking);
    }

    @Transactional(readOnly = true)
    public List<PersonalTrainingBooking> getAllBookings() {
        return bookingRepository.findAll()
                .stream()
                .sorted((a, b) -> {
                    if (a.getStartAt() == null && b.getStartAt() == null) return 0;
                    if (a.getStartAt() == null) return 1;
                    if (b.getStartAt() == null) return -1;
                    return b.getStartAt().compareTo(a.getStartAt());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public PersonalTrainingBooking getBookingById(UUID bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() ->
                        new BusinessException("Booking not found"));
    }

    @Transactional(readOnly = true)
    public List<PersonalTrainingBooking> getClientBookings(UUID clientId) {
        return bookingRepository.findByClientId(clientId);
    }

    @Transactional(readOnly = true)
    public List<PersonalTrainingBooking> getTrainerBookings(UUID trainerId) {
        return bookingRepository.findByTrainerId(trainerId);
    }

    @Transactional(readOnly = true)
    public List<PersonalTrainingBooking> getBookingsByStatus(
            PersonalTrainingStatus status) {
        return bookingRepository.findByStatus(status);
    }

    @Transactional(readOnly = true)
    public List<PersonalTrainingBooking> getTrainerSchedule(
            UUID trainerId,
            Instant start,
            Instant end) {

        if (start == null || end == null || !end.isAfter(start)) {
            throw new BusinessException(
                    "Invalid schedule date range");
        }

        return bookingRepository.findByTrainerIdAndStartAtBetween(
                trainerId, start, end);
    }

    public PersonalTrainingBooking cancelBooking(UUID bookingId) {

        PersonalTrainingBooking booking = getBookingById(bookingId);

        if (booking.getStatus() != PersonalTrainingStatus.BOOKED) {
            throw new BusinessException(
                    "Only booked sessions can be cancelled");
        }

        if (!booking.getStartAt().isAfter(Instant.now())) {
            throw new BusinessException(
                    "Started sessions cannot be cancelled");
        }

        booking.setStatus(PersonalTrainingStatus.CANCELLED);

        return bookingRepository.save(booking);
    }

    public PersonalTrainingBooking completeBooking(UUID bookingId) {

        PersonalTrainingBooking booking = getBookingById(bookingId);

        if (booking.getStatus() != PersonalTrainingStatus.BOOKED) {
            throw new BusinessException(
                    "Only booked sessions can be completed");
        }

        booking.setStatus(PersonalTrainingStatus.COMPLETED);

        return bookingRepository.save(booking);
    }

    public PersonalTrainingBooking markNoShow(UUID bookingId) {

        PersonalTrainingBooking booking = getBookingById(bookingId);

        if (booking.getStatus() != PersonalTrainingStatus.BOOKED) {
            throw new BusinessException(
                    "Only booked sessions can be marked as no-show");
        }

        booking.setStatus(PersonalTrainingStatus.NO_SHOW);

        return bookingRepository.save(booking);
    }
}
