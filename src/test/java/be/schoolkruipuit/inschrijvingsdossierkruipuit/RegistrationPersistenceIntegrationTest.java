package be.schoolkruipuit.inschrijvingsdossierkruipuit;

import be.schoolkruipuit.inschrijvingsdossierkruipuit.dto.RegistrationRequest;
import be.schoolkruipuit.inschrijvingsdossierkruipuit.entity.Registration;
import be.schoolkruipuit.inschrijvingsdossierkruipuit.repository.RegistrationRepository;
import be.schoolkruipuit.inschrijvingsdossierkruipuit.service.RegistrationService;
import jakarta.persistence.EntityManager;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@EnabledIfEnvironmentVariable(named = "RUN_DB_INTEGRATION_TESTS", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"SECRETARIAAT_USERNAME=integration-test", "SECRETARIAAT_PASSWORD=integration-password"})
@Transactional
class RegistrationPersistenceIntegrationTest {
    @Autowired RegistrationRepository repository;
    @Autowired RegistrationService service;
    @Autowired EntityManager entityManager;
    @Autowired WebApplicationContext context;
    @Autowired @Qualifier("springSecurityFilterChain") Filter securityFilter;
    @Autowired ObjectMapper objectMapper;

    @Test
    void editedFieldsAreReadBackFromDatabase() throws Exception {
        Registration registration = repository.saveAndFlush(new Registration(
                "{\"fields\":{\"naam_kind\":\"Oud\",\"naam_ouder\":\"Ouder\",\"beeld_website\":true},"
                        + "\"signatures\":{\"sig_tab1\":\"handtekening\"}}",
                "bewijs.pdf", "application/pdf", new byte[]{1, 2}));
        Long id = registration.getId();
        registration.completeWith("12345");
        repository.flush();
        entityManager.clear();

        service.update(id, new RegistrationRequest(
                Map.of("naam_kind", "Nieuw", "naam_ouder", "Ouder", "beeld_website", false,
                        "allergisch", "Aangepaste tekst"),
                Map.of("sig_tab1", "handtekening")), null, false, "54321");
        repository.flush();
        entityManager.clear();

        var saved = service.findAll().stream().filter(item -> item.id().equals(id)).findFirst().orElseThrow();
        assertEquals("Nieuw", saved.fields().get("naam_kind"));
        assertEquals(false, saved.fields().get("beeld_website"));
        assertEquals("Aangepaste tekst", saved.fields().get("allergisch"));
        assertEquals("handtekening", saved.signatures().get("sig_tab1"));
        assertEquals("54321", saved.stamboeknummer());
        assertEquals("bewijs.pdf", saved.attachmentName());
    }

    @Test
    void multipartAdminSavePersistsAndCanBeReadAgain() throws Exception {
        Registration registration = repository.saveAndFlush(new Registration(
                "{\"fields\":{\"naam_kind\":\"Oud\",\"naam_ouder\":\"Ouder\"},\"signatures\":{}}",
                "bewijs.pdf", "application/pdf", new byte[]{1, 2}));
        Long id = registration.getId();
        entityManager.clear();

        var mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(securityFilter).build();
        var csrfResult = mvc.perform(get("/api/csrf")).andExpect(status().isOk()).andReturn();
        var csrf = objectMapper.readTree(csrfResult.getResponse().getContentAsString());
        var session = (MockHttpSession) csrfResult.getRequest().getSession(false);
        String basic = Base64.getEncoder().encodeToString("integration-test:integration-password".getBytes(StandardCharsets.UTF_8));
        var submission = new MockMultipartFile("submission", "submission.json", "application/json",
                "{\"fields\":{\"naam_kind\":\"Nieuw\",\"naam_ouder\":\"Ouder\",\"beeld_website\":false},\"signatures\":{}}"
                        .getBytes(StandardCharsets.UTF_8));

        mvc.perform(multipart(HttpMethod.PUT, "/api/admin/inschrijvingen/{id}", id)
                        .file(submission).param("removeAttachment", "true").param("stamboeknummer", "54321")
                        .session(session).header("Authorization", "Basic " + basic)
                        .header(csrf.get("headerName").asText(), csrf.get("token").asText()))
                .andExpect(status().isOk());
        repository.flush();
        entityManager.clear();

        var saved = service.findAll().stream().filter(item -> item.id().equals(id)).findFirst().orElseThrow();
        assertEquals("Nieuw", saved.fields().get("naam_kind"));
        assertEquals(false, saved.fields().get("beeld_website"));
        assertEquals("54321", saved.stamboeknummer());
        assertEquals(false, saved.attachmentAvailable());
        assertNull(saved.attachmentName());
    }
}
