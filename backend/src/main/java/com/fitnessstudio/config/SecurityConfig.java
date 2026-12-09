
package com.fitnessstudio.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            DaoAuthenticationProvider authenticationProvider)
            throws Exception {

        http
                .csrf(csrf -> csrf.disable())
                .authenticationProvider(authenticationProvider)
                .authorizeHttpRequests(auth -> auth

                        .requestMatchers("/error").permitAll()

                        // Dashboard: OWNER and STAFF
                        .requestMatchers("/api/dashboard/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Client management
                        .requestMatchers(HttpMethod.DELETE, "/api/clients/**")
                        .hasRole("OWNER")

                        .requestMatchers("/api/clients", "/api/clients/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Membership plan viewing: all authenticated roles
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/memberships/plans",
                                "/api/memberships/plans/**")
                        .hasAnyRole("OWNER", "STAFF", "CLIENT")

                        // Membership plan creation and updates: OWNER only
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/memberships/plans")
                        .hasRole("OWNER")

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/memberships/plans/**")
                        .hasRole("OWNER")

                        // Membership assignment and records: OWNER and STAFF
                        .requestMatchers("/api/memberships/**")
                        .hasAnyRole("OWNER", "STAFF")

                        // Deny anything not explicitly permitted above
                        .anyRequest().denyAll())
                .httpBasic(basic -> {
                })
                .formLogin(form -> form.disable());

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            DatabaseUserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }
}
