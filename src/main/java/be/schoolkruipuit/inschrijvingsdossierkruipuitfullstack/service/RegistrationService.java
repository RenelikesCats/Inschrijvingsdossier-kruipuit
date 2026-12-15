package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.service;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationDetails;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationRequest;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.dto.RegistrationResponse;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.entity.Registration;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.exception.RegistrationNotFoundException;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.exception.RegistrationValidationException;
import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.repository.RegistrationRepository;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class RegistrationService {
    private static final Logger logger = LoggerFactory.getLogger(RegistrationService.class);
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Set<String> ALLOWED_ATTACHMENT_TYPES = Set.of("application/pdf", "image/jpeg", "image/png");

    private final RegistrationRepository repository;
    private final ObjectMapper objectMapper;
    private final EmailNotificationService emailNotificationService;

    public RegistrationService(RegistrationRepository repository, ObjectMapper objectMapper, EmailNotificationService emailNotificationService) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.emailNotificationService = emailNotificationService;
    }

    @Transactional
    public RegistrationResponse submit(RegistrationRequest request, MultipartFile attachment) throws IOException {
        Map<String, String> errors = validate(request);
        validateAttachment(attachment, errors);
        if (!errors.isEmpty()) {
            throw new RegistrationValidationException(errors);
        }

        boolean hasAttachment = attachment != null && !attachment.isEmpty();
        Registration registration = repository.save(new Registration(serializeForm(request), hasAttachment ? attachmentName(attachment) : null, hasAttachment ? attachment.getContentType() : null, hasAttachment ? attachment.getBytes() : null));

        boolean notificationSent = false;
        String responseMessage = "Uw inschrijving werd ontvangen en staat te verwerken.";
        String childName = fieldValue(request.fields(), "naam_kind");
        try {
            emailNotificationService.notifyNewRegistration(registration, childName);
            notificationSent = true;
        } catch (MailException | IllegalStateException exception) {
            logger.error("Inschrijving {} is opgeslagen, maar de e-mailmelding kon niet worden verzonden.", registration.getId(), exception);
            responseMessage += " De melding aan het secretariaat kon niet worden verzonden; neem telefonisch contact op.";
        }

        sendParentConfirmation(registration, request.fields());

        return new RegistrationResponse(registration.getId(), registration.getSubmittedAt(), registration.getStatus(), notificationSent, responseMessage);
    }

    private void sendParentConfirmation(Registration registration, Map<String, Object> fields) {
        String email = fieldValue(fields, "fac_email");
        if (email.isBlank()) {
            return;
        }
        try {
            emailNotificationService.sendParentConfirmation(email);
        } catch (MailException | IllegalStateException exception) {
            logger.error("Inschrijving {} is opgeslagen, maar de bevestigingsmail naar de ouders kon niet worden verzonden.", registration.getId(), exception);
        }
    }

    @Transactional(readOnly = true)
    public List<RegistrationDetails> findAll() {
        return repository.findAllByOrderBySubmittedAtDesc().stream().map(this::toDetails).toList();
    }

    @Transactional
    public RegistrationDetails update(Long id, RegistrationRequest request, MultipartFile attachment, boolean removeAttachment, String stamboeknummer) throws IOException {
        Registration registration = findById(id);
        Map<String, String> errors = validate(request);
        validateAttachment(attachment, errors);
        if (stamboeknummer != null) {
            if (stamboeknummer.isBlank()) {
                errors.put("stamboeknummer", "Vul een stamboeknummer in.");
            } else if (stamboeknummer.length() > 100) {
                errors.put("stamboeknummer", "Het stamboeknummer mag maximaal 100 tekens bevatten.");
            }
        }
        if (!errors.isEmpty()) {
            throw new RegistrationValidationException(errors);
        }
        String formData = serializeForm(request);
        boolean hasAttachment = attachment != null && !attachment.isEmpty();
        byte[] attachmentData = hasAttachment ? attachment.getBytes() : null;
        registration.updateFormData(formData);
        if (hasAttachment) {
            registration.updateAttachment(attachmentName(attachment), attachment.getContentType(), attachmentData);
        } else if (removeAttachment) {
            registration.updateAttachment(null, null, null);
        }
        if (stamboeknummer != null) {
            registration.completeWith(stamboeknummer.trim());
        }
        return toDetails(repository.save(registration));
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private String serializeForm(RegistrationRequest request) {
        Map<String, Object> persistedForm = new LinkedHashMap<>();
        Map<String, Object> publicFields = new LinkedHashMap<>(request.fields());
        publicFields.remove("stamboeknummer");
        persistedForm.put("fields", publicFields);
        persistedForm.put("signatures", request.signatures() == null ? Map.of() : request.signatures());
        try {
            return objectMapper.writeValueAsString(persistedForm);
        } catch (JacksonException exception) {
            throw new IllegalStateException("De formuliergegevens konden niet worden opgeslagen.", exception);
        }
    }

    @Transactional
    public RegistrationDetails complete(Long id, String stamboeknummer) {
        Registration registration = repository.findById(id).orElseThrow(() -> new RegistrationNotFoundException(id));
        registration.completeWith(stamboeknummer.trim());
        return toDetails(repository.save(registration));
    }

    @Transactional(readOnly = true)
    public Registration findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new RegistrationNotFoundException(id));
    }

    private Map<String, String> validate(RegistrationRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (request == null || request.fields() == null) {
            errors.put("fields", "Vul de verplichte gegevens in.");
            return errors;
        }
        Object childName = request.fields().get("naam_kind");
        Object parentName = request.fields().get("naam_ouder");
        if (!(childName instanceof String childText) || childText.isBlank()) {
            errors.put("naam_kind", "Vul de naam van de leerling in.");
        }
        if (!(parentName instanceof String parentText) || parentText.isBlank()) {
            errors.put("naam_ouder", "Vul de naam van de ouder of voogd in.");
        }
        for (String emailField : List.of("email_ouder1", "email_ouder2", "fac_email")) {
            String email = fieldValue(request.fields(), emailField);
            if (!email.isBlank() && !EMAIL_PATTERN.matcher(email).matches()) {
                errors.put(emailField, "Vul een geldig e-mailadres in.");
            }
        }
        for (String nationalNumberField : List.of("rijksregister_kind", "rijksregister_ouder1", "rijksregister_ouder2")) {
            String nationalNumber = fieldValue(request.fields(), nationalNumberField);
            if (!nationalNumber.isBlank() && !isValidNationalNumber(nationalNumber)) {
                errors.put(nationalNumberField, "Vul een geldig rijksregisternummer in.");
            }
        }
        if (request.fields().size() > 250) {
            errors.put("fields", "Het formulier bevat te veel velden.");
        }
        if (request.signatures() != null && request.signatures().size() > 10) {
            errors.put("signatures", "Het formulier bevat te veel handtekeningen.");
        }
        return errors;
    }

    private void validateAttachment(MultipartFile attachment, Map<String, String> errors) {
        if (attachment == null || attachment.isEmpty()) {
            return;
        }

        if (attachment.getSize() > 10L * 1024 * 1024) {
            errors.put("kopie_geb_bijlage", "De bijlage mag maximaal 10 MB groot zijn.");
        }
        if (!ALLOWED_ATTACHMENT_TYPES.contains(attachment.getContentType())) {
            errors.put("kopie_geb_bijlage", "Voeg een pdf-, jpg- of png-bestand toe.");
        }
    }

    private String attachmentName(MultipartFile attachment) {
        String originalName = attachment.getOriginalFilename();
        if (originalName == null || originalName.isBlank()) {
            return "bijlage";
        }
        String fileName = originalName.replace('\\', '/');
        return fileName.substring(fileName.lastIndexOf('/') + 1);
    }

    private boolean isValidNationalNumber(String value) {
        String digits = value.replaceAll("\\D", "");
        if (digits.length() != 11) {
            return false;
        }
        long base = Long.parseLong(digits.substring(0, 9));
        int check = Integer.parseInt(digits.substring(9));
        return check == 97 - base % 97 || check == 97 - (Long.parseLong("2" + digits.substring(0, 9)) % 97);
    }

    private String fieldValue(Map<String, Object> fields, String name) {
        Object value = fields.get(name);
        return value instanceof String text ? text.trim() : "";
    }

    private RegistrationDetails toDetails(Registration registration) {
        try {
            Map<String, Object> formData = objectMapper.readValue(registration.getFormData(), new TypeReference<>() {
            });
            Map<String, Object> fields = objectMapper.convertValue(formData.getOrDefault("fields", Map.of()), new TypeReference<>() {
            });
            Map<String, String> signatures = objectMapper.convertValue(formData.getOrDefault("signatures", Map.of()), new TypeReference<>() {
            });
            return new RegistrationDetails(registration.getId(), registration.getSubmittedAt(), registration.getStatus(), registration.getStamboeknummer(), fields, signatures, registration.getAttachmentData() != null, registration.getAttachmentName());
        } catch (JacksonException exception) {
            throw new IllegalStateException("Een opgeslagen inschrijving kon niet worden gelezen.", exception);
        }
    }
}
