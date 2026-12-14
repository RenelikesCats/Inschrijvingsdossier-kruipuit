package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.controller;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationDetails;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationRequest;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.StamboeknummerRequest;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.entity.Registration;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.net.URLEncoder;
import java.util.List;

@RestController
@RequestMapping("/api/admin/inschrijvingen")
public class AdminController {
    private final RegistrationService registrationService;

    public AdminController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @GetMapping
    public List<RegistrationDetails> findAll() {
        return registrationService.findAll();
    }

    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public RegistrationDetails update(@PathVariable Long id,
                                      @RequestPart("submission") RegistrationRequest request,
                                      @RequestPart(value = "attachment", required = false) MultipartFile attachment,
                                      @RequestParam(defaultValue = "false") boolean removeAttachment,
                                      @RequestParam(required = false) String stamboeknummer) throws IOException {
        return registrationService.update(id, request, attachment, removeAttachment, stamboeknummer);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        registrationService.delete(id);
    }

    @PatchMapping("/{id}/stamboeknummer")
    public RegistrationDetails complete(@PathVariable Long id,
                                        @Valid @RequestBody StamboeknummerRequest request) {
        return registrationService.complete(id, request.stamboeknummer());
    }

    @GetMapping("/{id}/bijlage")
    public ResponseEntity<byte[]> downloadAttachment(@PathVariable Long id) {
        Registration registration = registrationService.findById(id);
        if (registration.getAttachmentData() == null) {
            return ResponseEntity.notFound().build();
        }
        String safeName = registration.getAttachmentName().replaceAll("[\\r\\n\"]", "_");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(registration.getAttachmentContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + safeName + "\"; filename*=UTF-8''"
                                + URLEncoder.encode(safeName, StandardCharsets.UTF_8).replace("+", "%20"))
                .body(registration.getAttachmentData());
    }
}
