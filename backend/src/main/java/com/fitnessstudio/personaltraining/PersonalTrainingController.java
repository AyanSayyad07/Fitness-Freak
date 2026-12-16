
package com.fitnessstudio.personaltraining;

import com.fitnessstudio.personaltraining.dto.PersonalTrainingBookingRequest;
import com.fitnessstudio.personaltraining.dto.PersonalTrainingBookingResponse;
import com.fitnessstudio.personaltraining.service.PersonalTrainingService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/personal-training")
public class PersonalTrainingController {

    private final PersonalTrainingService personalTrainingService;

    public PersonalTrainingController(
            PersonalTrainingService personalTrainingService) {
        this.personalTrainingService = personalTrainingService;
    }

    @GetMapping
    public List<PersonalTrainingBookingResponse> getAllBookings() {
        return personalTrainingService.getAllBookings()
                .stream()
                .map(PersonalTrainingBookingResponse::new)
                .toList();
    }

    @GetMapping("/{id}")
    public PersonalTrainingBookingResponse getBookingById(
            @PathVariable UUID id) {

        return new PersonalTrainingBookingResponse(
                personalTrainingService.getBookingById(id));
    }

    @GetMapping("/client/{clientId}")
    public List<PersonalTrainingBookingResponse> getClientBookings(
            @PathVariable UUID clientId) {

        return personalTrainingService.getClientBookings(clientId)
                .stream()
                .map(PersonalTrainingBookingResponse::new)
                .toList();
    }

    @GetMapping("/trainer/{trainerId}")
    public List<PersonalTrainingBookingResponse> getTrainerBookings(
            @PathVariable UUID trainerId) {

        return personalTrainingService.getTrainerBookings(trainerId)
                .stream()
                .map(PersonalTrainingBookingResponse::new)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PersonalTrainingBookingResponse createBooking(
            @RequestBody PersonalTrainingBookingRequest request) {

        return new PersonalTrainingBookingResponse(
                personalTrainingService.createBooking(request));
    }

    @PatchMapping("/{id}/cancel")
    public PersonalTrainingBookingResponse cancelBooking(
            @PathVariable UUID id) {

        return new PersonalTrainingBookingResponse(
                personalTrainingService.cancelBooking(id));
    }

    @PatchMapping("/{id}/complete")
    public PersonalTrainingBookingResponse completeBooking(
            @PathVariable UUID id) {

        return new PersonalTrainingBookingResponse(
                personalTrainingService.completeBooking(id));
    }

    @PatchMapping("/{id}/no-show")
    public PersonalTrainingBookingResponse markNoShow(
            @PathVariable UUID id) {

        return new PersonalTrainingBookingResponse(
                personalTrainingService.markNoShow(id));
    }
}
