package be.schoolkruipuit.inschrijvingsdossierkruipuit.exception;

public class RegistrationNotFoundException extends RuntimeException {
    public RegistrationNotFoundException(Long id) {
        super("Inschrijving " + id + " werd niet gevonden.");
    }
}
