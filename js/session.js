// ──────────────────────────────────────
// LOCAL SESSION STORAGE
// ──────────────────────────────────────
const storageKey = 'inschrijvingsdossier-session-v1';
const form = document.getElementById('main-form');
const saveStatus = document.getElementById('save-status');
let savedSignatures = {};
let resettingSession = false;

function showSaveStatus(message, isError = false) {
    saveStatus.textContent = message;
    saveStatus.classList.toggle('text-red-700', isError);
    saveStatus.classList.toggle('text-green-800', !isError);
}

function restoreForm() {
    try {
        const saved = localStorage.getItem(storageKey);
        if (!saved) return;

        const session = JSON.parse(saved);
        Object.entries(session.fields || {}).forEach(([id, value]) => {
            const field = document.getElementById(id);
            if (!field) return;
            if (field.type === 'checkbox' || field.type === 'radio') {
                field.checked = Boolean(value);
            } else {
                field.value = value;
            }
        });
        [
            ['naam_kind', 'lev_naam_kind'],
            ['naam_kind', 'gok_naam_kind'],
            ['klas', 'gok_klas'],
            ['rijksregister_kind', 'lev_rijksregister']
        ].forEach(([source, target]) => {
            if (!(target in (session.fields || {}))) {
                document.getElementById(target).value = document.getElementById(source).value;
            }
        });
        savedSignatures = session.signatures || {};
        showSaveStatus('Eerdere sessie hersteld. Wijzigingen worden automatisch bewaard.');
    } catch (error) {
        showSaveStatus('De eerder bewaarde sessie kon niet worden geladen.', true);
    }
}

function saveForm() {
    if (resettingSession) return;

    try {
        const fields = {};
        form.querySelectorAll('input, textarea, select').forEach(field => {
            if (!field.id) return;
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

        localStorage.setItem(storageKey, JSON.stringify({fields, signatures}));
        savedSignatures = signatures;
        showSaveStatus('Opgeslagen op dit apparaat.');
    } catch (error) {
        showSaveStatus('Opslaan is mislukt. Controleer de beschikbare browseropslag.', true);
    }
}

restoreForm();
updateProgress();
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
    allSigIds.forEach(clearSig);
    savedSignatures = {};
    resettingSession = false;
    updateProgress();
    showSaveStatus('U kunt opnieuw beginnen. De opgeslagen sessie is gewist.');
});
