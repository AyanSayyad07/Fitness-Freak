package com.fitnessstudio.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {



    Optional<User> findByEmail(String email);

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmail(String email);
	Optional<User> findByActivationTokenHash(String activationTokenHash);

    boolean existsByEmailIgnoreCase(String email);
}