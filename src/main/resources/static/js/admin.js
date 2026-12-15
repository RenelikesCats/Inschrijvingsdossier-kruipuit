let authorization = '';
let csrfHeader = '';
let csrfToken = '';
let selectedRegistrationId = null;
let registrations = [];
let editorReady = false;

const loginForm = document.getElementById('login-form');
const loginSection = document.getElementById('login-section');
const dashboard = document.getElementById('dashboard');
const adminMessage = document.getElementById('admin-message');
const dashboardMessage = document.getElementById('dashboard-message');
const dialog = document.getElementById('dossier-dialog');
const editor = document.getElementById('dossier-editor');
const dossierMessage = document.getElementById('dossier-message');
const removeAttachment = document.getElementById('remove-attachment');

async function csrf() {
    const response = await fetch('/api/csrf');
    if (!response.ok) throw new Error('Beveiligingstoken kon niet worden opgehaald.');
    const data = await response.json();
    csrfHeader = data.headerName;
    csrfToken = data.token;
}

async function adminFetch(url, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set('Authorization', authorization);
    headers.set('X-Requested-With', 'XMLHttpRequest');
    if (csrfToken && options.method && options.method !== 'GET') headers.set(csrfHeader, csrfToken);
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
        throw new Error('Aanmelden mislukt of uw sessie is verlopen.');
    }
    if (response.status === 403) {
        throw new Error('De actie is geweigerd. Meld opnieuw aan en probeer opnieuw.');
    }
    return response;
}

loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const data = new FormData(loginForm);
    const username = data.get('username');
    const password = data.get('password');
    const credentials = new TextEncoder().encode(`${username}:${password}`);
    const binaryCredentials = Array.from(credentials, byte => String.fromCharCode(byte)).join('');
    authorization = `Basic ${btoa(binaryCredentials)}`;
    adminMessage.textContent = 'Aanmelden...';
    try {
        await csrf();
        const response = await adminFetch('/api/admin/inschrijvingen');
        if (!response.ok) throw new Error('De inschrijvingen konden niet worden geladen.');
        registrations = await response.json();
        loginSection.hidden = true;
        dashboard.hidden = false;
        renderRegistrations();
    } catch (error) {
        authorization = '';
        adminMessage.textContent = error.message;
    }
});

function renderRegistrations() {
    const tbody = document.getElementById('registrations');
    tbody.replaceChildren();
    const completed = registrations.filter(registration => registration.status === 'AFGEHANDELD').length;
    document.getElementById('total-count').textContent = registrations.length;
    document.getElementById('pending-count').textContent = registrations.length - completed;
    document.getElementById('complete-count').textContent = completed;
    document.getElementById('empty-state').hidden = registrations.length > 0;
    registrations.forEach(registration => {
        const row = document.createElement('tr');
        const submitted = new Date(registration.submittedAt).toLocaleString('nl-BE');
        const child = registration.fields.naam_kind || '—';
        const parent = registration.fields.naam_ouder || '—';
        const status = registration.status === 'AFGEHANDELD' ? 'Afgehandeld' : 'Te verwerken';
        const statusCellClass = registration.status === 'AFGEHANDELD' ? 'status-complete' : 'status-pending';
        [submitted, child, parent, status, registration.stamboeknummer || '—'].forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value;
            row.append(cell);
        });
        const statusBadge = document.createElement('span');
        statusBadge.className = `status-badge ${statusCellClass}`;
        statusBadge.textContent = status;
        row.children[3].replaceChildren(statusBadge);
        const actionCell = document.createElement('td');
        const openButton = document.createElement('button');
        openButton.type = 'button';
        openButton.className = 'button button-open';
        openButton.textContent = 'Openen';
        openButton.addEventListener('click', () => showDossier(registration));
        actionCell.append(openButton);
        row.append(actionCell);
        tbody.append(row);
    });
    dashboardMessage.textContent = `${registrations.length} dossier(s)`;
}

