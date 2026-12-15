package be.schoolkruipuit.inschrijvingsdossierkruipuit.dto;

import be.schoolkruipuit.inschrijvingsdossierkruipuit.domain.RegistrationStatus;

import java.time.Instant;

public record RegistrationResponse(Long id, Instant submittedAt, RegistrationStatus status,
                                   boolean notificationSent, String message) {
}
