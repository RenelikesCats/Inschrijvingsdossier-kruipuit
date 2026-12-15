const serverFieldErrors = new Map();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function updateFieldValidity(field) {
    if (rijksregisterIds.includes(field.id)) {
        validateRijksregister(field);
    } else if (field.type === 'email') {
        const value = field.value.trim();
        field.setCustomValidity(!value || emailPattern.test(value) ? '' : 'Vul een geldig e-mailadres in.');
    } else if (field.required && field.type === 'text') {
        field.setCustomValidity(field.value.trim() ? '' : 'Vul dit verplichte veld in.');
    }
}

function showFieldError(field, message) {
    const errorId = `${field.id}-error`;
    let error = document.getElementById(errorId);
    if (!message) {
        if (error) error.remove();
        field.removeAttribute('aria-invalid');
        const describedBy = (field.getAttribute('aria-describedby') || '').split(/\s+/)
            .filter(id => id && id !== errorId);
        if (describedBy.length) field.setAttribute('aria-describedby', describedBy.join(' '));
        else field.removeAttribute('aria-describedby');
        return;
    }
    if (!error) {
        error = document.createElement('span');
        error.id = errorId;
        error.className = 'field-error no-print';
        field.insertAdjacentElement('afterend', error);
    }
    error.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    const describedBy = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!describedBy.includes(errorId)) describedBy.push(errorId);
    field.setAttribute('aria-describedby', describedBy.join(' '));
}

function fieldValidationMessage(field) {
    if (serverFieldErrors.has(field.id)) return serverFieldErrors.get(field.id);
    if (field.validity.valid) return '';
    if (field.validity.valueMissing) return 'Vul dit verplichte veld in.';
    if (field.type === 'email') return 'Vul een geldig e-mailadres in.';
    return field.validationMessage || 'Controleer dit veld.';
}

function focusInvalidField(field) {
    const pane = field.closest('.tab-pane');
    if (pane) window.switchTab(pane.id);
    field.focus();
}

function validateForm() {
    let firstInvalid = null;
    form.querySelectorAll('input, textarea, select').forEach(field => {
        if (!field.willValidate) return;
        updateFieldValidity(field);
        const message = fieldValidationMessage(field);
        showFieldError(field, message);
        if (message && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) focusInvalidField(firstInvalid);
    return !firstInvalid;
}

function showServerValidationErrors(errors) {
    let firstInvalid = null;
    Object.entries(errors).forEach(([id, message]) => {
        const field = document.getElementById(id);
        if (!field || !form.contains(field) || !field.willValidate) return;
        serverFieldErrors.set(id, message);
        showFieldError(field, message);
        if (!firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) focusInvalidField(firstInvalid);
}

function clearValidationErrors() {
    serverFieldErrors.clear();
    form.querySelectorAll('[aria-invalid="true"]').forEach(field => showFieldError(field, ''));
    const errorBox = document.getElementById('submit-error');
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
    form.querySelectorAll('input, textarea, select').forEach(field => updateFieldValidity(field));
}

function updateEditedField(field) {
    if (!field.id || !field.willValidate) return;
    const errorBox = document.getElementById('submit-error');
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
    serverFieldErrors.delete(field.id);
    updateFieldValidity(field);
    if (field.getAttribute('aria-invalid') === 'true') {
        showFieldError(field, fieldValidationMessage(field));
    }
}

form.querySelectorAll('input[id], textarea[id], select[id]').forEach(field => {
    const label = field.previousElementSibling;
    if (label && label.tagName === 'LABEL' && !label.htmlFor) label.htmlFor = field.id;
});

form.addEventListener('input', event => updateEditedField(event.target));
form.addEventListener('change', event => updateEditedField(event.target));
form.addEventListener('focusout', event => {
    const field = event.target;
    if (!field.id || !field.willValidate) return;
    updateFieldValidity(field);
    showFieldError(field, fieldValidationMessage(field));
});
