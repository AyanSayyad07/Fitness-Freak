
package com.fitnessstudio.classbooking.controller;

import com.fitnessstudio.classbooking.dto.YogaBookingRequest;
import com.fitnessstudio.classbooking.dto.YogaBookingResponse;
import com.fitnessstudio.classbooking.service.YogaBookingService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/yoga/bookings")
public class YogaBookingController {

    private final YogaBookingService yogaBookingService;

    public YogaBookingController(YogaBookingService yogaBookingService) {
        this.yogaBookingService = yogaBookingService;
    }

    @GetMapping
    public List<YogaBookingResponse> getAllBookings() {
        return yogaBookingService.getAllBookings();
    }

    @GetMapping("/{bookingId}")
    public YogaBookingResponse getBookingById(
            @PathVariable UUID bookingId
    ) {
        return yogaBookingService.getBookingById(bookingId);
    }

    @GetMapping("/session/{sessionId}")
    public List<YogaBookingResponse> getBookingsBySession(
            @PathVariable UUID sessionId
    ) {
        return yogaBookingService.getBookingsBySession(sessionId);
    }

    @GetMapping("/client/{clientId}")
    public List<YogaBookingResponse> getClientBookings(
            @PathVariable UUID clientId
    ) {
        return yogaBookingService.getClientBookings(clientId);
    }

    @PostMapping
    public YogaBookingResponse createBooking(
            @Valid @RequestBody YogaBookingRequest request
    ) {
        return yogaBookingService.createBooking(request);
    }

    @PatchMapping("/{bookingId}/cancel")
    public YogaBookingResponse cancelBooking(
            @PathVariable UUID bookingId
    ) {
        return yogaBookingService.cancelBooking(bookingId);
    }

    @PatchMapping("/{bookingId}/attend")
    public YogaBookingResponse markAttended(
            @PathVariable UUID bookingId
    ) {
        return yogaBookingService.markAttended(bookingId);
    }

    @PatchMapping("/{bookingId}/no-show")
    public YogaBookingResponse markNoShow(
            @PathVariable UUID bookingId
    ) {
        return yogaBookingService.markNoShow(bookingId);
    }
}
