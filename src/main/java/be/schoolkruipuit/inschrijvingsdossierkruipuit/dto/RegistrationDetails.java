package be.schoolkruipuit.inschrijvingsdossierkruipuit.dto;

import be.schoolkruipuit.inschrijvingsdossierkruipuit.domain.RegistrationStatus;

import java.time.Instant;
import java.util.Map;

public record RegistrationDetails(Long id, Instant submittedAt, RegistrationStatus status,
                                  String stamboeknummer, Map<String, Object> fields,
                                  Map<String, String> signatures, boolean attachmentAvailable,
                                  String attachmentName) {
}
