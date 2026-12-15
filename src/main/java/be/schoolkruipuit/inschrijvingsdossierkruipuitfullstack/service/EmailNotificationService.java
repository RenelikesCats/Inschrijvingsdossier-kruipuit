package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.service;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.entity.Registration;
import org.springframework.beans.factory.annotation.Value;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Service
public class EmailNotificationService {
    private static final String[][] PARENT_ATTACHMENTS = {
            {"mail/infofolder-gimme-studio.docx", "Infofolder Gimme Studio.docx"},
            {"mail/eetjemee-ouders.pdf", "Eetjemee - ouders.pdf"},
            {"mail/welkomstflyer.docx", "flyer instappers 2025-2026.docx"}
    };

    private final JavaMailSender mailSender;
    private final String secretariaatEmail;
    private final String fromAddress;

    public EmailNotificationService(JavaMailSender mailSender,
                                    @Value("${SECRETARIAAT_EMAIL:}") String secretariaatEmail,
                                    @Value("${MAIL_FROM:}") String fromAddress) {
        this.mailSender = mailSender;
        this.secretariaatEmail = secretariaatEmail;
        this.fromAddress = fromAddress;
    }

    public void notifyNewRegistration(Registration registration, String childName) {
        if (secretariaatEmail.isBlank()) {
            throw new IllegalStateException("SECRETARIAAT_EMAIL is niet geconfigureerd.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        if (!fromAddress.isBlank()) {
            message.setFrom(fromAddress);
        }
        message.setTo(secretariaatEmail);
        message.setSubject("Nieuwe inschrijving werd ingediend.");
        message.setText("Er is een nieuwe inschrijving ingediend voor " + childName
                + ". Meld u aan in het secretariaat om het dossier te verwerken.");
        mailSender.send(message);
    }

    public void sendParentConfirmation(String recipient) {
        try {
            String body = new ClassPathResource("mail/bevestiging.txt")
                    .getContentAsString(StandardCharsets.UTF_8);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            if (!fromAddress.isBlank()) {
                helper.setFrom(fromAddress);
            }
            helper.setTo(recipient);
            helper.setSubject("Welkom bij GO! Basisschool De Kruipuit");
            String html = new ClassPathResource("mail/bevestiging.html")
                    .getContentAsString(StandardCharsets.UTF_8);
            helper.setText(body, html);
            for (String[] attachment : PARENT_ATTACHMENTS) {
                helper.addAttachment(attachment[1], new ClassPathResource(attachment[0]));
            }
            mailSender.send(message);
        } catch (MessagingException | IOException exception) {
            throw new MailPreparationException("De bevestigingsmail kon niet worden samengesteld.", exception);
        }
    }
}
