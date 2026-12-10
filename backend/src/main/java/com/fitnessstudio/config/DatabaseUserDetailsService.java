package com.fitnessstudio.config;

import com.fitnessstudio.client.ClientRepository;
import com.fitnessstudio.client.ClientStatus;
import com.fitnessstudio.user.User;
import com.fitnessstudio.user.UserRepository;
import com.fitnessstudio.user.UserStatus;
import com.fitnessstudio.user.Role;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class DatabaseUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final ClientRepository clientRepository;

    public DatabaseUserDetailsService(
            UserRepository userRepository,
            ClientRepository clientRepository) {

        this.userRepository = userRepository;
        this.clientRepository = clientRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        User user = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid email or password"
                        ));

        boolean active = user.getStatus() == UserStatus.ACTIVE;
        boolean locked = user.getStatus() == UserStatus.LOCKED;

        // Inactive clients must not be allowed to log in.
        if (user.getRole() == Role.CLIENT) {

            boolean activeClient = clientRepository.findByUserId(user.getId())
                    .map(client -> client.getStatus() == ClientStatus.ACTIVE)
                    .orElse(false);

            active = active && activeClient;
        }

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPasswordHash())
                .roles(user.getRole().name())
                .disabled(!active)
                .accountLocked(locked)
                .build();
    }
}