function showDossier(registration) {
    selectedRegistrationId = registration.id;
    editorReady = false;
    document.getElementById('dossier-title').textContent = `Dossier #${registration.id} — ${registration.fields.naam_kind || ''}`;
    document.getElementById('dossier-status').textContent =
        `Ingediend: ${new Date(registration.submittedAt).toLocaleString('nl-BE')} · Status: ${registration.status}`;
    document.querySelector('#stamboek-form [name="stamboeknummer"]').value = registration.stamboeknummer || '';
    document.getElementById('stamboek-section').hidden = false;

    dossierMessage.textContent = '';
    removeAttachment.checked = false;
    renderAttachment(registration);
    editor.onload = () => {
        if (typeof editor.contentWindow.loadAdminRegistration !== 'function') {
            dossierMessage.textContent = 'Het formulier kon niet worden geladen. Sluit het dossier en probeer opnieuw.';
            return;
        }
        const current = registrations.find(item => item.id === registration.id);
        if (!current) return;
        editor.contentWindow.loadAdminRegistration(current);
        editorReady = true;
        document.getElementById('save-dossier').disabled = editor.inert;
    };
    document.getElementById('save-dossier').disabled = true;
    editor.src = 'index.html?admin-editor=1';
    dialog.showModal();
}

function renderAttachment(registration) {
    const attachment = document.getElementById('attachment-link');
    attachment.replaceChildren();
    document.getElementById('remove-attachment-label').hidden = !registration.attachmentAvailable;
    if (registration.attachmentAvailable) {
        const link = document.createElement('a');
        link.href = `/api/admin/inschrijvingen/${registration.id}/bijlage`;
        link.textContent = `Bijlage downloaden: ${registration.attachmentName || 'bestand'}`;
        link.addEventListener('click', async event => {
            event.preventDefault();
            try {
                const response = await adminFetch(link.href);
                if (!response.ok) throw new Error('Bijlage kon niet worden gedownload.');
                const blob = await response.blob();
                const objectUrl = URL.createObjectURL(blob);
                const download = document.createElement('a');
                download.href = objectUrl;
                download.download = registration.attachmentName || 'bijlage';
                download.click();
                setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
            } catch (error) {
                dossierMessage.textContent = error.message;
            }
        });
        attachment.append(link);
    }
}

async function saveDossier(complete = false) {
    const registration = registrations.find(item => item.id === selectedRegistrationId);
    if (!registration || document.getElementById('save-dossier').disabled) {
        dossierMessage.textContent = 'Wacht tot het formulier is geladen voordat u opslaat.';
        return;
    }
    const numberInput = document.getElementById('stamboek-input');
    const number = numberInput.value.trim();
    const numberChanged = number !== (registration.stamboeknummer || '');
    if ((complete || numberChanged) && (!number || !numberInput.checkValidity())) {
        dossierMessage.textContent = 'Vul een geldig stamboeknummer in.';
        numberInput.reportValidity();
        return;
    }
    let submission;
    try {
        submission = editor.contentWindow.getAdminSubmission();
    } catch (error) {
        dossierMessage.textContent = 'De formuliergegevens konden niet worden verzameld.';
        return;
    }
    if (!submission) {
        dossierMessage.textContent = 'Controleer de aangeduide velden in het formulier.';
        return;
    }
    if (removeAttachment.checked && submission.attachment) {
        dossierMessage.textContent = 'Kies een nieuwe bijlage of verwijder de bestaande bijlage, niet beide.';
        return;
    }
    const data = new FormData();
    data.append('submission', new Blob([JSON.stringify({
        fields: {...registration.fields, ...submission.fields},
        signatures: submission.signatures
    })], {type: 'application/json'}));
    if (submission.attachment) data.append('attachment', submission.attachment);
    data.append('removeAttachment', String(removeAttachment.checked));
    if (complete || numberChanged) data.append('stamboeknummer', number);
    setDossierBusy(true);
    dossierMessage.textContent = 'Opslaan...';
    try {
        const response = await adminFetch(`/api/admin/inschrijvingen/${registration.id}`, {method: 'PUT', body: data});
        const result = await response.json();
        if (!response.ok) {
            setDossierBusy(false);
            if (result.fields) editor.contentWindow.showServerValidationErrors(result.fields);
            const details = Object.values(result.fields || {}).join(' ');
            throw new Error([result.message, details].filter(Boolean).join(' ') || 'Opslaan is mislukt.');
        }
        registrations = registrations.map(item => item.id === result.id ? result : item);
        renderRegistrations();
        document.getElementById('dossier-title').textContent = `Dossier #${result.id} — ${result.fields.naam_kind || ''}`;
        document.getElementById('dossier-status').textContent =
            `Ingediend: ${new Date(result.submittedAt).toLocaleString('nl-BE')} · Status: ${result.status}`;
        numberInput.value = result.stamboeknummer || '';
        editor.contentWindow.setAdminStamboeknummer(result.stamboeknummer);
        renderAttachment(result);
        removeAttachment.checked = false;
        editor.contentWindow.adminSaved();
        dossierMessage.textContent = complete || numberChanged
            ? 'Wijzigingen en stamboeknummer opgeslagen; dossier is afgehandeld.'
            : 'Wijzigingen opgeslagen.';
    } catch (error) {
        dossierMessage.textContent = error.message;
    } finally {
        setDossierBusy(false);
    }
}

