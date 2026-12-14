CREATE DATABASE IF NOT EXISTS inschrijvingsdossier
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE inschrijvingsdossier;

CREATE TABLE IF NOT EXISTS inschrijvingen (
    id BIGINT NOT NULL AUTO_INCREMENT,
    ingediend_op TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    status VARCHAR(20) NOT NULL DEFAULT 'TE_VERWERKEN',
    stamboeknummer VARCHAR(100) NULL,
    formulier_data JSON NOT NULL,
    bijlage_naam VARCHAR(255) NULL,
    bijlage_type VARCHAR(100) NULL,
    bijlage_data MEDIUMBLOB NULL,
    PRIMARY KEY (id),
    INDEX idx_inschrijvingen_status_ingediend (status, ingediend_op)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
