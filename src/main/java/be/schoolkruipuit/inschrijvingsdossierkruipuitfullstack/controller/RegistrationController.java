package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.controller;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationRequest;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationResponse;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
public class RegistrationController {
    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping(path = "/api/inschrijvingen", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse submit(
            @Valid @RequestPart("submission") RegistrationRequest request,
            @RequestPart(value = "attachment", required = false) MultipartFile attachment) throws IOException {
        return registrationService.submit(request, attachment);
    }
}
