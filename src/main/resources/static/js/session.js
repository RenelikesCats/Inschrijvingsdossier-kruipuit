// ──────────────────────────────────────
// LOCAL SESSION STORAGE
// ──────────────────────────────────────
const storageKey = 'inschrijvingsdossier-session-v1';
const adminEditor = new URLSearchParams(window.location.search).get('admin-editor') === '1' && window.parent !== window;
const form = document.getElementById('main-form');
const saveStatus = document.getElementById('save-status');
let savedSignatures = {};
let resettingSession = false;
let adminDirty = false;

function showSaveStatus(message, isError = false) {
    saveStatus.textContent = message;
    saveStatus.classList.toggle('text-red-700', isError);
    saveStatus.classList.toggle('text-green-800', !isError);
}

function restoreForm() {
    if (adminEditor) return;
    try {
        const saved = localStorage.getItem(storageKey);
        if (!saved) return;

        const session = JSON.parse(saved);
        Object.entries(session.fields || {}).forEach(([id, value]) => {
            const field = document.getElementById(id);
            if (!field || field.type === 'file') return;
            if (field.type === 'checkbox' || field.type === 'radio') {
                field.checked = Boolean(value);
            } else {
                field.value = value;
            }
        });
        savedSignatures = session.signatures || {};
        showSaveStatus('Eerdere sessie hersteld. Wijzigingen worden automatisch bewaard.');
    } catch (error) {
        showSaveStatus('De eerder bewaarde sessie kon niet worden geladen.', true);
    }
}

function saveForm(markDirty = true) {
    if (resettingSession) return;

    try {
        const fields = {};
        form.querySelectorAll('input, textarea, select').forEach(field => {
            if (!field.id || field.type === 'file') return;
            fields[field.id] = field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value;
        });

        const signatures = {...savedSignatures};
        allSigIds.forEach(id => {
            const state = sigStates[id];
            const canvas = document.getElementById(id);
            if (state && !state.isEmpty && canvas.width > 0 && canvas.height > 0) {
                signatures[id] = canvas.toDataURL();
            }
        });

        savedSignatures = signatures;
        if (adminEditor) {
            if (markDirty) {
                adminDirty = true;
                showSaveStatus('Wijzigingen nog niet opgeslagen.');
            }
            return;
        }
        localStorage.setItem(storageKey, JSON.stringify({fields, signatures}));
        showSaveStatus('Opgeslagen op dit apparaat.');
    } catch (error) {
        showSaveStatus('Opslaan is mislukt. Controleer de beschikbare browseropslag.', true);
        if (adminEditor) throw error;
    }
}

restoreForm();
updateProgress();
if (adminEditor) {
    document.body.classList.add('admin-editor');
    document.getElementById('restart-session').hidden = true;
    document.getElementById('schooljaar').disabled = false;
    form.querySelector('button[type="submit"]').textContent = 'Wijzigingen opslaan';
    showSaveStatus('Dossier laden...');
    window.addEventListener('beforeprint', () => {
        saveForm(false);
        allSigIds.forEach(id => {
            const canvas = document.getElementById(id);
            let image = canvas.parentElement.querySelector('.print-signature');
            if (!image) {
                image = document.createElement('img');
                image.className = 'print-signature';
                image.alt = 'Handtekening';
                canvas.parentElement.append(image);
            }
            image.hidden = !savedSignatures[id];
            if (savedSignatures[id]) image.src = savedSignatures[id];
            canvas.classList.toggle('has-print-signature', Boolean(savedSignatures[id]));
        });
    });
}

function setAdminStamboeknummer(stamboeknummer) {
    const header = document.getElementById('hdr-stamboeknummer');
    header.textContent = stamboeknummer ? `Stamboeknummer: ${stamboeknummer}` : '';
    header.hidden = !stamboeknummer;
}

function loadAdminRegistration(registration) {
    resettingSession = true;
    form.reset();
    Object.entries(registration.fields).forEach(([id, value]) => {
        const field = document.getElementById(id);
        if (!field || field.type === 'file' || id === 'stamboeknummer') return;
        if (field.type === 'checkbox' || field.type === 'radio') field.checked = Boolean(value);
        else field.value = value == null ? '' : value;
    });
    savedSignatures = {...registration.signatures};
    setAdminStamboeknummer(registration.stamboeknummer);
    resettingSession = false;
    adminDirty = false;
    updateProgress();
    updateBijlageKnop();
    allSigIds.forEach(initSig);
    showSaveStatus('Dossier geladen. Sla wijzigingen op in de adminomgeving.');
}

function getAdminSubmission() {
    const invalid = form.querySelector(':invalid');
    if (invalid) {
        const pane = invalid.closest('.tab-pane');
        if (pane) window.switchTab(pane.id);
        invalid.reportValidity();
        return null;
    }
    saveForm(false);
    const fields = {};
    form.querySelectorAll('input, textarea, select').forEach(field => {
        if (!field.id || field.type === 'file' || field.id === 'stamboeknummer') return;
        fields[field.id] = field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value;
    });
    return { fields, signatures: {...savedSignatures}, attachment: bijlageInput.files[0] };
}

function adminSaved() {
    adminDirty = false;
    bijlageInput.value = '';
    updateBijlageKnop();
    showSaveStatus('Wijzigingen opgeslagen.');
}

function hasAdminChanges() {
    return adminDirty;
}

form.addEventListener('input', () => {
    updateProgress();
    saveForm();
});
form.addEventListener('change', () => {
    updateProgress();
    saveForm();
});
document.getElementById('restart-session').addEventListener('click', () => {
    if (!window.confirm('Weet u zeker dat u opnieuw wilt beginnen? Alle ingevulde gegevens en handtekeningen worden gewist.')) {
        return;
    }

    try {
        localStorage.removeItem(storageKey);
    } catch (error) {
        showSaveStatus('De bewaarde sessie kon niet worden gewist.', true);
        return;
    }

    resettingSession = true;
    form.reset();
    updateBijlageKnop();
    allSigIds.forEach(clearSig);
    savedSignatures = {};
    resettingSession = false;
    updateProgress();
    showSaveStatus('U kunt opnieuw beginnen. De opgeslagen sessie is gewist.');
});
