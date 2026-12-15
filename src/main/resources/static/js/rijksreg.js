const rijksregisterIds = [
    'rijksregister_kind',
    'rijksregister_ouder1',
    'rijksregister_ouder2'
];

function hasValidCheckDigits(digits) {
    const firstNine = digits.slice(0, 9);
    const checkDigits = Number(digits.slice(9));
    const expectedCheckDigits = value => 97 - (Number(value) % 97);

    return checkDigits === expectedCheckDigits(firstNine)
        || checkDigits === expectedCheckDigits(`2${firstNine}`);
}

function validateRijksregister(input) {
    const digits = input.value.replace(/\D/g, '');
    const isValid = input.value.trim() === ''
        || (digits.length === 11 && hasValidCheckDigits(digits));
    input.setCustomValidity(isValid ? '' : 'Vul een geldig rijksregisternummer in.');
}

rijksregisterIds.forEach(id => {
    const input = document.getElementById(id);
    if (!input) return;

    if (typeof Cleave !== 'undefined') {
        new Cleave(input, {
            blocks: [2, 2, 2, 3, 2],
            delimiters: ['.', '.', '-', '.'],
            numericOnly: true
        });
    }

    input.inputMode = 'numeric';
    input.addEventListener('input', () => validateRijksregister(input));
});
