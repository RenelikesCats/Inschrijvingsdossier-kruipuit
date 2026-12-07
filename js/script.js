// ──────────────────────────────────────
// TAB NAVIGATION
// ──────────────────────────────────────
function switchTab(id) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    document.querySelector(`[data-tab="${id}"]`).classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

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

// ──────────────────────────────────────
// PROGRESS BAR
// ──────────────────────────────────────
function updateProgress() {
    const fields = [...document.querySelectorAll('#main-form input:not([type=checkbox]):not([type=radio]):not([type=file]), #main-form select, #main-form textarea')];
    const radioGroups = new Map();
    document.querySelectorAll('#main-form input[type=radio]').forEach(field => {
        radioGroups.set(field.name, (radioGroups.get(field.name) || false) || field.checked);
    });
    const filledFields = fields.filter(field => field.value.trim() !== '').length;
    const defaultFields = fields.filter(field => (field.defaultValue || '').trim() !== '').length;
    const filledGroups = [...radioGroups.values()].filter(Boolean).length;
    const signed = allSigIds.filter(id => {
        const state = sigStates[id];
        return (state && !state.isEmpty) || Boolean(savedSignatures[id]);
    }).length;
    // Prefilled fields are the starting point, but must still be filled to reach 100%.
    const total = fields.length + radioGroups.size + allSigIds.length - defaultFields;
    const completed = Math.max(0, filledFields + filledGroups + signed - defaultFields);
    const pct = total ? Math.floor((completed / total) * 100) : 0;
    const bar = document.getElementById('progress-bar');
    bar.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', pct);
    document.getElementById('progress-pct').textContent = pct + '%';
}

// ──────────────────────────────────────
// SET CURRENT YEAR IN HEADER
// ──────────────────────────────────────
const schooljaar = new Date().getFullYear();
document.getElementById('hdr-jaar').textContent = 'Schooljaar ' + schooljaar + '–' + (schooljaar + 1);
document.getElementById('schooljaar').placeholder = schooljaar + '-' + (schooljaar + 1);

function updateStamboeknummer() {
    const value = document.getElementById('stamboeknummer').value.trim();
    document.getElementById('hdr-stamboeknummer').textContent = 'Stamboeknummer: ' + (value || '—');
}

document.getElementById('stamboeknummer').addEventListener('input', updateStamboeknummer);

const bijlageInput = document.getElementById('kopie_geb_bijlage');
const verwijderBijlage = document.getElementById('verwijder_bijlage');

function updateBijlageKnop() {
    verwijderBijlage.hidden = bijlageInput.files.length === 0;
}

bijlageInput.addEventListener('change', updateBijlageKnop);
verwijderBijlage.addEventListener('click', () => {
    bijlageInput.value = '';
    updateBijlageKnop();
});

// ──────────────────────────────────────
// SIGNATURE PAD  (robust rewrite)
// ──────────────────────────────────────
const sigStates = {}; // canvasId → { drawing, lastX, lastY, isEmpty, snapshot }

const allSigIds = [
    'sig_tab1', 'sig_tab2',
    'sig_tab3_ouder',
    'sig_tab5_fac', 'sig_tab5_beeld'
];

// Ensure state object exists
function ensureState(id) {
    if (!sigStates[id]) sigStates[id] = { drawing:false, lastX:0, lastY:0, isEmpty:true, snapshot:null, restored:false, pendingRestore:false };
    return sigStates[id];
}

function applyCtxStyle(ctx) {
    ctx.strokeStyle = '#1a2e22';
    ctx.lineWidth   = 2.2;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
}

