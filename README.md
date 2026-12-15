# Aan de slag

## Over dit project

Dit project werd gemaakt voor basisschool De Kruipuit.
Het betreft de digitalisering van het inschrijvingsproces, met als doel de administratieve afhandeling te vereenvoudigen en te versnellen.

### Techstack

- **Backend:** Java 21 | Spring Boot
- **Frontend:** HTML, CSS (ook deels TailWindCSS) en JavaScript
- **Database:** MySQL, met Spring Data JDBC/JPA
- **Beveiliging en validatie:** Spring Security en Jakarta Bean Validation
- **E-mail:** Spring Mail via SMTP
- **Buildtool:** Maven

## Inschrijvingsdossier lokaal uitvoeren

1. Maak het schema aan met `database/inschrijvingsdossier.sql` in MySQL.
2. Stel de configuratie in met de omgevingsvariabelen hieronder. De database gebruikt standaard `localhost:3306/inschrijvingsdossier`.
3. Start de applicatie met `.\mvnw.cmd spring-boot:run`.
4. Ouders dienen in via `/`; het secretariaat opent `/admin.html`.

## Omgevingsvariabelen

> [!IMPORTANT]
> Configureer de volgende omgevingsvariabelen voordat u de applicatie start:
>
> | Variabele | Waarvoor nodig | Opmerking                                 |
> |---|---|-------------------------------------------|
> | `DB_URL` | Verbinding met de MySQL-database | URL pad naar je database                  |
> | `DB_USERNAME` | Gebruikersnaam voor MySQL |                |
> | `DB_PASSWORD` | Wachtwoord voor MySQL |           |
> | `SECRETARIAAT_USERNAME` | Aanmelden op de secretariaatspagina | Samen met het wachtwoord instellen        |
> | `SECRETARIAAT_PASSWORD` | Aanmelden op de secretariaatspagina | Samen met de gebruikersnaam instellen     |
> | `SECRETARIAAT_EMAIL` | Ontvanger van meldingen over nieuwe inschrijvingen |                                           |
> | `SMTP_HOST` | Adres van de SMTP-server | Bijv. `smtp.gmail.com`                    |
> | `SMTP_PORT` | Poort van de SMTP-server | Bijv. Voor Gmail: `587`                   |
> | `SMTP_USERNAME` | Gebruikersnaam voor SMTP | Bijv. Voor Gmail: uw volledige e-mailadres |
> | `SMTP_PASSWORD` | Wachtwoord voor SMTP | Bijv. Voor Gmail een Google-app-wachtwoord |
> | `MAIL_FROM` | Afzenderadres van e-mails | Optioneel                                 |
>
> SMTP-authenticatie en STARTTLS zijn ingeschakeld en STARTTLS is vereist. Voor een Google-app-wachtwoord moet tweestapsverificatie ingeschakeld zijn; bij een Google Workspace-account kan de beheerder die mogelijkheid beperken.

Zonder werkende mailserver wordt de inschrijving wel opgeslagen, maar ziet de ouder een melding dat de secretariaatsmail niet verzonden is.

Het secretariaat beheert aanmeldgegevens via omgevingsvariabelen; ze worden niet in de database opgeslagen. Het invullen van een stamboeknummer verandert de status naar `AFGEHANDELD`.

Open een dossier in het secretariaat en gebruik **Wijzigingen opslaan** om formulieraanpassingen te bewaren. **Opslaan en afhandelen** bewaart ook alle formulierwijzigingen samen met het stamboeknummer. Als een ingevuld stamboeknummer gewijzigd wordt, wordt het bij **Wijzigingen opslaan** eveneens bewaard.

### Naslagdocumentatie

Raadpleeg voor meer informatie de volgende documentatie:

* [Officiële Apache Maven-documentatie](https://maven.apache.org/guides/index.html)
* [Naslaggids voor de Spring Boot Maven-plug-in](https://docs.spring.io/spring-boot/4.2.0/maven-plugin)
* [Een OCI-image maken](https://docs.spring.io/spring-boot/4.2.0/maven-plugin/build-image.html)
* [Spring Data JDBC](https://docs.spring.io/spring-boot/4.2.0/reference/data/sql.html#data.sql.jdbc)
* [Spring Data JPA](https://docs.spring.io/spring-boot/4.2.0/reference/data/sql.html#data.sql.jpa-and-spring-data)
* [Spring Boot DevTools](https://docs.spring.io/spring-boot/4.2.0/reference/using/devtools.html)
* [JDBC API](https://docs.spring.io/spring-boot/4.2.0/reference/data/sql.html)
* [Spring Web](https://docs.spring.io/spring-boot/4.2.0/reference/web/servlet.html)

### Handleidingen

In de volgende handleidingen worden enkele functies stap voor stap toegelicht:

* [Spring Data JDBC gebruiken](https://github.com/spring-projects/spring-data-examples/tree/main/jdbc/basics)
* [Gegevens benaderen met JPA](https://spring.io/guides/gs/accessing-data-jpa/)
* [Relationele gegevens benaderen met JDBC en Spring](https://spring.io/guides/gs/relational-data-access/)
* [Transacties beheren](https://spring.io/guides/gs/managing-transactions/)
* [Gegevens benaderen met MySQL](https://spring.io/guides/gs/accessing-data-mysql/)
* [Een RESTful-webservice bouwen](https://spring.io/guides/gs/rest-service/)
* [Webinhoud aanbieden met Spring MVC](https://spring.io/guides/gs/serving-web-content/)
* [REST-services bouwen met Spring](https://spring.io/guides/tutorials/rest/)
