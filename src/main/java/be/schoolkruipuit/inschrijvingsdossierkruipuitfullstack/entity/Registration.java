package be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.entity;

import be.schoolkruipuit.inschrijvingsdossierkruipuitfullstack.domain.RegistrationStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "inschrijvingen")
public class Registration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ingediend_op", nullable = false, updatable = false)
    private Instant submittedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RegistrationStatus status = RegistrationStatus.TE_VERWERKEN;

    @Column(name = "stamboeknummer", length = 100)
    private String stamboeknummer;

    @Column(name = "formulier_data", nullable = false, columnDefinition = "JSON")
    private String formData;

    @Column(name = "bijlage_naam", length = 255)
    private String attachmentName;

    @Column(name = "bijlage_type", length = 100)
    private String attachmentContentType;

    @Column(name = "bijlage_data", columnDefinition = "MEDIUMBLOB")
    private byte[] attachmentData;

    protected Registration() {
    }

    public Registration(String formData, String attachmentName, String attachmentContentType, byte[] attachmentData) {
        this.formData = formData;
        this.attachmentName = attachmentName;
        this.attachmentContentType = attachmentContentType;
        this.attachmentData = attachmentData;
    }

    @PrePersist
    void setSubmittedAt() {
        if (submittedAt == null) {
            submittedAt = Instant.now();
        }
    }

    public void completeWith(String stamboeknummer) {
        this.stamboeknummer = stamboeknummer;
        this.status = RegistrationStatus.AFGEHANDELD;
    }

    public void updateFormData(String formData) {
        this.formData = formData;
    }

    public void updateAttachment(String name, String contentType, byte[] data) {
        this.attachmentName = name;
        this.attachmentContentType = contentType;
        this.attachmentData = data;
    }

    public Long getId() {
        return id;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public RegistrationStatus getStatus() {
        return status;
    }

    public String getStamboeknummer() {
        return stamboeknummer;
    }

    public String getFormData() {
        return formData;
    }

    public String getAttachmentName() {
        return attachmentName;
    }

    public String getAttachmentContentType() {
        return attachmentContentType;
    }

    public byte[] getAttachmentData() {
        return attachmentData;
    }
}