function sizeCanvas(canvas) {
    const id    = canvas.id;
    const state = ensureState(id);
    const rect  = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const dpr = window.devicePixelRatio || 1;
    // Save drawing before resize
    if (!state.isEmpty) state.snapshot = canvas.toDataURL();
    canvas.width  = Math.round(rect.width  * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    applyCtxStyle(ctx);
    // Restore snapshot
    if (state.snapshot && !state.isEmpty) {
        const img = new Image();
        img.onload = () => {
            applyCtxStyle(canvas.getContext('2d'));
            canvas.getContext('2d').drawImage(img, 0, 0, rect.width, rect.height);
        };
        img.src = state.snapshot;
    }
}

function getPos(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    const src  = e.touches ? e.touches[0] : e;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
}

function markSigned(id) {
    const canvas = document.getElementById(id);
    const state  = sigStates[id];
    if (!state || !state.isEmpty) return;
    state.isEmpty = false;
    state.restored = true;
    state.pendingRestore = false;
    canvas.classList.remove('empty');
    canvas.classList.add('signed');
    const ph = document.getElementById(id + '_ph');
    if (ph) ph.style.display = 'none';
    const badge = document.getElementById(id + '_badge');
    if (badge) badge.classList.add('visible');
    updateProgress();
}

function restoreSignature(canvas, state) {
    const signature = savedSignatures[canvas.id];
    if (!signature || state.restored || state.pendingRestore || canvas.getBoundingClientRect().width === 0) return;

    const image = new Image();
    image.onload = () => {
        if (!state.pendingRestore) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0) {
            state.pendingRestore = false;
            return;
        }
        const ctx = canvas.getContext('2d');
        applyCtxStyle(ctx);
        ctx.drawImage(image, 0, 0, rect.width, rect.height);
        state.isEmpty = false;
        state.snapshot = canvas.toDataURL();
        state.restored = true;
        state.pendingRestore = false;
        canvas.classList.remove('empty');
        canvas.classList.add('signed');
        const placeholder = document.getElementById(canvas.id + '_ph');
        if (placeholder) placeholder.style.display = 'none';
        const badge = document.getElementById(canvas.id + '_badge');
        if (badge) badge.classList.add('visible');
    };
    image.onerror = () => {
        state.pendingRestore = false;
        showSaveStatus('Een eerder bewaarde handtekening kon niet worden hersteld.', true);
    };
    image.src = signature;
    state.pendingRestore = true;
}

function initSig(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    sizeCanvas(canvas);
    const state = ensureState(canvasId);
    restoreSignature(canvas, state);

    if (canvas._sigListened) return;
    canvas._sigListened = true;

    const finishDrawing = () => {
        state.drawing = false;
        if (!state.isEmpty) {
            state.snapshot = canvas.toDataURL();
            saveForm();
        }
    };

    canvas.addEventListener('mousedown', e => {
        e.preventDefault();
        state.drawing = true;
        const p = getPos(canvas, e);
        state.lastX = p.x; state.lastY = p.y;
        // Start a new path segment so single clicks also draw a dot
        const ctx = canvas.getContext('2d');
        applyCtxStyle(ctx);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1, 0, Math.PI * 2);
        ctx.fill();
        markSigned(canvasId);
    });

    canvas.addEventListener('mousemove', e => {
        if (!state.drawing) return;
        e.preventDefault();
        const p   = getPos(canvas, e);
        const ctx = canvas.getContext('2d');
        applyCtxStyle(ctx);
        ctx.beginPath();
        ctx.moveTo(state.lastX, state.lastY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        state.lastX = p.x; state.lastY = p.y;
        markSigned(canvasId);
    });

    canvas.addEventListener('mouseup', finishDrawing);
    canvas.addEventListener('mouseleave', finishDrawing);

    canvas.addEventListener('touchstart', e => {
        e.preventDefault();
        state.drawing = true;
        const p = getPos(canvas, e);
        state.lastX = p.x; state.lastY = p.y;
        const ctx = canvas.getContext('2d');
        applyCtxStyle(ctx);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1, 0, Math.PI * 2);
        ctx.fill();
        markSigned(canvasId);
    }, { passive: false });

    canvas.addEventListener('touchmove', e => {
        if (!state.drawing) return;
        e.preventDefault();
        const p   = getPos(canvas, e);
        const ctx = canvas.getContext('2d');
        applyCtxStyle(ctx);
        ctx.beginPath();
        ctx.moveTo(state.lastX, state.lastY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        state.lastX = p.x; state.lastY = p.y;
        markSigned(canvasId);
    }, { passive: false });

    canvas.addEventListener('touchend', finishDrawing);
}

function clearSig(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const state = ensureState(canvasId);
    state.isEmpty  = true;
    state.snapshot = null;
    state.restored = true;
    state.pendingRestore = false;
    delete savedSignatures[canvasId];
    const dpr  = window.devicePixelRatio || 1;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    canvas.classList.remove('signed');
    canvas.classList.add('empty');
    const ph = document.getElementById(canvasId + '_ph');
    if (ph) ph.style.display = '';
    const badge = document.getElementById(canvasId + '_badge');
    if (badge) badge.classList.remove('visible');
    updateProgress();
    saveForm();
}

window.addEventListener('load', () => allSigIds.forEach(initSig));

const _origSwitchTab = switchTab;
window.switchTab = function(id) {
    _origSwitchTab(id);
    // rAF ensures the tab is painted before we measure
    requestAnimationFrame(() => requestAnimationFrame(() => allSigIds.forEach(initSig)));
};

window.addEventListener('resize', () => {
    allSigIds.forEach(id => {
        const canvas = document.getElementById(id);
        if (canvas && canvas.offsetParent !== null) sizeCanvas(canvas);
    });
});

document.getElementById('main-form').addEventListener('submit', e => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
        e.currentTarget.reportValidity();
        return;
    }

    const toast = document.getElementById('toast');
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 4000);
});