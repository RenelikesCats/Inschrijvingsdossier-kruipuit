package be.schoolkruipuit.inschrijvingsdossierkruipuit.dto;

import java.util.Map;

public record RegistrationRequest(Map<String, Object> fields, Map<String, String> signatures) {
}
