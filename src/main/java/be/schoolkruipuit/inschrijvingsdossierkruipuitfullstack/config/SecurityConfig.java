package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.ignoringRequestMatchers("/api/inschrijvingen"))
                .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.GET, "/api/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/inschrijvingen").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("SECRETARIAAT")
                        .anyRequest().permitAll())
                .httpBasic(Customizer.withDefaults())
                .build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(
            PasswordEncoder passwordEncoder,
            @Value("${SECRETARIAAT_USERNAME:}") String username,
            @Value("${SECRETARIAAT_PASSWORD:}") String password) {
        if (username.isBlank() && password.isBlank()) {
            return ignored -> {
                throw new UsernameNotFoundException("Secretariaataccount is niet geconfigureerd.");
            };
        }
        if (username.isBlank() || password.isBlank()) {
            throw new IllegalStateException("Configureer zowel SECRETARIAAT_USERNAME als SECRETARIAAT_PASSWORD.");
        }
        String encodedPassword = passwordEncoder.encode(password);
        return requestedUsername -> {
            if (!username.equals(requestedUsername)) {
                throw new UsernameNotFoundException("Onbekende gebruiker.");
            }
            return User.withUsername(username)
                    .password(encodedPassword)
                    .roles("SECRETARIAAT")
                    .build();
        };
    }
}
