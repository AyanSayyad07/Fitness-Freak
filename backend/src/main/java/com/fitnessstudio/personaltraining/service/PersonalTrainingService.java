package com.fitnessstudio.personaltraining.service;

import com.fitnessstudio.personaltraining.PersonalTrainingBooking;
import com.fitnessstudio.personaltraining.PersonalTrainingBookingRepository;
import com.fitnessstudio.personaltraining.PersonalTrainingStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class PersonalTrainingService {

    private final PersonalTrainingBookingRepository bookingRepository;

    public PersonalTrainingService(
            PersonalTrainingBookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public List<PersonalTrainingBooking> getAllBookings() {
        return bookingRepository.findAll();
    }

    @Transactional(readOnly = true)
    public PersonalTrainingBooking getBookingById(UUID bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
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
        return bookingRepository.findByTrainerIdAndStartAtBetween(
                trainerId, start, end);
    }
}