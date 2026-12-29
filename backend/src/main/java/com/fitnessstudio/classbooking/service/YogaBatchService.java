
package com.fitnessstudio.classbooking.service;

import com.fitnessstudio.classbooking.YogaBatch;
import com.fitnessstudio.classbooking.YogaBatchRepository;
import com.fitnessstudio.classbooking.dto.YogaBatchRequest;
import com.fitnessstudio.classbooking.dto.YogaBatchResponse;
import com.fitnessstudio.user.Role;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class YogaBatchService {

    private final YogaBatchRepository batchRepository;
    private final UserRepository userRepository;

    public YogaBatchService(
            YogaBatchRepository batchRepository,
            UserRepository userRepository) {
        this.batchRepository = batchRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<YogaBatchResponse> getAllBatches() {
        return batchRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<YogaBatchResponse> getActiveBatches() {
        return batchRepository.findByActiveTrue()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public YogaBatchResponse getBatchById(UUID batchId) {
        return toResponse(findBatch(batchId));
    }

    public YogaBatchResponse createBatch(YogaBatchRequest request) {
        validateTimes(request);
        User instructor = findInstructor(request.instructorId());

        YogaBatch batch = new YogaBatch();
        batch.setName(request.name().trim());
        batch.setInstructor(instructor);
        batch.setStartTime(request.startTime());
        batch.setEndTime(request.endTime());
        batch.setCapacity(request.capacity());
        batch.setActive(true);

        return toResponse(batchRepository.save(batch));
    }

    public YogaBatchResponse updateBatch(
            UUID batchId,
            YogaBatchRequest request) {
        validateTimes(request);

        YogaBatch batch = findBatch(batchId);
        User instructor = findInstructor(request.instructorId());

        batch.setName(request.name().trim());
        batch.setInstructor(instructor);
        batch.setStartTime(request.startTime());
        batch.setEndTime(request.endTime());
        batch.setCapacity(request.capacity());

        return toResponse(batchRepository.save(batch));
    }

    public YogaBatchResponse deactivateBatch(UUID batchId) {
        YogaBatch batch = findBatch(batchId);
        batch.setActive(false);

        return toResponse(batchRepository.save(batch));
    }

    public YogaBatchResponse activateBatch(UUID batchId) {
        YogaBatch batch = findBatch(batchId);
        batch.setActive(true);

        return toResponse(batchRepository.save(batch));
    }

    private YogaBatch findBatch(UUID batchId) {
        return batchRepository.findById(batchId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Yoga batch not found"));
    }

    private User findInstructor(UUID instructorId) {
        if (instructorId == null) {
            return null;
        }

        User instructor = userRepository.findById(instructorId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Instructor not found"));

        if (instructor.getRole() != Role.STAFF
                || instructor.getStatus() != UserStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Instructor must be an active staff member");
        }

        return instructor;
    }

    private void validateTimes(YogaBatchRequest request) {
        if (!request.endTime().isAfter(request.startTime())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End time must be after start time");
        }
    }

    private YogaBatchResponse toResponse(YogaBatch batch) {
        User instructor = batch.getInstructor();

        return new YogaBatchResponse(
                batch.getId(),
                batch.getName(),
                instructor != null ? instructor.getId() : null,
                instructor != null ? instructor.getFullName() : null,
                batch.getStartTime(),
                batch.getEndTime(),
                batch.getCapacity(),
                batch.isActive());
    }
}
