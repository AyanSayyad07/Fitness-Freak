
package com.fitnessstudio.classbooking.controller;

import com.fitnessstudio.classbooking.dto.YogaBatchRequest;
import com.fitnessstudio.classbooking.dto.YogaBatchResponse;
import com.fitnessstudio.classbooking.service.YogaBatchService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/yoga/batches")
public class YogaBatchController {

    private final YogaBatchService yogaBatchService;

    public YogaBatchController(YogaBatchService yogaBatchService) {
        this.yogaBatchService = yogaBatchService;
    }

    @GetMapping
    public List<YogaBatchResponse> getAllBatches() {
        return yogaBatchService.getAllBatches();
    }

    @GetMapping("/active")
    public List<YogaBatchResponse> getActiveBatches() {
        return yogaBatchService.getActiveBatches();
    }

    @GetMapping("/{batchId}")
    public YogaBatchResponse getBatchById(@PathVariable UUID batchId) {
        return yogaBatchService.getBatchById(batchId);
    }

    @PostMapping
    public YogaBatchResponse createBatch(
            @Valid @RequestBody YogaBatchRequest request
    ) {
        return yogaBatchService.createBatch(request);
    }

    @PutMapping("/{batchId}")
    public YogaBatchResponse updateBatch(
            @PathVariable UUID batchId,
            @Valid @RequestBody YogaBatchRequest request
    ) {
        return yogaBatchService.updateBatch(batchId, request);
    }

    @PatchMapping("/{batchId}/deactivate")
    public YogaBatchResponse deactivateBatch(@PathVariable UUID batchId) {
        return yogaBatchService.deactivateBatch(batchId);
    }

    @PatchMapping("/{batchId}/activate")
    public YogaBatchResponse activateBatch(@PathVariable UUID batchId) {
        return yogaBatchService.activateBatch(batchId);
    }
}
