package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.service;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.entity.Registration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationService {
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
}
