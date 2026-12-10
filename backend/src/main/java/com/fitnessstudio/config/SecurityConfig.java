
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

                        .requestMatchers("/error").permitAll()

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/activate")
                        .permitAll()

                        .requestMatchers("/api/dashboard/**")
                        .hasAnyRole("OWNER", "STAFF")

                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/clients/**")
                        .hasRole("OWNER")

                        .requestMatchers(
                                "/api/clients",
                                "/api/clients/**")
                        .hasAnyRole("OWNER", "STAFF")

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/memberships/plans",
                                "/api/memberships/plans/**")
                        .hasAnyRole("OWNER", "STAFF", "CLIENT")

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/memberships/plans")
                        .hasRole("OWNER")

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/memberships/plans/**")
                        .hasRole("OWNER")

                        .requestMatchers("/api/memberships/**")
                        .hasAnyRole("OWNER", "STAFF")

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
                List.of("http://localhost:5173"));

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
