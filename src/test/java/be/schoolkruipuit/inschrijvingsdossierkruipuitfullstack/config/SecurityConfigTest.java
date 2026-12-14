package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.config;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SecurityConfigTest {
    @Test
    void repeatedRequestsCanAuthenticateAfterCredentialsAreErased() {
        SecurityConfig config = new SecurityConfig();
        var encoder = config.passwordEncoder();
        var users = config.userDetailsService(encoder, "secretariaat", "test-wachtwoord");
        var provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(encoder);
        var manager = new ProviderManager(provider);

        assertTrue(manager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated("secretariaat", "test-wachtwoord"))
                .isAuthenticated());
        assertTrue(manager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated("secretariaat", "test-wachtwoord"))
                .isAuthenticated());
        assertThrows(BadCredentialsException.class, () -> manager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated("secretariaat", "verkeerd")));
        assertTrue(manager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated("secretariaat", "test-wachtwoord"))
                .isAuthenticated());
    }
}
