async function submitRegistration(form) {
    const errorBox = document.getElementById('submit-error');
    const submitButton = form.querySelector('button[type="submit"]');
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
    submitButton.disabled = true;

    try {
        const fields = {};
        form.querySelectorAll('input, textarea, select').forEach(field => {
            if (!field.id || field.type === 'file' || field.id === 'stamboeknummer') return;
            fields[field.id] = field.type === 'checkbox' || field.type === 'radio' ? field.checked : field.value;
        });

        const submission = new FormData();
        submission.append('submission', new Blob([JSON.stringify({ fields, signatures: savedSignatures })],
            { type: 'application/json' }));
        const attachment = document.getElementById('kopie_geb_bijlage').files[0];
        if (attachment) submission.append('attachment', attachment);

        const response = await fetch('/api/inschrijvingen', { method: 'POST', body: submission });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (result.fields && Object.keys(result.fields).length > 0) {
                showServerValidationErrors(result.fields);
                errorBox.replaceChildren();
                const summary = document.createElement('p');
                summary.textContent = 'Controleer de volgende velden:';
                const list = document.createElement('ul');
                Object.entries(result.fields).forEach(([fieldId, message]) => {
                    const item = document.createElement('li');
                    const field = document.getElementById(fieldId);
                    const label = field?.labels?.[0] || field?.previousElementSibling;
                    item.textContent = `${label?.tagName === 'LABEL' ? label.textContent.trim() : fieldId}: ${message}`;
                    list.append(item);
                });
                errorBox.append(summary, list);
                errorBox.classList.remove('hidden');
                submitButton.disabled = false;
                return;
            }
            throw new Error(result.message || 'De inschrijving kon niet worden verzonden.');
        }

        try {
            localStorage.removeItem(storageKey);
        } catch (storageError) {
            showSaveStatus('Inschrijving ontvangen, maar het lokale concept kon niet worden gewist.', true);
        }
        const toast = document.getElementById('toast');
        toast.querySelector('span:last-child').textContent = result.message;
        toast.classList.remove('hidden');
        showSaveStatus('Inschrijving verzonden.');
    } catch (error) {
        errorBox.textContent = error.message || 'Er is een verbindingsfout opgetreden. Probeer het opnieuw.';
        errorBox.classList.remove('hidden');
        submitButton.disabled = false;
    }
}
