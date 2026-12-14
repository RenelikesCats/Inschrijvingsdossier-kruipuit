package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.exception;

import java.util.Map;

public class RegistrationValidationException extends RuntimeException {
    private final Map<String, String> fieldErrors;

    public RegistrationValidationException(Map<String, String> fieldErrors) {
        super("Controleer de gemarkeerde velden.");
        this.fieldErrors = Map.copyOf(fieldErrors);
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
