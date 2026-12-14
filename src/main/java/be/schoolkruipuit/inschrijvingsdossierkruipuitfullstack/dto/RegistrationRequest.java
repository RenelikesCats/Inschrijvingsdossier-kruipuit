package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto;

import java.util.Map;

public record RegistrationRequest(Map<String, Object> fields, Map<String, String> signatures) {
}
