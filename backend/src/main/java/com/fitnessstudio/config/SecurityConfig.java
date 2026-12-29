package com.fitnessstudio.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            DaoAuthenticationProvider authenticationProvider)
            throws Exception {

        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .authenticationProvider(authenticationProvider)
                .authorizeHttpRequests(auth -> auth

                        // General error endpoint
                        .requestMatchers("/error").permitAll()

                        // Public account activation
                        .requestMatchers(HttpMethod.POST, "/api/auth/activate")
                        .permitAll()

                        // Authenticated user profile
                        .requestMatchers(HttpMethod.GET, "/api/auth/me")
                        .hasAnyRole("OWNER", "STAFF", "CLIENT")

                        // Public website enquiry submission
                        .requestMatchers(HttpMethod.POST, "/api/leads/public")
                        .permitAll()

                        // Lead assignment: OWNER only
                        .requestMatchers(HttpMethod.PATCH, "/api/leads/*/assign")
                        .hasRole("OWNER")

                        // Lead management: OWNER and STAFF only
                        .requestMatchers("/api/leads/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Staff management: OWNER only
                        .requestMatchers("/api/staff", "/api/staff/**")
                        .hasRole("OWNER")

                        // Dashboard: OWNER and STAFF
                        .requestMatchers("/api/dashboard/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Reports: OWNER and STAFF
                        .requestMatchers("/api/reports", "/api/reports/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Notifications: OWNER and STAFF
                        .requestMatchers(
                                "/api/notifications",
                                "/api/notifications/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Client deletion: OWNER only
                        .requestMatchers(HttpMethod.DELETE, "/api/clients/**")
                        .hasRole("OWNER")

                        // Client management: OWNER and STAFF
                        .requestMatchers("/api/clients", "/api/clients/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Membership plan viewing: all roles
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/memberships/plans",
                                "/api/memberships/plans/**")
                        .hasAnyRole("OWNER", "STAFF", "CLIENT")

                        // Membership plan creation: OWNER only
                        .requestMatchers(HttpMethod.POST, "/api/memberships/plans")
                        .hasRole("OWNER")

                        // Membership plan updates: OWNER only
                        .requestMatchers(HttpMethod.PUT, "/api/memberships/plans/**")
                        .hasRole("OWNER")

                        // Membership assignment and records: OWNER and STAFF
                        .requestMatchers("/api/memberships/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Partial payment authorization: OWNER only
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/membership/*/authorize-partial-payment")
                        .hasRole("OWNER")

                        // Payment refunds: OWNER only
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/payments/*/refund")
                        .hasRole("OWNER")

                        // Payment records: OWNER and STAFF
                        .requestMatchers("/api/payments/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Attendance management: OWNER and STAFF
                        .requestMatchers("/api/attendance/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Yoga batch management: OWNER and STAFF
                        .requestMatchers("/api/yoga/batches", "/api/yoga/batches/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Yoga session management: OWNER and STAFF
                        .requestMatchers("/api/yoga/sessions", "/api/yoga/sessions/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Yoga booking management: OWNER and STAFF
                        .requestMatchers("/api/yoga/bookings", "/api/yoga/bookings/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Personal Training management: OWNER and STAFF
                        .requestMatchers(
                                "/api/personal-training",
                                "/api/personal-training/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Deny all other endpoints
                        .anyRequest().denyAll())

                .httpBasic(basic -> {
                })
                .formLogin(form -> form.disable());

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of(
                        "http://localhost:5173",
                        "http://localhost:5174"
                ));

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type", "Accept"));

        configuration.setAllowCredentials(false);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            DatabaseUserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }
}