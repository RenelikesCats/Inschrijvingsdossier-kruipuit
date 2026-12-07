// ──────────────────────────────────────
// AUTO-FILL MAP
// source id → list of target ids
// ──────────────────────────────────────
const syncMap = {
    // Naam kind
    naam_kind: ['f2_naam_kind', 'med_naam', 'opv_naam', 'fac_naam_kind', 'beeld_naam_kind'],
    // Geboortedatum
    geboortedatum: ['f2_geboortedatum', 'opv_geboortedatum'],
    // Geboorteplaats
    geboorteplaats: ['f2_geboorteplaats'],
    // Vorige school
    vorige_school: ['f2_vorige_school'],
    // Naam ouder
    naam_ouder: ['f2_naam_ouder', 'med_ouder_naam', 'fac_naam_ouder', 'beeld_naam_ouder'],
    // Klas
    klas: ['med_klas', 'opv_klas', 'fac_klas'],
    // Adres
    adres: ['opv_adres'],
    // Huisdokter
    huisdokter: ['opv_huisarts', 'med_arts_naam'],
    // Email
    email_ouders: ['fac_email'],
    // Telefoon ouder1 + ouder2 → opvang tel (combined)
    tel_ouder1: [],
    tel_ouder2: [],
    // Aanmeldingsdatum sync with ingang_datum for instapdatum hint
    ingang_datum: ['instapdatum'],
};

function flashField(el) {
    el.classList.add('autofilled');
    setTimeout(() => el.classList.remove('autofilled'), 2000);
}

function syncField(sourceId, value) {
    const targets = syncMap[sourceId] || [];
    targets.forEach(tid => {
        const el = document.getElementById(tid);
        if (el && el.value !== value) {
            el.value = value;
            flashField(el);
        }
    });
}

function syncPhones() {
    const ouder1 = document.getElementById('tel_ouder1').value.trim();
    const ouder2 = document.getElementById('tel_ouder2').value.trim();
    const combined = [ouder1, ouder2].filter(Boolean).join(' / ');
    const el = document.getElementById('opv_tel');
    if (el && el.value !== combined) {
        el.value = combined;
        flashField(el);
    }
}

Object.keys(syncMap).forEach(sid => {
    const el = document.getElementById(sid);
    if (!el) return;
    el.addEventListener('input', () => {
        syncField(sid, el.value);
        if (sid === 'tel_ouder1' || sid === 'tel_ouder2') syncPhones();
    });
});