function setDossierBusy(busy) {
    document.getElementById('save-dossier').disabled = busy || !editorReady;
    document.getElementById('delete-dossier').disabled = busy;
    document.querySelector('#stamboek-form button').disabled = busy;
    document.getElementById('stamboek-input').disabled = busy;
    editor.inert = busy;
    removeAttachment.disabled = busy;
}

document.getElementById('save-dossier').addEventListener('click', () => saveDossier());
document.getElementById('delete-dossier').addEventListener('click', async () => {
    const id = selectedRegistrationId;
    if (!window.confirm(`Dossier #${id} definitief verwijderen, inclusief bijlage? Dit kan niet ongedaan worden gemaakt.`)) return;
    setDossierBusy(true);
    try {
        const response = await adminFetch(`/api/admin/inschrijvingen/${id}`, {method: 'DELETE'});
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Verwijderen is mislukt.');
        }
        registrations = registrations.filter(item => item.id !== id);
        dialog.close();
        renderRegistrations();
        dashboardMessage.textContent = 'Dossier verwijderd.';
    } catch (error) {
        dossierMessage.textContent = error.message;
    } finally {
        setDossierBusy(false);
    }
});

document.getElementById('stamboek-form').addEventListener('submit', event => {
    event.preventDefault();
    saveDossier(true);
});

document.getElementById('refresh-button').addEventListener('click', async () => {
    try {
        const response = await adminFetch('/api/admin/inschrijvingen');
        if (!response.ok) throw new Error('Vernieuwen is mislukt.');
        registrations = await response.json();
        renderRegistrations();
    } catch (error) {
        dashboardMessage.textContent = error.message;
    }
});
document.getElementById('logout-button').addEventListener('click', () => {
    authorization = '';
    csrfToken = '';
    registrations = [];
    dashboard.hidden = true;
    loginSection.hidden = false;
    loginForm.reset();
    adminMessage.textContent = 'U bent afgemeld.';
});
function canCloseDossier() {
    if (editor.inert) return false;
    const registration = registrations.find(item => item.id === selectedRegistrationId);
    const numberChanged = registration && document.getElementById('stamboek-input').value.trim() !== (registration.stamboeknummer || '');
    return !(numberChanged || removeAttachment.checked || (editor.contentWindow.hasAdminChanges && editor.contentWindow.hasAdminChanges()))
        || window.confirm('Niet-opgeslagen wijzigingen gaan verloren. Dossier sluiten?');
}
document.getElementById('close-dialog').addEventListener('click', () => {
    if (canCloseDossier()) dialog.close();
});
dialog.addEventListener('cancel', event => {
    if (!canCloseDossier()) event.preventDefault();
});
dialog.addEventListener('close', () => {
    editor.onload = null;
    editor.removeAttribute('src');
    editorReady = false;
    selectedRegistrationId = null;
});
document.getElementById('print-button').addEventListener('click', () => editor.contentWindow.print());
