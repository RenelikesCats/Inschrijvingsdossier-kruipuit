package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StamboeknummerRequest(
        @NotBlank(message = "Vul een stamboeknummer in.")
        @Size(max = 100, message = "Het stamboeknummer mag maximaal 100 tekens bevatten.")
        String stamboeknummer) {
}
