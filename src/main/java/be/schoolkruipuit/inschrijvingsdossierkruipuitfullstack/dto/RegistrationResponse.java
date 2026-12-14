package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.domain.RegistrationStatus;

import java.time.Instant;

public record RegistrationResponse(Long id, Instant submittedAt, RegistrationStatus status,
                                   boolean notificationSent, String message) {
}
