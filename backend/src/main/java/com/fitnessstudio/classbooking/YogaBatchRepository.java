package com.fitnessstudio.classbooking;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface YogaBatchRepository extends JpaRepository<YogaBatch, UUID> {

    List<YogaBatch> findByActiveTrue();

    List<YogaBatch> findByInstructorId(UUID instructorId);
}