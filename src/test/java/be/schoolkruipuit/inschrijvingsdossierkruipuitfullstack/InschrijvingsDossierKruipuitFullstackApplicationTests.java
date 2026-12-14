package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack;

import org.junit.jupiter.api.Test;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.domain.RegistrationStatus;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationRequest;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.entity.Registration;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.exception.RegistrationNotFoundException;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.exception.RegistrationValidationException;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.repository.RegistrationRepository;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.service.RegistrationService;
import org.springframework.mock.web.MockMultipartFile;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class InschrijvingsDossierKruipuitFullstackApplicationTests {

    @Test
    void addingStamboeknummerMarksRegistrationAsCompleted() {
        Registration registration = new Registration("{}", null, null, null);

        assertEquals(RegistrationStatus.TE_VERWERKEN, registration.getStatus());

        registration.completeWith("12345");

        assertEquals(RegistrationStatus.AFGEHANDELD, registration.getStatus());
        assertEquals("12345", registration.getStamboeknummer());
    }

    @Test
    void submissionRejectsMissingRequiredNames() {
        RegistrationService service = new RegistrationService(null, new ObjectMapper(), null);
        RegistrationRequest request = new RegistrationRequest(Map.of(), Map.of());

        RegistrationValidationException exception = assertThrows(
                RegistrationValidationException.class, () -> service.submit(request, null));

        assertEquals(Map.of(
                "naam_kind", "Vul de naam van de leerling in.",
                "naam_ouder", "Vul de naam van de ouder of voogd in."),
                exception.getFieldErrors());
    }

    @Test
    void updatingPreservesStatusAndAttachmentAndPersistsForm() throws Exception {
        RegistrationRepository repository = mock(RegistrationRepository.class);
        Registration registration = new Registration("{}", "oud.pdf", "application/pdf", new byte[]{1, 2});
        registration.completeWith("123");
        when(repository.findById(1L)).thenReturn(Optional.of(registration));
        when(repository.save(any(Registration.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RegistrationService service = new RegistrationService(repository, new ObjectMapper(), null);
        RegistrationRequest request = new RegistrationRequest(
                Map.of("naam_kind", "Nieuwe naam", "naam_ouder", "Ouder", "stamboeknummer", "ongewenst"),
                Map.of("sig_tab1", "data:image/png;base64,abc"));

        var result = service.update(1L, request, null, false, null);

        assertEquals("Nieuwe naam", result.fields().get("naam_kind"));
        assertEquals(false, result.fields().containsKey("stamboeknummer"));
        assertEquals(request.signatures(), result.signatures());
        assertEquals(RegistrationStatus.AFGEHANDELD, result.status());
        assertEquals("123", result.stamboeknummer());
        assertEquals("oud.pdf", result.attachmentName());
        assertArrayEquals(new byte[]{1, 2}, registration.getAttachmentData());
    }

    @Test
    void updatingCanReplaceOrRemoveAttachment() throws Exception {
        RegistrationRepository repository = mock(RegistrationRepository.class);
        Registration registration = new Registration("{}", "oud.pdf", "application/pdf", new byte[]{1});
        when(repository.findById(1L)).thenReturn(Optional.of(registration));
        when(repository.save(any(Registration.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RegistrationService service = new RegistrationService(repository, new ObjectMapper(), null);
        RegistrationRequest request = new RegistrationRequest(Map.of("naam_kind", "Kind", "naam_ouder", "Ouder"), Map.of());
        MockMultipartFile file = new MockMultipartFile("attachment", "nieuw.png", "image/png", new byte[]{3});

        service.update(1L, request, file, false, null);
        assertEquals("nieuw.png", registration.getAttachmentName());
        assertArrayEquals(new byte[]{3}, registration.getAttachmentData());

        service.update(1L, request, null, true, null);
        assertNull(registration.getAttachmentName());
        assertNull(registration.getAttachmentData());
    }

    @Test
    void invalidUpdateDoesNotChangeRegistration() {
        RegistrationRepository repository = mock(RegistrationRepository.class);
        Registration registration = new Registration("{}", "oud.pdf", "application/pdf", new byte[]{1});
        when(repository.findById(1L)).thenReturn(Optional.of(registration));
        RegistrationService service = new RegistrationService(repository, new ObjectMapper(), null);

        assertThrows(RegistrationValidationException.class,
                () -> service.update(1L, new RegistrationRequest(Map.of(), Map.of()), null, true, null));
        assertEquals("{}", registration.getFormData());
        assertEquals("oud.pdf", registration.getAttachmentName());
        verify(repository, never()).save(any());
    }

    @Test
    void updateCanSaveFormAndCompleteTogether() throws Exception {
        RegistrationRepository repository = mock(RegistrationRepository.class);
        Registration registration = new Registration("{}", null, null, null);
        when(repository.findById(1L)).thenReturn(Optional.of(registration));
        when(repository.save(any(Registration.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RegistrationService service = new RegistrationService(repository, new ObjectMapper(), null);
        RegistrationRequest request = new RegistrationRequest(Map.of("naam_kind", "Nieuw", "naam_ouder", "Ouder"), Map.of());

        var result = service.update(1L, request, null, false, " 12345 ");
        assertEquals("Nieuw", result.fields().get("naam_kind"));
        assertEquals("12345", result.stamboeknummer());
        assertEquals(RegistrationStatus.AFGEHANDELD, result.status());
    }

    @Test
    void invalidStamboeknummerDoesNotChangeFormOrAttachment() {
        RegistrationRepository repository = mock(RegistrationRepository.class);
        Registration registration = new Registration("{}", "oud.pdf", "application/pdf", new byte[]{1});
        when(repository.findById(1L)).thenReturn(Optional.of(registration));
        RegistrationService service = new RegistrationService(repository, new ObjectMapper(), null);
        RegistrationRequest request = new RegistrationRequest(Map.of("naam_kind", "Kind", "naam_ouder", "Ouder"), Map.of());

        assertThrows(RegistrationValidationException.class, () -> service.update(1L, request, null, true, "  "));
        assertEquals("{}", registration.getFormData());
        assertEquals("oud.pdf", registration.getAttachmentName());
        assertEquals(RegistrationStatus.TE_VERWERKEN, registration.getStatus());
        verify(repository, never()).save(any());
    }

    @Test
    void deletionRequiresExistingRegistration() {
        RegistrationRepository repository = mock(RegistrationRepository.class);
        Registration registration = new Registration("{}", null, null, null);
        when(repository.findById(1L)).thenReturn(Optional.of(registration));
        when(repository.findById(2L)).thenReturn(Optional.empty());
        RegistrationService service = new RegistrationService(repository, new ObjectMapper(), null);

        service.delete(1L);
        verify(repository).delete(registration);
        assertThrows(RegistrationNotFoundException.class, () -> service.delete(2L));
    }
}
